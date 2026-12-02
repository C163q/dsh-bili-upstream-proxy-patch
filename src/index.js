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

export async function apply(ctx) {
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
    function restoreTarget() {
      if (process.env.BILLION_CONTEXT_ATTACH !== relay.origin) return
      if (previous === undefined) delete process.env.BILLION_CONTEXT_ATTACH
      else process.env.BILLION_CONTEXT_ATTACH = previous
    }

    let withdraw
    try {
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
