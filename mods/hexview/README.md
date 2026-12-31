# aorta.hexview

Native Hex / Binary Editor engine for Aorta. Pure Blood over raw `[u8]` / `std.bytes.Bytes`; every
exported type satisfies `std.Storable`, so `HexViewState` can live directly inside `app/`'s `S`
state struct without handles, closures, or globals.

## What works

- **Virtualized 16-byte-per-row viewer**: formats only the rows inside `Viewport` directly from a
  borrowed `[u8]` slice (`format_visible_rows`, `format_row`, `format_row_into`) with zero full-file
  string clones.
- **Cursor navigation & selection**: byte offset cursor, high/low nibble state, hex/ASCII pane
  focus, arrow/page/RowHome/RowEnd/DocStart/DocEnd/nibble/goto-offset actions, Shift-selection
  extension, and automatic viewport scrolling.
- **Editing, sparse dirty tracking, and undo/redo**: hex nibble editing (`type_hex_char`,
  `write_hex_nibble`), ASCII/byte replacement, grouped multi-byte overwrite (`write_bytes`) and
  selection fill (`fill_selection`), bounded undo/redo stack (`DEFAULT_MAX_UNDO = 256`), and a
  sorted sparse `DirtyEntry` table that automatically clears dirty flags when bytes revert to the
  saved baseline.
- **Data Inspector (`LE` / `BE` toggle)**: decodes `u8`, `i8`, `u16`, `i16`, `u32`, `i32`, `u64`,
  `i64`, `f32`, `f64` (with `NaN`/`+Infinity`/`-Infinity` formatting), strict UTF-8 scalars, and
  8-bit binary strings at the cursor, plus `format_inspector_fields` for UI side-panel display.
- **Fast byte/ASCII search**: SIMD-backed `find_next`, chunked backward `find_prev`,
  `find_ascii_next`/`find_ascii_prev`, capped `find_all_offsets`, `parse_hex_pattern`, and
  `parse_goto_offset` (decimal, `0x`, `$`, and trailing `h`).
- **UI layout & formatting helpers**: `00000000` offset column (expanding cleanly past 4 GiB),
  8+8 grouped hex bytes, printable ASCII column, per-row `u16` bitmasks for dirty, selection, and
  search-match highlights, `compute_column_layout` / `hit_test_char_col`, and `status_summary`.

## Key API (`namespace aorta.hexview`)

- `HexViewState.new()` / `HexViewState.with_viewport(visible_rows)`
- `HexViewState.navigate(mut s, action, total_len, extend_selection) -> u64`
- `HexViewState.write_hex_nibble` / `type_hex_char` / `write_byte` / `write_ascii_byte` / `write_bytes` / `fill_selection`
- `HexViewState.undo` / `redo` / `mark_saved` / `row_dirty_mask`
- `format_row` / `format_visible_rows` / `format_row_into`
- `inspect_at(bytes, offset, endianness) -> InspectorValue` / `format_inspector_fields`
- `find_next` / `find_prev` / `find_ascii_next` / `find_ascii_prev` / `find_all_offsets`
- `parse_hex_pattern` / `parse_goto_offset`
- `compute_column_layout` / `hit_test_char_col` / `status_summary`

## Verification

```powershell
$env:AORTA_BLOOD_HOME = '<workspace>\.tools'
.\tools\hb.ps1 -Lane hexview test mods/hexview --engine native
```
