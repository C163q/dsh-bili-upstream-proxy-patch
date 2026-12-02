import assert from 'node:assert/strict'
import { test } from 'node:test'
import { apply } from '../src/index.js'

const external = {
  BILLION_CONTEXT_ATTACH: 'http://127.0.0.1:19752',
  BILLION_CONTEXT_PROXY: 'http://127.0.0.1:19753',
  BILLION_CONTEXT_PLUGIN: '0',
  BILI_NATIVE_DSH: '0',
  BILI_PROVIDER_REWRITES: '{}',
}

for (const [key, value] of Object.entries(external)) {
  test('respects native launcher setting ' + key, async t => {
    const previous = process.env[key]
    t.after(() => {
      if (previous === undefined) delete process.env[key]
      else process.env[key] = previous
    })
    process.env[key] = value
    let ready = false
    await apply({
      provide(name) {
        assert.equal(name, 'biliUpstreamProxyReady')
        ready = true
      },
    })
    assert.equal(ready, true)
    assert.equal(process.env[key], value)
  })
}

test('a user-selected external target takes precedence over an inherited marker', async () => {
  const env = process.env
  const oldTarget = env.BILLION_CONTEXT_ATTACH
  const oldMarker = env.DSH_BILI_MANAGED_ATTACH
  try {
    env.BILLION_CONTEXT_ATTACH = 'http://127.0.0.1:19752'
    env.DSH_BILI_MANAGED_ATTACH = '0 http://127.0.0.1:36399'
    await apply({ provide() {} })
    assert.equal(env.BILLION_CONTEXT_ATTACH, 'http://127.0.0.1:19752')
    assert.equal(env.DSH_BILI_MANAGED_ATTACH, undefined)
  } finally {
    if (oldTarget === undefined) delete env.BILLION_CONTEXT_ATTACH
    else env.BILLION_CONTEXT_ATTACH = oldTarget
    if (oldMarker === undefined) delete env.DSH_BILI_MANAGED_ATTACH
    else env.DSH_BILI_MANAGED_ATTACH = oldMarker
  }
})
