import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { apply } from '../src/index.js'
import { startRelay } from '../src/relay.js'

async function fixture(t, cli) {
  for (const key of ['BILLION_CONTEXT_ATTACH', 'BILLION_CONTEXT_PROXY', 'BILLION_CONTEXT_PLUGIN',
    'BILI_NATIVE_DSH', 'BILI_PROVIDER_REWRITES', 'DSH_BILI_MANAGED_ATTACH']) {
    const previous = process.env[key]
    delete process.env[key]
    t.after(() => {
      if (previous === undefined) delete process.env[key]
      else process.env[key] = previous
    })
  }
  const root = await mkdtemp(join(tmpdir(), 'bili-lifecycle-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const dir = join(root, 'node_modules/billion-context')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'package.json'), JSON.stringify({ bin: { bili: 'stub.cjs' } }))
  await writeFile(join(dir, 'stub.cjs'), cli)
  return root
}

const server = `
const http = require('node:http')
const port = Number(process.argv[process.argv.indexOf('--port') + 1])
http.createServer((req, res) => res.end(JSON.stringify({ pid: process.pid })))
  .listen(port, '127.0.0.1')
`

test('mount, dispose and remount each own one distinct relay', async t => {
  const dir = await fixture(t, server)
  let dispose
  let ready = false
  const ctx = {
    profileContext: { dir },
    async effect(fn) { dispose = await fn() },
    provide() { ready = true; return () => { ready = false } },
  }
  let previousPid
  for (let i = 0; i < 2; i++) {
    await apply(ctx)
    try {
      assert.equal(ready, true)
      const response = await fetch(process.env.BILLION_CONTEXT_ATTACH + '/__bili/health')
      const { pid } = await response.json()
      assert.notEqual(pid, previousPid)
      previousPid = pid
    } finally {
      await dispose()
    }
    assert.equal(ready, false)
    assert.equal(process.env.BILLION_CONTEXT_ATTACH, undefined)
    assert.throws(() => process.kill(previousPid, 0), { code: 'ESRCH' })
  }
})

test('early child failure rejects startup and leaves the attach target unset', async t => {
  const dir = await fixture(t, 'process.exit(7)')
  await assert.rejects(startRelay(join(dir, 'node_modules/billion-context/stub.cjs')), /bili exited: 7/)
  assert.equal(process.env.BILLION_CONTEXT_ATTACH, undefined)
})

test('an unexpected exit withdraws readiness and releases the attach target', { timeout: 10000 }, async t => {
  const dir = await fixture(t, server)
  let dispose
  let withdrawn = false
  const reported = Promise.withResolvers()
  await apply({
    profileContext: { dir },
    async effect(fn) { dispose = await fn() },
    provide() { return () => { withdrawn = true } },
    logger: { error: reported.resolve },
  })
  try {
    const response = await fetch(process.env.BILLION_CONTEXT_ATTACH + '/__bili/health')
    const { pid } = await response.json()
    process.kill(pid, 'SIGTERM')
    assert.match(await reported.promise, /exited/)
    assert.equal(withdrawn, true)
    assert.equal(process.env.BILLION_CONTEXT_ATTACH, undefined)
  } finally {
    await dispose()
  }
})

test('a replacement Host renews the managed target inherited by the restart helper', async t => {
  const dir = await fixture(t, server)
  const mount = async () => {
    let dispose
    await apply({
      profileContext: { dir },
      async effect(fn) { dispose = await fn() },
      provide() { return () => {} },
    })
    return dispose
  }
  const stopOld = await mount()
  const restartEnv = { ...process.env }
  await stopOld()

  // Run a new Node process with exactly the snapshot the helper inherited.
  const replacement = `
    import assert from 'node:assert/strict'
    import { apply } from ${JSON.stringify(new URL('../src/index.js', import.meta.url).href)}
    let dispose
    await apply({
      profileContext: { dir: process.argv[1] },
      async effect(fn) { dispose = await fn() },
      provide() { return () => {} },
    })
    try {
      assert.equal(typeof dispose, 'function')
      const response = await fetch(process.env.BILLION_CONTEXT_ATTACH + '/__bili/health')
      assert.ok((await response.json()).pid)
    } finally {
      await dispose?.()
    }
    assert.equal(process.env.BILLION_CONTEXT_ATTACH, undefined)
    assert.equal(process.env.DSH_BILI_MANAGED_ATTACH, undefined)
  `
  await promisify(execFile)(process.execPath, ['--input-type=module', '-e', replacement, dir],
    { env: restartEnv, timeout: 15000 })
})
