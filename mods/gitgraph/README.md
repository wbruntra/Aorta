# `aorta.gitgraph`

VS Code / RSCode visual Git commit graph and branch DAG swimlane layout engine for Aorta.
Pure Blood in `namespace aorta.gitgraph` with zero external dependencies. Every exported type
satisfies `std.Storable`.

## Features

1. **Commit Log Parser (`parse_git_log`, `parse_git_log_checked`)**
   - Parses fast NUL-field, RS (`\x1e`) or newline record-delimited `git log` output:
     `GIT_LOG_FORMAT = "%H%x00%P%x00%D%x00%an%x00%ct%x00%s%x1e"`.
   - Parses `%D` decorations into typed `RefBadge`s (`.Head`, `.LocalBranch`, `.RemoteBranch`,
     `.Tag`), including `HEAD -> main`, detached `HEAD`, `tag: v0.1.7`, `origin/HEAD -> origin/main`,
     fully qualified `refs/*` decorations, and optional explicit remote names
     (`parse_refs_with_remotes`).
   - Handles root commits, merge commits (2+ parents), octopus merges (3+ parents), empty
     repositories, and safely skips malformed records (`skipped_records`).

2. **DAG Swimlane Layout Engine (`layout_graph`)**
   - Deterministic linear-time swimlane assignment maintaining a dense active-lane array between
     rows and a 1-to-1 `hash -> lane` index map.
   - Emits per-row `lane_index`, `color_slot` (cycling 8 accessible colorblind-friendly colors in
     `BRANCH_COLORS`), `incoming_edges`, `outgoing_edges`, `pass_through_lanes`, `is_merge`,
     `row_lanes`, and `max_lanes`.
   - Reuses freed slots and compacts interior gaps left after every row so graph width stays tight
     across complex branch/merge and multi-root histories.

3. **Filtering, Search & Virtualized Viewport**
   - `GraphFilter` combines case-insensitive branch/ref (exact or substring), author, and
     subject/hash queries with logical AND via `filter_commits`, `filter_row_indices`, and
     `filter_rows`.
   - `GraphLayout.visible_rows(start, count)` provides O(1) zero-copy slice projection with
     overflow-safe bounds clamping.
   - `format_relative_time(timestamp_s, now_s)` formats relative ages (`just now`, `m`, `h`, `d`,
     `w`, `mo`, `y`) safely across future/skewed and extreme timestamps.
   - `short_hash(hash)` / `short_hash_len(hash, width)` abbreviate hashes on UTF-8 boundaries.

## Verification

Run from the repository root:

```powershell
blood test mods/gitgraph --engine native --db ..\..\db\pc-w15-gitgraph
```

The suite in `mods/gitgraph/gitgraph_tests.blood` includes 16 native tests covering linear
history, feature branch + merge, octopus merge, multiple roots, ref-badge parsing, malformed log
records, lane reuse/compaction, accessible color cycling, filtering, O(1) viewport slicing,
relative timestamps, short hashes, determinism, and a 5,000-commit parse/layout/filter benchmark.
