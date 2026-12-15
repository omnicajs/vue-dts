---
name: local-verification
description: Run or troubleshoot vue-dts checks before a commit or pull request. Select focused Node.js tests, run the full Yarn checks or verify the packed CLI and ESM entry points.
---

# Local verification

Use the repository root and the Node.js and Yarn versions declared in
`package.json`. Check `yarn --version` before installing. If it reports a
different version, use the project's pinned Yarn via Corepack. This package
uses the node-modules linker.

## Focus a failure

Tests import compiled modules from `dist/`. Run `yarn build` first whenever
you invoke Node's test runner directly after editing TypeScript.

| Question | Command after building |
| --- | --- |
| Did a transformation or guard change? | `node --test tests/component.test.mjs` |
| Can a consumer use the CLI output? | `node --test tests/integration.test.mjs` |
| Does the CLI expose the documented flags? | `node dist/cli.js --help` |

For documentation changes, check links and examples. For skills, also check
that each folder matches its frontmatter name and that the description
identifies when to use it.

## Full pull request checks

Use a clean checkout for release artifacts. TypeScript can leave stale files
in `dist/` after a source file moves.

```sh
yarn install --immutable &&
yarn lint &&
yarn test &&
yarn pack --out vue-dts.tgz &&
tar -tzf vue-dts.tgz
```

`yarn test` rebuilds the project. The integration test then runs the CLI,
which invokes `vue-tsc`, followed by strict consumer checks. Identify which
phase produced a diagnostic before changing a fixture or the generator.

For packaging changes, verify that the archive includes the `bin` target,
both root `exports` targets and their dependencies. Install the archive in
a separate consumer following the [README](../../../README.md#try-it-locally).
Run the installed CLI and import `generate` from `@omnicajs/vue-dts` to catch
missing files or incorrect export paths that local `dist/` imports can hide.

Report failing commands and the first actionable diagnostic. After a fix,
repeat the focused check and any affected downstream checks.
