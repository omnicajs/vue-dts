---
name: test-workflow
description: Design regression tests for vue-dts transformations, CLI behavior and generated Vue types. Choose between a small Node.js test and a strict TypeScript consumer fixture.
---

# Test workflow

Identify a concrete consumer expression, module import or CLI invocation
that currently fails or incorrectly succeeds. Reproduce it before the fix.

## Choose a test boundary

- For a local transformation, add a minimal declaration to
  [component.test.mjs](../../../tests/component.test.mjs). Check the relevant
  invariant, such as a preserved generic signature or an untouched string
  literal next to a rewritten module specifier.
- For inference, module resolution or compiler output, use
  [integration.test.mjs](../../../tests/integration.test.mjs). Add a small
  SFC or type to `tests/fixture/src/` and consume the emitted files from
  [consumer.ts](../../../tests/fixture/consumer.ts). Keep fixtures self-contained.
- For a CLI error, run the compiled CLI in a temporary project. Assert the
  exit status and the meaningful part of the diagnostic. The integration
  helper `run` expects success, so capture the process result separately
  for expected failures.

## Protect the consumer contract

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
