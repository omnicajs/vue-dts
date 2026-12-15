---
name: test-workflow
description: Design vue-dts tests from the public API. Choose a package check, an exported function test, a CLI scenario or a strict TypeScript consumer fixture.
---

# Test workflow

## Start from the public API

Before choosing a test file, describe the scenario from the consumer's
perspective. Who uses the library, through which public entry point, with
what input? What observable result would change if a regression shipped?
Reproduce that behavior before the fix.

There are two consumers to consider.

- **A library author** installs the package, invokes `vue-dts` or calls a
  root export such as `generate`. Check [package.json](../../../package.json)
  for entry points, [the README](../../../README.md) for supported usage
  and [the root module](../../../src/index.ts) for exported functions and
  types. Observable results include emitted paths, return values, diagnostics
  and exit status.
- **An application developer** imports the generated library declarations.
  Check which imports resolve and which expressions TypeScript accepts or
  rejects. For example, the fixture's `Editor` accepts a string or number
  in a `change` event and rejects a boolean.

A refactor that preserves these behaviors should keep the tests green.
If the proposed test names a private helper, AST traversal step, temporary
directory or compiler-generated identifier, restate it as a consumer
scenario. For instance, check that `editor.focus()` works and the private
ref is absent from `EditorExposed`. Avoid assertions about how many helper
nodes were removed. Keep private helpers private.

## Choose the smallest reliable check

- For package metadata, validate the manifest and inspect the archive.
  For entry point resolution, [install the archive](../local-verification/SKILL.md)
  and use the package name or installed binary. A relative import from
  `dist/` bypasses package exports.
- For a transformation exposed by `componentDeclaration` or
  `rewriteDeclaration`, use the root module in
  [component.test.mjs](../../../tests/component.test.mjs). A focused test
  can show that a module specifier changes while an identical string
  literal type keeps its value.
- For inference, module resolution or compiler output, use
  [integration.test.mjs](../../../tests/integration.test.mjs). Add a small
  SFC or type to `tests/fixture/src/` and consume the emitted files from
  [consumer.ts](../../../tests/fixture/consumer.ts). Keep fixtures self-contained.
- For a CLI error, run the compiled CLI in a temporary project. Assert the
  exit status and the meaningful part of the diagnostic. The integration
  helper `run` expects success, so capture the process result separately
  for expected failures.

## Check the generated API

For example, exercise the fixture through its generated entry point.

```ts
import type { Editor } from './types'

declare const editor: InstanceType<typeof Editor>
editor.$emit('change', 'ok')
editor.$emit('change', 42)
// @ts-expect-error A boolean is outside the declared payload type.
editor.$emit('change', true)
```

The positive calls catch a missing or narrowed event. The negative call
catches an event widened to accept any payload.

1. Keep the fixture source removal before consumer checks. Otherwise an
   unresolved alias can accidentally resolve into the original project.
2. Keep `strict` enabled and `skipLibCheck` false. Pair valid calls with
   `@ts-expect-error` on a single invalid expression. Vary one thing at a
   time so an unrelated error cannot satisfy the assertion.
3. For global registrations, check the default and opt-in consumers in
   separate compiler runs. An augmentation affects the entire program.
4. For compiler upgrades, exercise props with defaults, event payloads, slot
   arguments and exposed methods. Check that private refs stay private and
   generic components still infer type parameters. Verify handwritten
   `.vue.d.ts` overrides when changing file selection.
5. Prefer type checks over snapshots of helper names, whitespace or compiler
   formatting. A passing text comparison alone cannot establish that an
   invalid event payload was rejected.

Run `yarn test` to rebuild and execute the suite.
