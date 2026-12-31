# `aorta.merge3`

VS Code / RSCode 3-way line merge engine and inline conflict resolver for Aorta.
Pure Blood in `namespace aorta.merge3`; no GUI, no IO, no globals, no processes.
Depends only on `aorta`.

## Capabilities

1. **Conflict Marker Scanner (`scan_conflicts`)**
   - Single-pass linear scanner using byte-level newline scanning (`std.bytes.find_byte2`) with zero allocations on non-marker lines.
   - Recognizes standard 2-way (`<<<<<<<` / `=======` / `>>>>>>>`) and diff3 3-way (`<<<<<<<` / `|||||||` / `=======` / `>>>>>>>`) markers, including matched wider runs (`>= 7`).
   - Preserves CRLF, LF, and lone CR line endings verbatim; keeps a leading UTF-8 BOM outside the first conflict span.
   - Records labels (`current_label`, `base_label`, `incoming_label`), byte spans (`[start_byte, end_byte)`), and 1-based line numbers (`start_line`, `end_line`, `base_marker_line`, `separator_line`).
   - Safely rejects malformed or unclosed blocks (`ok == false`, empty `conflicts`, populated `errors`).

2. **Inline Conflict Actions & Navigation**
   - `resolve_conflict(text, conflict_index, choice)` and `resolve_all(text, choice)` with:
     - `.AcceptCurrent`
     - `.AcceptIncoming`
     - `.AcceptBothCurrentFirst`
     - `.AcceptBothIncomingFirst`
     - `.AcceptBase` (diff3 only; safely rejected on non-diff3 conflicts)
   - `next_conflict(text, line)` / `prev_conflict(text, line)` (and `ScanResult.next_conflict` / `ScanResult.prev_conflict`) with wraparound.
   - `conflict_summary(text)` returning `ConflictSummary { total, diff3_count, two_way_count, ok, error_count }`.

3. **True 3-Way Line Auto-Merge Engine (`merge_three_way`)**
   - `merge_three_way(base, ours, theirs, ours_label, theirs_label, include_base) -> Merge3Result`
   - Uses hash-interned patience-anchored Myers line diffing and conservative diff3 hunk synchronization.
   - Cleanly auto-merges non-overlapping single-side edits and identical convergent edits.
   - Emits valid 2-way or diff3 conflict blocks only where both sides diverged differently; emitted blocks round-trip cleanly through `scan_conflicts` and `resolve_conflict`.

## Tests

Run from the repository root:

```powershell
blood test mods/merge3 --engine native --db ..\..\db\pc-w15-merge3
```

Tests live in `mods/merge3/merge3_tests.blood` and cover 2-way and diff3 scanning, CRLF/BOM/EOF-newline preservation, wider and lookalike markers, malformed/unclosed marker rejection, all five resolution choices, multi-conflict `resolve_all`, wrapping navigation, 3-way auto-merge (clean, convergent, conflicting 2-way/diff3, empty base, delete-modify, CRLF, mixed hunks), and a 20,000-line scan performance test.
