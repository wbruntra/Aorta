# aorta.gitops

Native Git Worktree Manager and Interactive Rebase (`git-rebase-todo`) editor engine for Aorta.
Pure Blood over plain owned data; every exported type satisfies `std.Storable`.

## What works

- **Git Worktree Manager**:
  - `parse_worktree_porcelain(input)` parses `git worktree list --porcelain` (main and linked
    worktrees, `HEAD` SHA, `branch`, `detached`, `bare`, `locked [reason]`, `prunable [reason]`)
    with CRLF/LF/CR handling, spaces in Windows/POSIX/UNC paths, and diagnostic recovery on
    malformed blocks.
  - Safe argv command builders and validation (no shell invocation):
    - `build_worktree_add` (new branch, existing branch, detached HEAD; rejects duplicate paths,
      already checked-out branches without `force`, invalid branch names, and option-injection paths)
    - `build_worktree_remove` (refuses removing main worktree unconditionally; refuses removing
      locked worktrees without `force`, emitting double `--force` when forced)
    - `build_worktree_lock` / `build_worktree_unlock`
    - `build_worktree_prune`
- **Interactive Rebase (`git-rebase-todo`) Engine**:
  - Lossless parser and serializer supporting all actions: `.Pick`, `.Reword`, `.Edit`, `.Squash`,
    `.Fixup` (including `-c`/`-C`), `.Drop`, `.Exec`, `.Break`, `.Label`, `.Reset`, and `.Merge`
    (including `-c`/`-C`), preserving comments, blank lines, unknown lines, short aliases, and
    exact per-line endings (`\r\n`, `\n`, `\r`, or none on EOF).
  - `RebasePlan`: move entries up/down (skipping comments/blanks and preserving slot line endings),
    change commit actions, validate invariants (rejects `squash`/`fixup` with no preceding kept
    commit, missing SHAs, empty `exec`, missing/duplicate/undefined labels), compute resulting
    commit counts and `SquashGroup` previews, and bounded undo/redo.

## Verification

```powershell
blood test mods/gitops --engine native --db ..\..\db\pc-w15-gitops
```
