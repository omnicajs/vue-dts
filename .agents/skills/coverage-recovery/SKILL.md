---
name: coverage-recovery
description: Measure runtime coverage of vue-dts with Node.js and investigate uncovered paths when asked for coverage analysis or improvements.
---

# Coverage recovery

The project uses Node's test runner and has no dedicated coverage script or
configured percentage target. From the repository root, build and collect
a baseline with the same Node.js version you will use for the final run.

```sh
yarn build &&
node --test --experimental-test-coverage --test-coverage-include='dist/*.js' tests/*.test.mjs
```

The report covers the compiled JavaScript. Match uncovered lines to the
corresponding code in `src/` by inspecting the emitted function. TypeScript
erases types and changes line numbers. Check whether the CLI subprocess
appears in the report before drawing conclusions about CLI coverage.

- Reproduce a missing consumer scenario through the public generator,
  transformer or CLI. For a defensive path, try a real unsupported input,
  such as a malformed `--map` value.
- Use the [test workflow](../test-workflow/SKILL.md) to choose the smallest
  test that proves the behavior. A TypeScript-only regression can need a
  consumer assertion even when runtime coverage is unchanged.
- For apparently unreachable code, explain the invariant that prevents the
  branch. Avoid manufacturing impossible compiler nodes to move a percentage.

Repeat the same build and coverage commands. Report the delta, the behavior
now checked and any unresolved gaps. Keep changes to coverage tooling or
thresholds separate from the investigation unless requested.
