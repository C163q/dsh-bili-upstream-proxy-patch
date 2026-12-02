# Market restart and bili 0.1.218

Tested on Linux with DSH 0.2.3-alpha.2, billion-context 0.1.218, and dshmarket 1.85.2.

## Failure in patch 0.1.0

The market logged a scheduled restart at 22:00:54 local time. The managed bili on port 36399 logged SIGTERM at 22:00:55. The replacement Host repeatedly reported an unreachable explicit attach target on port 36399.

In the installed market's `lib/restart.js`, `scheduleRestart` starts a detached helper with the active Host environment before signaling the Host. The helper then starts the replacement with its inherited environment. The old Host's cleanup cannot change that snapshot. The ownership test in patch 0.1.0 treated every inherited attach address as external and skipped relay startup.

## Verification of patch 0.1.1

- The lifecycle regression starts a second Node process with the environment snapshot taken before disposal of the first relay. The replacement starts a healthy relay and removes its attach metadata on disposal. A separately supplied external address remains selected.
- In a temporary Web profile, the installed bili's native bundle row, CLI, health PID, and attach contract all worked. The local model test exercised auto, manual, direct, and matching NO_PROXY decisions and confirmed relay cleanup.
- A separate temporary profile loaded the market and the packed patch. Chromium fetched the URL from the Web page's injected bili origin with the same `/__bili/?embed=1` path used by bili's settings probe. After a POST to the market's restart route returned HTTP 202, the helper relaunched DSH. The old relay on port 40477 exited, the replacement published port 45063, and both browser fetches returned HTTP 200 with HTML.

The proxy and UI checks used local endpoints. The peer declaration includes the two tested bili releases, 0.1.216 and 0.1.218.
