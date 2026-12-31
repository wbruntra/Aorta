# Aorta Data View

`aorta.dataview` provides a native Blood CSV/TSV table model and SVG preview model.
Both models satisfy `std.Storable` and can be stored in Aorta's application state.

## CSV and TSV

`CsvTable.parse(text)` detects comma, tab, semicolon, or pipe delimiters and uses the first
record as headers. Use `CsvTable.parse_with(text, options)` for headerless data or an explicit
delimiter. The parser handles quoted fields, doubled quotes, embedded newlines, and a UTF-8 BOM.
It also reads an unfinished quoted field to the end of the buffer during live edits.

- Use `visible_rows(start, count)` to load the current viewport and `visible_row_count()`
  to size the scrollbar. Ragged rows are padded in the view.
- Use `column_widths()` or `estimate_column_widths(min, max)` for approximate text widths.
  The estimator counts Unicode scalars on the longest line in each cell.
- Use `sort_by_column(col, dir)` for stable numeric ordering when every nonblank value in
  the column parses as a finite number, or for lexical ordering otherwise.
  `sort_by_column_with(col, dir, mode)` selects a strategy explicitly.
- Use `set_filter(query)` and `clear_filter()` for substring matching across cells.
  Queries with non-ASCII characters use Unicode lowercasing. `set_visible_cell(row, col, text)` edits through the active
  filter, and `set_cell(row, col, text)` edits by index in the backing rows.
- `to_csv()` preserves the delimiter, input field quoting, each record separator, the BOM,
  and the final newline on valid input. Edits add quotes when needed. Output follows the
  current sort order and includes rows hidden by the filter.

## SVG preview

`SvgPreview.inspect(text)` sanitizes the SVG and reads the root `viewBox`, `width`,
`height`, and `preserveAspectRatio`. Lengths can be unitless, `px`, `pt`, or percentages.
Use `fit_rect(width, height)` for the initial rectangle. Update zoom and pan with
`zoom_by(factor)`, `pan_by(dx, dy)`, and `reset_view()`, then draw at
`view_rect(width, height)`.

`sanitize_svg(text)` returns sanitized markup and element, path, byte, and removal counts.
It keeps basic SVG shapes, text, gradients, filters, and local fragment references. It removes
scripts, foreign objects, event attributes, style and animation elements, inline styles, XML
directives, and external direct references. Incomplete SVG and other document types produce
empty preview markup. Render the result as an SVG image with external resource loading disabled.

## Native tests

```powershell
blood test mods/dataview --engine native --db ..\..\db\pc-w15-dataview
```
