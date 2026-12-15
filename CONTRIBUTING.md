# Contributing to vue-dts

For a bug, [open an issue](https://github.com/omnicajs/vue-dts/issues/new/choose)
with a small, self-contained reproduction. For larger changes, please discuss the
public API in an issue before implementation. Keep feedback specific and respectful.

## Local development

Use Node.js 22.12+ and Yarn 4.12.0. With Corepack installed, run the following
commands in a clean checkout.

```sh
corepack enable
yarn install --immutable
yarn lint
yarn test
yarn pack --out vue-dts.tgz
```

`yarn test` builds the CLI and runs the Node.js test suite. The integration test
generates declarations, removes the original sources, then checks two consumers
with TypeScript in strict mode. One explicitly imports the optional globals.

## Pull requests

1. Branch from `main` and add a failing test. Use a small fixture you can share
   under the MIT license. Keep library-specific mappings in the calling project.
2. Check both valid uses and invalid ones with `@ts-expect-error`. Avoid relying
   on a snapshot of compiler formatting.
3. For compiler upgrades, verify the Vue constructor parameter positions, slot
   wrappers and generic signatures against the emitted declarations.
4. Run the checks above and explain the consumer impact in your pull request.

## Commits

Use focused Conventional Commits in English. Describe the completed change
with a capitalized, past-tense subject such as
`fix(component): Preserved overloaded component events`. Scopes are optional.
Include the regression test with its fix and keep dependency changes together
with their lockfile updates. For examples and breaking changes, see the
[commit workflow](.agents/skills/commit-workflow/SKILL.md).

## CI draft

[ci.yml](.github/__workflows__/ci.yml) is inactive. A maintainer with workflow
permissions should review the actions and Node.js matrix, move the file to
`.github/workflows/ci.yml`, and confirm both jobs pass. The draft has read-only
repository permissions and contains no publishing step.

Contributions are licensed under the [MIT license](LICENSE).
