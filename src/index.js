import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { startRelay } from './relay.js'

export const name = 'dsh-bili-upstream-proxy-patch'
export const inject = ['profileContext']

function usesNativeSpawn(env) {
  return env.BILLION_CONTEXT_PLUGIN !== '0' && env.BILI_NATIVE_DSH !== '0'
    && env.BILI_PROVIDER_REWRITES === undefined
    && !env.BILLION_CONTEXT_ATTACH?.trim() && !env.BILLION_CONTEXT_PROXY?.trim()
}

// dshmarket copies process.env to its helper before the old Host disposes.
// Only discard an address published by another Host running this patch.
function clearInheritedTarget(env) {
  const marker = env.DSH_BILI_MANAGED_ATTACH
  if (!marker) return
  const [owner, origin] = marker.split(' ')
  if (owner === String(process.pid)) return
  if (env.BILLION_CONTEXT_ATTACH === origin) delete env.BILLION_CONTEXT_ATTACH
  delete env.DSH_BILI_MANAGED_ATTACH
}

export async function apply(ctx) {
  clearInheritedTarget(process.env)
  if (!usesNativeSpawn(process.env)) {
    ctx.provide('biliUpstreamProxyReady', {})
    return
  }

  const fromProfile = createRequire(join(ctx.profileContext.dir, 'package.json'))
  const manifestPath = fromProfile.resolve('billion-context/package.json')
  const cli = resolve(dirname(manifestPath), fromProfile(manifestPath).bin.bili)
  await ctx.effect(async () => {
    const relay = await startRelay(cli)
    const previous = process.env.BILLION_CONTEXT_ATTACH
    const marker = process.pid + ' ' + relay.origin
    function restoreTarget() {
      if (process.env.DSH_BILI_MANAGED_ATTACH === marker) delete process.env.DSH_BILI_MANAGED_ATTACH
      if (process.env.BILLION_CONTEXT_ATTACH !== relay.origin) return
      if (previous === undefined) delete process.env.BILLION_CONTEXT_ATTACH
      else process.env.BILLION_CONTEXT_ATTACH = previous
    }

    let withdraw
    try {
      process.env.DSH_BILI_MANAGED_ATTACH = marker
      process.env.BILLION_CONTEXT_ATTACH = relay.origin
      withdraw = ctx.provide('biliUpstreamProxyReady', {})
    } catch (error) {
      restoreTarget()
      await relay.stop()
      throw error
    }
    let disposing = false
    void relay.closed.then(async reason => {
      if (disposing) return
      try {
        await withdraw()
      } finally {
        restoreTarget()
        ctx.logger.error('Managed bili exited (' + reason + '). Restart the profile to reattach.')
      }
    }).catch(error => ctx.logger.error(error))
    return async () => {
      disposing = true
      try {
        await withdraw()
      } finally {
        restoreTarget()
        await relay.stop()
      }
    }
  }, 'manage billion-context attach target')
}
