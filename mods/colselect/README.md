# aorta.colselect

VS Code / RSCode rectangular column/box selection and multi-cursor text transform engine for Aorta.
Pure Blood with zero external dependencies; every exported type satisfies `std.Storable`.

## Features

- **Rectangular column / box selection (`compute_box_selection`, `compute_box_selection_coords`)**:
  - Single-pass linear scan over the document with zero intermediate line-index allocation and
    pre-sized output vectors.
  - Accurate visual column expansion for tabs (`tab_size`, clamped to `>= 1`).
  - UTF-8 / extended grapheme safety (wide CJK/emoji and combining marks are never split) with an
    ASCII fast path.
  - Safe handling of LF, CRLF, and lone CR line endings.
  - Optional `virtual_space` padding (`pad_spaces`, `is_virtual`) for short lines.
- **Incremental box expansion & contraction (`extend_box_selection`, `step_box_selection`, `extend_box_selection_in_text`)**:
  - Supports Shift+Alt+Up/Down/Left/Right movement with boundary clamping and natural reversal
    when contracted past the anchor.
- **Sorted multi-cursor spans (`to_cursor_spans`, `box_to_cursor_spans`)**:
  - Converts rectangular selections into byte-offset-sorted `CursorSpan` entries preserving
    selection direction (`anchor_byte` / `active_byte`).
- **Multi-cursor text transforms**:
  - `insert_sequence(count, start, step, pad_width)` — zero-padded numeric sequences including
    custom steps and negative values.
  - `align_cursors(lines, cols)` — computes minimal non-zero space-padding edits to align all
    cursors to the maximum visual column (handles unsorted lines and multiple cursors on the same
    line).
  - `sort_lines_unique(text, ascending, case_insensitive, dedupe)` — single-pass slice parser,
    stable iterative bottom-up merge sort (zero string clones), optional O(n) adjacent dedupe, and
    pre-sized output preserving CRLF/LF/CR endings and trailing newline presence.
  - `reverse_lines(text)` — single-pass line reversal preserving line endings and trailing newline.
  - `transpose_selections(texts)` / `transpose_selections_left(texts)` — swap/rotate text across
    multiple selections.

## Verification

```powershell
blood test mods/colselect --engine native --db ..\..\db\pc-w15-colselect
```
