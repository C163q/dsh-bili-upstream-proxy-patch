# Maintaining the DSH bili upstream proxy patch

These instructions cover this repository. Start with `git status --short --branch` to identify existing work. The [documentation index](docs/README.md) lists the maintained guides. Read the [README](README.md) for the user workflow and the [development guide](docs/development.md) before changing the Host, relay, bundle, or supported versions.

## 1. Establish the baseline

- For machine-specific checkouts, installed packages, launcher paths, and local test commands, consult `docs/local/environment.md` first. This file is Git-ignored. On a fresh clone, locate the launcher with `command -v dsh`, identify the active profile and its installed `billion-context`, and record confirmed locations and versions there. Keep local paths, overrides, and machine-specific findings under `docs/local/`. Omit credentials, token-bearing URLs, and raw environment dumps.
- Check the compatibility declarations in [package.json](package.json) against the versions you are investigating. Trace the affected path from [cordis.patch.yml](cordis.patch.yml) through [the Host entry](src/index.js) and [relay startup](src/relay.js). For a loader or proxy contract, inspect its definition, caller, and relevant tests in the matching DSH checkout or installed bili package. If local sources are missing, use the upstream repository at the matching tag or commit, or inspect the published package at the installed version.
- Use sibling plugin projects for examples of structure and verification. Confirm their assumptions against this plugin's versions. Before editing, identify who owns the behavior, the evidence for the problem, and the observable result that will show the change works. For routing, a session's bili route log or a CONNECT observed by the test proxy establishes the actual path. A proxy variable in the DSH parent establishes only the launch environment.

## 2. Implement at the owning layer

This plugin owns a relay it starts and the attach target it publishes. Bili owns upstream selection, including explicit overrides and `NO_PROXY`. Preserve native startup when the caller already manages the target. For changes to startup or disposal, check successful attach, startup failure, unexpected exit, and restoration of any state the plugin owns.

For a bug, reproduce the failing case and add a focused regression check if existing coverage misses it. Update the affected user or developer guide alongside behavior changes. Follow the [documentation policy](docs/documentation.md) for language, dated evidence, and resolving discrepancies. Add new maintained guides to the index.

## 3. Verify through the affected entry point

| Change | Checks before committing |
| --- | --- |
| Host or relay code | Run `npm run check` and `npm test`. Lifecycle tests need loopback TCP sockets. |
| Routing, bundle composition, process ownership, or compatibility | Also run the [isolated Web verification](docs/development.md#verification). It installs the tarball, sends model prompts, checks the selected route, and observes child cleanup. Use the local notes to supply the installed bili path. |
| Package exports or shipped files | Inspect the file list from `npm pack --dry-run`. For installation changes, exercise the packed plugin in the temporary profile. |
| Documentation only | Check the changed links, referenced paths, commands, and claims against the repository. Check ignore and package rules if local or shipped material moves. |

Use the disposable profile and dummy credentials for routine integration work. Keep machine notes and test artifacts out of commits. If a required check is blocked, record the exact check and blocker and qualify the result accordingly.

## 4. Review and commit

Review `git diff` and stage only the intended files. Inspect `git diff --cached`, run `git diff --cached --check`, and confirm the staged behavior is the version tested. Use an English Conventional Commit such as `fix: restore the attach target after relay exit`. Check `git status --short --branch` after committing. Report the commit, checks actually run, and any remaining verification gaps.
