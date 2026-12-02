# Web profile verification, 2026-12-02

Linux with Node 26.13.1, DSH 0.2.3-alpha.2 (4b399c39a6) and billion-context 0.1.216. The DSH CLI installed the plugin tarball in a temporary Web profile after the billion-context bundle. In the local test, pnpm reported a peer warning because the reference bili package was linked by path. The running CLI and the linked package both reported the expected versions.

| Web session test | Observation |
| --- | --- |
| Auto, HTTP model endpoint | Model POST reached the local server through the environment proxy. The bili session log recorded HTTP_PROXY. |
| Manual | The second local proxy received the CONNECT, and the endpoint received the model POST. Bili recorded web-manual. |
| Direct | The endpoint received the POST, both proxy counters stayed empty for that target, and bili recorded direct. |
| Auto with matching NO_PROXY | The endpoint received the POST, both proxy counters stayed empty for that target, and bili recorded no-proxy. |
| Process lifetime | Four Web boots each started a single managed relay. Each relay exited when the Host stopped. |
| Live OpenRouter, HTTPS | An isolated Web session selected openai/gpt-6.1-sol, replied OK, and completed. The matched bili session logged openrouter.ai via port 7897 with source HTTPS_PROXY. |

The repeatable local scenarios use the verification command in the [development guide](../development.md). The live inference used a separately authorized credential. The daily Web profile was left running with its original packages and settings.
