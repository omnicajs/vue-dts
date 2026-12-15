---
name: commit-workflow
description: Plan, split, write or review English Conventional Commits for vue-dts. Use when choosing a subject, scope, breaking-change marker or how to group a yarn.lock update.
---

# Commit workflow

## Choose the boundary

Read the pending changes with `git status --short`, `git diff` and
`git diff --cached`. Inspect relevant untracked files too. If the request
only asks for wording or a split plan, return that proposal without staging.

Group each independently reviewable change with its regression test and
directly related documentation. Keep unrelated cleanup separate. Aim for
each commit to build from a clean checkout.

- Commit dependency changes in `package.json` with the resulting `yarn.lock`
  so an immutable install works at that revision.
- For an independent lockfile refresh, use a separate commit with the header
  `chore(deps): Refreshed yarn lockfile`.
- Leave generated `dist/`, local archives and temporary consumers out.
  Handwritten declarations under `tests/fixture/src/` are intentional inputs.

## Write the message

Use `type(scope): Subject` or `type: Subject` in English. Use lowercase types
and optional lowercase scopes. Start the subject with a capital letter,
describe a completed change in the past tense and omit the final period.
Put motivation, trade-offs and migration details in the body.

| Intent | Example |
| --- | --- |
| New capability | `feat(cli): Added repeatable module mappings` |
| Corrected behavior | `fix(component): Preserved optional props with defaults` |
| Internal restructuring | `refactor(imports): Simplified alias resolution` |
| Test-only change | `test: Covered opt-in global components` |
| Toolchain update | `build(deps): Updated the Vue compiler` |

Use `docs`, `ci`, `perf`, `style` or `chore` when they better describe the
change. Omit the scope when the change spans the package.

Consider the generated declarations part of the public API alongside CLI
flags and ESM exports. If any change in the commit breaks supported usage,
mark the header with `!` and explain the migration in a `BREAKING CHANGE:`
footer. For example, `feat!: Renamed the output directory option` needs
the old and new option names in the footer.

## Create and verify

1. Run focused checks before each commit. Use the
   [contributor checklist](../../../CONTRIBUTING.md#local-development)
   for the full pull request checks.
2. Stage only the intended paths or hunks. Preserve unrelated staged work.
   Choose the check that matches what Git will record.

   - **Index only.** If the index contains exactly the intended changes,
     review `git diff --cached`, run `git diff --cached --check` and commit
     with `git commit -m "..."` once the check passes.
   - **Selected whole files.** If unrelated paths are already staged, review
     `git diff HEAD -- <paths>` and run `git diff --check HEAD -- <paths>`.
     Only after both checks, use `git commit --only -m "..." -- <paths>`.
     This records the full working-tree content of those files. Stage new
     files first so they appear in the diff. Avoid this form when selected
     files contain hunks that must stay out of the commit.
3. Run commands that modify Git state sequentially. Leave existing history
   intact unless a rewrite was requested.
4. Verify `git show -1 --stat` and `git status --short` before the next group.
