---
name: yarn-lock-conflict-resolution
description: Resolve a conflicted yarn.lock during a vue-dts merge or rebase while preserving intentional dependency updates on both sides.
---

# Resolve a Yarn lockfile conflict

1. Confirm the active operation with `git status` and check for unmerged
   entries with `git ls-files -u -- yarn.lock`. If the file is already
   resolved, leave it in place. Preserve any manual work before proceeding.
2. Compare the dependency changes on both sides, including lockfile-only
   updates. For a normal content conflict, inspect `git show :2:yarn.lock`
   and `git show :3:yarn.lock`. Resolve `package.json` first, preserving
   intended dependency ranges, peer requirements and the Yarn version.
3. For an ordinary two-sided conflict, use the current `HEAD` lockfile as a
   starting point. In a merge this is the checked-out branch. During a
   rebase it includes the new base and commits already replayed. Recheck
   this choice at each conflict. Handle deletions or a missing baseline
   according to the actual dependency change. Allow lockfile edits only for
   this regeneration command, even when Yarn defaults to immutable installs
   in CI.

   ```sh
   git restore --source=HEAD --worktree -- yarn.lock &&
   YARN_ENABLE_IMMUTABLE_INSTALLS=false yarn install
   ```

4. Review the regenerated resolutions against both sides. A manifest can
   allow multiple versions, so a plain install can lose an intentional
   lockfile-only update. Reapply the intended targeted update with Yarn
   if needed. Avoid a blanket upgrade or manual edits to generated entries.
5. Check `git diff -- package.json` for edits Yarn made during regeneration.
   Stage intended manifest changes before validating. Verify that Yarn can
   install without further lockfile edits, then stage the regenerated file.

   ```sh
   yarn install --immutable &&
   git add -- yarn.lock &&
   git diff --cached --check &&
   git diff --cached -- package.json yarn.lock &&
   git status --short
   ```

If either install fails, leave `yarn.lock` unmerged, correct the cause and
repeat the failed check before staging. Check for unrelated version churn
and any remaining unmerged paths.
Continue the merge or rebase only within the requested task. For ordinary
dependency updates, follow the [commit workflow](../commit-workflow/SKILL.md).
