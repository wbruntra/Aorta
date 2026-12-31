# aorta.coverage

Native Blood module for VS Code-style test coverage gutters, branch/function stats, and a
bottom-up directory/file coverage summary tree. All state is pure owned data (`std.Storable`);
the app renders gutter indicators and tree rows.

## What works

- **Single-pass LCOV parser (`parse_lcov`, `parse_lcov_with_report`, `merge_lcov`)**:
  - Parses standard `lcov.info` records: `SF:`, `FN:`, `FNDA:`, `DA:`, `BRDA:`, `LF:`, `LH:`,
    `FNF:`, `FNH:`, `BRF:`, `BRH:`, `TN:`, and `end_of_record`.
  - Handles LF and CRLF line endings and files missing a trailing `end_of_record`.
  - Merges duplicate `SF:` records (including Windows/POSIX path aliases) by summing line,
    branch, and function hit counts and recomputing exact totals.
  - Supports summary-only records (no `DA:`/`BRDA:`/`FN:`), clamping merged hits to `found`.
  - Resilient to malformed, truncated, orphan, or overflowing lines (counted in `malformed_lines`).
- **Windows & POSIX path normalization (`normalize_path`, `relative_path`)**:
  - Converts `\` to `/`, lowercases ASCII drive letters (`C:\...` -> `c:/...`), collapses
    repeated `/`, resolves `.` and `..` segments, and strips leading `./` and trailing `/`.
- **Per-file gutter marks & O(log n) viewport queries**:
  - `LineCoverage`: `.Covered(hits)`, `.Uncovered`, `.PartialBranch(taken, total)`.
  - `CoverageStore` keeps files sorted by normalized path and each file's `marks` sorted by
    1-based line number, enabling `gutter_marks_in_range(store, path, first_line, last_line)` in
    O(log F + log n + k) time.
- **Directory & file coverage summary tree (`build_tree`)**:
  - Rolls up line, branch, and function totals bottom-up across folders and workspace total.
  - Formats compact percentage badges (`"94.2%"`) using exact integer-rounded tenths.
  - Maps percentages to tiers: `.High` (`>= 80.0%`, `0x3FB950`), `.Medium` (`>= 50.0%`,
    `0xD29922`), `.Low` (`< 50.0%`, `0xF85149`).
  - Supports sorting by `.NameAsc`, `.NameDesc`, `.CoverageAsc`, `.CoverageDesc` and filtering
    with `uncovered_only: true` (pruning empty folders).

## API (`namespace aorta.coverage`)

| Call | Returns | Meaning |
|---|---|---|
| `CoverageStore.new()` | `CoverageStore` | Empty coverage store. |
| `parse_lcov(text)` | `CoverageStore` | Parse LCOV text into a fresh store. |
| `parse_lcov_with_report(text)` | `(CoverageStore, ParseReport)` | Parse LCOV text and return metrics. |
| `merge_lcov(mut store, text)` | `ParseReport` | Merge LCOV text into an existing store. |
| `gutter_marks_in_range(store, path, first_line, last_line)` | `Vec<GutterMark>` | 1-based inclusive viewport query (O(log n)). |
| `line_coverage(store, path, line)` | `Option<LineCoverage>` | Single-line coverage lookup. |
| `file_stats(store, path)` | `Option<CoverageStats>` | File line/branch/function totals. |
| `file_marks(store, path)` | `Vec<GutterMark>` | All gutter marks for a file, ascending. |
| `file_functions(store, path)` | `Vec<FunctionCoverage>` | Merged function entries for a file. |
| `file_branches(store, path)` | `Vec<BranchCoverage>` | Merged branch entries for a file. |
| `file_paths(store)` | `Vec<str>` | Sorted normalized paths in the store. |
| `workspace_stats(store)` | `CoverageStats` | Totals summed across all files. |
| `remove_file(mut store, path)` | `bool` | Drop one file's coverage. |
| `store.clear()` | `()` | Clear all coverage data. |
| `build_tree(store, opts: TreeOptions)` | `CoverageTree` | Flattened bottom-up summary tree. |
| `find_tree_node(tree, path)` | `Option<u64>` | Look up a tree row by path. |
| `normalize_path(path)` | `str` | Normalize Windows/POSIX path separators and segments. |
| `relative_path(path, root)` | `str` | Normalize and strip workspace root prefix. |
| `format_ratio(hit, found)` | `str` | Format e.g. `"94.2%"`. |
| `format_percent(pct)` | `str` | Format floating-point percentage e.g. `"94.2%"`. |
| `badge_for_ratio(hit, found)` | `CoverageBadge` | Badge text, tier, and color. |
| `badge_for_percent(pct)` | `CoverageBadge` | Badge text, tier, and color. |
| `tier_for(pct)` / `tier_color(tier)` | `CoverageTier` / `u32` | Color tier and packed sRGB hex. |

## App integration calls

Keep `coverage: aorta.coverage.CoverageStore` inside the app's `S` (`std.Storable`) state.

- **On loading / refreshing `lcov.info`**:
  ```blood
  let report = aorta.coverage.merge_lcov(mut s.coverage, lcov_text)
  let tree = aorta.coverage.build_tree(s.coverage, TreeOptions { sort_by: .CoverageAsc, uncovered_only: false })
  ```
- **Each frame (gutter painting for visible rows)**:
  ```blood
  let marks = aorta.coverage.gutter_marks_in_range(s.coverage, active_path, first_visible_1based, last_visible_1based)
  ```
- **On exit**: no handles or resources to close; `CoverageStore` is plain owned data.

## Notes

- Line numbers in `GutterMark` and `gutter_marks_in_range` are **1-based** to match LCOV `DA:`/`BRDA:`.
- `CoverageStore`, `CoverageTree`, and all supporting structs satisfy `std.Storable`.
- No UI widgets, file watchers, or `app/` wiring are included in this module.
