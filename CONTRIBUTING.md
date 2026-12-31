# Contributing to OpenCode Lookout

Start with a focused issue for substantial behavior or API changes. Bug fixes,
tests, and documentation improvements can go directly to a pull request. Keep
unrelated cleanup separate. Contributions are licensed under [MIT](LICENSE).

## Set up

Use Node.js 26.4.0+ and npm for development, as required by OpenTUI 0.9.19.
Use npm 12 or later to install the lockfile. npm 10 misresolves the patched
override graph and rejects `npm ci`; do not remove the overrides to work around it.
Runtime CI installs with npm 12.2.3 while still running tests on Node 22 and 24.
`make check` also installs and audits the packed artifact in a temporary consumer
directory. It requires registry access and fails closed on registry errors.
After editing `src/tui.tsx`, run `npm run build` and review `dist/tui.js` alongside
the source. `build:check` requires byte-identical output from the pinned compiler.
The generated TUI is committed so production-only runtime tests can pack the
same artifact without installing build tools. It remains security-scanned.
Development uses Node 26 declarations. Do not assume a type-checked Node API is
available to the offline CLI on Node 22; its production-only runtime tests remain required.
The offline CLI retains Node.js 22+ support with production
dependencies only. OpenCode 2.4.1 is needed only for live integration
tests. The optional terminal harness needs `/usr/bin/expect` (macOS or Linux).

```sh
git clone https://github.com/sodejm/opencode-lookout.git
cd opencode-lookout
npm ci --ignore-scripts
make check
```

Do not load an unreviewed contribution into your personal OpenCode environment.
Use `npm run test:integration` or `npm run test:tui`: these start an isolated server
with temporary HOME/XDG directories and deny provider and tool use. See
[Validation](docs/VALIDATION.md) for the runtime matrix and limitations.

## Make a change

1. Create a focused branch. Reproduce a behavioral bug with a test when practical.
2. Preserve the plugin ID, RPC contract, configuration markers, and offline
   recovery commands unless a migration has been explicitly agreed.
3. Use typed TypeScript contracts and JSDoc for exported JavaScript behavior.
   Explain non-obvious constraints and failure paths, not routine assignments.
4. Update affected user and architecture docs. For security-sensitive changes,
   update the [threat model](docs/THREAT_MODEL.md) and test failure/recovery paths.
5. Run `make check`. For UI or config changes, also run both terminal cases in the
   validation guide. Do not describe unavailable checks as passing.
6. Review the diff for credentials, personal paths, transcripts, and unrelated
   edits. Never commit retained test fixtures or global OpenCode configuration.
7. Submit a PR with the behavior change, evidence, compatibility impact, and
   recovery procedure. A maintainer reviews the exact revision before merging.

Format source with the pinned Prettier version:

```sh
npm exec -- prettier --write 'src/**/*.{mjs,ts,tsx}' 'test/**/*.mjs' 'bin/*.mjs' 'scripts/*.mjs' '*.json'
```

## Dependencies and CI

Keep the SDK and OpenTUI versions aligned with the tested OpenCode release. Commit
`package-lock.json`; install with scripts disabled. Explain new dependencies and
their trust implications. CI checks quality on Node.js 26 and runtime tests with
production dependencies on Node.js 22 and 24. The Docker job
exercises real OpenCode loading and terminal workflows; it does not prove provider
authentication or pixel-level rendering. All security severities block release.

GitHub Actions use pinned revisions and read-only repository permissions, except
the existing CodeQL job's `security-events: write` permission to upload scan
results and the manual npm job's `id-token: write` for trusted publishing.
Do not add secret-bearing PR jobs, `pull_request_target` execution of
contributor code, or automatic publishing. AI-assisted contributions have the
same testing, attribution, security, and human-review requirements as other work.

The committed `sbom/cyclonedx.json` is generated from the npm lockfile using
npm 12.2.3, including development and optional dependencies represented there.
After changing `package.json` or `package-lock.json`, run `npm run sbom:write`
and commit the result. `make check` regenerates and compares the inventory; the
required Quality job runs this check for pull requests. This pre-build inventory
does not describe the installed runtime tree, external host-provided peers, or the
contents of a built or deployed artifact.

## Agent and editor development

OpenCode reads `opencode.json` and the shared `AGENTS.md`/contributor guidance.
Copilot's repository instructions point to the same contract. Neither adapter
selects models, grants permissions, loads this plugin, or installs MCP servers.

Open `opencode-lookout.code-workspace` in VS Code, review Workspace Trust, and run
**Lookout: install** yourself. Accepting recommended extensions is optional.
Tasks cover checks, lint, tests, Docker compatibility, security, and release
assessment. Tasks do not run on workspace open. Use the workspace TypeScript
version after installation. Terminal tests need Linux/macOS; use Docker on other
hosts. No editor task loads the plugin into personal configuration.

## Dependency remediation

The development lockfile overrides vulnerable versions of `glob` (9 and up),
`minimatch` (7 and up), and `parse5` (7 and up) with 15.0.20, 11.0.31, and
8.1.1 respectively. The OpenCode SDK also pulls in npm tooling. For
`@npmcli/run-script` 10.0.4 we use `node-gyp` 13.2.0, which supports `tar` 8.
For `pacote` 21.5.1 we pin `tar` 8.2.3 to avoid the vulnerable 7.x line.

Do not use the SDK's private copy of `pacote` to pack directories. It expects
the Node stream API from `tar` 7 and fails with `tar` 8. Lookout uses the
public plugin APIs and the standalone npm CLI for packing. `make check` verifies
the compiled TUI and enforces the complete installed consumer dependency list.
Run it and the server/TUI compatibility suite after each override change.
Remove each override once the upstream graph resolves patched versions and
the checks pass.

Dependabot groups CodeQL initialization and analysis so both steps use the same
release. Keep their immutable commit pins synchronized.

Major updates for Solid, Babel, and TypeScript are deferred until their peers
support them: `@opentui/solid` 0.9.19 requires Solid 1, `babel-preset-solid` 1.9.19
requires Babel 7, and `typescript-eslint` 8.79.0 requires TypeScript below 6.1.
Remove the corresponding Dependabot major-update ignore when compatible peers
are available and the full checks pass. Patch and minor updates remain enabled.
The supported OpenCode API boundary remains 2.4.1.
