import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'

async function availablePort() {
  const server = createServer()
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const { port } = server.address()
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  return port
}

async function waitForHealth(origin, pid, signal) {
  while (!signal.aborted) {
    try {
      const response = await fetch(origin + '/__bili/health', {
        redirect: 'error',
        signal: AbortSignal.any([signal, AbortSignal.timeout(1000)]),
      })
      if (response.ok && (await response.json()).pid === pid) return
      await response.body?.cancel().catch(() => {})
    } catch {
      // Connection refusal is expected until bili finishes loading its store.
    }
    await delay(100, undefined, { signal })
  }
  signal.throwIfAborted()
}

export async function startRelay(cli) {
  const port = await availablePort()
  const origin = 'http://127.0.0.1:' + port
  const child = spawn(process.execPath, [cli, 'start', '--host', '127.0.0.1', '--port', String(port)], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: {
      ...process.env,
      BILI_PARENT_PID: String(process.pid),
      BILI_STRICT_PORT: '1',
      BILI_LAUNCHER_LANE: 'dsh',
    },
  })
  const closed = new Promise(resolve => {
    child.once('error', error => resolve(error.message))
    child.once('exit', (code, signal) => resolve(signal ?? String(code)))
  })
  async function stop() {
    child.kill('SIGTERM')
    const timer = setTimeout(() => child.kill('SIGKILL'), 10000)
    try { await closed } finally { clearTimeout(timer) }
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('Timed out waiting for bili health')), 60000)
  void closed.then(reason => controller.abort(new Error('bili exited: ' + reason)))
  try {
    await waitForHealth(origin, child.pid, controller.signal)
    return { origin, closed, stop }
  } catch (error) {
    await stop()
    throw controller.signal.reason ?? error
  } finally {
    clearTimeout(timer)
  }
}
