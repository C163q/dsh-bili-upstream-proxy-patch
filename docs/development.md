# Development

## Host composition

The profile must load the billion-context bundle first. Its native Host entry is `bili-native`. Our [bundle patch](../cordis.patch.yml) adds a dependency to that row. Cordis combines the dependency with the native module's own injections. Its original package, Web client and tools stay registered under their existing identities.

The [Host entry](../src/index.js) resolves bili's executable from the **active profile** and starts it with the Host environment. The [relay manager](../src/relay.js) chooses an available loopback port and requires bili to use that port. It checks the health response for the spawned process ID. Only then does the Host publish `BILLION_CONTEXT_ATTACH` and provide the dependency that admits the native plugin. The native plugin checks the manifest when attaching.

Bili owns upstream proxy selection. The patch does not parse the user's config or write proxy addresses into it. The native spawn path in 0.1.216 strips standard proxy variables and retains copies for auxiliary traffic. Running the CLI directly with inherited variables makes those values available to the model routing policy as well.

## Process ownership

The patch owns one child per active patch instance. It publishes the Host PID and relay origin in `DSH_BILI_MANAGED_ATTACH` alongside the attach address. The market restart helper copies the Host environment before shutdown. On the next boot the patch clears the inherited address if it matches that marker and the owner PID differs. A separately supplied external address stays in effect. Bili receives the parent Host PID for its watchdog. Disposal withdraws readiness, restores the prior attach variable if still owned, terminates the child and waits for exit. An unexpected child exit withdraws readiness and reports the failure. Restart the profile to create a fresh child. Explicit external attach targets, the native kill switches and launcher-managed provider rewrites keep their original ownership.

If you manually deactivate the native bili entry, deactivate the companion entry as well. The latter owns the process independently of the model tools. An already-running standalone bili can be selected using the native attach option before starting DSH.

## Verification

Run from the repository root:

```sh
npm run check
npm test
npm pack --dry-run
python3 scripts/verify-profile.py --bili "$HOME/.dsh/profiles/web/node_modules/billion-context"
```

The Linux integration script needs Python 3, npm, a working DSH CLI with pnpm, the tested bili package and permission to bind loopback TCP ports. Pass `--dsh /path/to/dsh` to select a launcher. It builds a tarball, installs it in a temporary Web profile and sends session prompts to a model server bound to a second loopback address. Dummy credentials and local CONNECT proxies exercise routing. The checks cover environment and manual proxy selection, direct routing, bypass, a single relay per boot and child cleanup. Runtime data and model configuration for these checks live in temporary directories.

## Updating compatibility ranges

Declare continuous ranges in `package.json` when the releases between working endpoints preserve the interfaces below. Exercise the new endpoint with the packed plugin in a disposable Web profile. Record which DSH and bili combinations ran and which intermediate releases are covered by inference.

- On the DSH side, check how the profile resolves bundle packages, supplies `profileContext.dir`, and combines row injection with the native module's dependencies. The native row must wait for the patch's readiness service.
- On the bili side, check the `bili-native` row, the `bin.bili` executable, strict loopback port binding, the health response PID, and native attachment through `BILLION_CONTEXT_ATTACH`. Confirm that model routing still uses the inherited environment in auto mode and the relay exits with the Host.
