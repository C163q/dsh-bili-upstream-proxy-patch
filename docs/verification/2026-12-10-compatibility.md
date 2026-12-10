# DSH alpha.4 and billion-context 0.1.219

| DSH | billion-context | Linux Web profile verification |
| --- | --- | --- |
| 0.2.3-alpha.2 | 0.1.216 | [Model routing and relay cleanup](2026-12-02-web-profile.md) |
| 0.2.3-alpha.2 | 0.1.218 | [Model routing, relay cleanup and market restart](2026-12-02-market-restart.md) |
| 0.2.3-alpha.4 | 0.1.219 | Patch 0.1.2 installed from a tarball and passed all four routing cases with Node 26.13.1. |

The alpha.4 checkout was at `da0d984253`. Since alpha.3, DSH can resolve an inserted plugin row from dependencies declared by its inserting bundle. This patch inserts its own entry and only adds an injection to the existing `bili-native` row. DSH still supplies the active profile directory and combines the row injection with the native module's own injections. See [upstream change #9038](https://github.com/deepseek-ai/deepseek-harness/pull/9038).

The installed bili 0.1.219 still exposes the native row and CLI, accepts a strict port and parent PID, reports its PID at `/__bili/health`, and accepts an external relay through `BILLION_CONTEXT_ATTACH`.

In a temporary alpha.4 Web profile, a local model server received a request in each mode. The environment proxy saw the CONNECT in auto mode and the configured proxy saw it in manual mode. Both proxies stayed idle for the model target in direct mode and in auto mode with a matching `NO_PROXY`. Each session's bili route log agreed with the observed traffic. Each Web Host started one relay, which exited at shutdown. pnpm reported a peer warning with the test profile's `link:` dependency on the installed bili directory.

The manifest includes DSH alpha.3 and bili 0.1.217 by inference between verified endpoints. The table lists the combinations directly exercised.
