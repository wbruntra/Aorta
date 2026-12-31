# aorta.editorpro

Pure Blood module providing three editor productivity and security features:

1. **VS Code Render Whitespace (`whitespace_marks_into`)**
   - Supports all five `WhitespaceMode` variants. `.None` clears the output, `.Boundary` skips isolated internal spaces, `.Selection` marks whitespace inside active `[lo, hi)` byte spans, `.Trailing` marks trailing whitespace including whitespace-only lines, and `.All` marks every space and tab.
   - `whitespace_marks_into(line, mode, selections, tab_size, mut out)` emits `WhitespaceMark { byte_offset, visual_col, kind: .SpaceDot | .TabArrow }`. It reuses the output vector and allocates zero heap bytes when the caller reserves enough capacity for the marks.

2. **Invisible, Control & Trojan-Source Bidi Unicode Detector (`scan_unicode_hazards` / `scan_unicode_hazards_into`)**
   - Single-pass UTF-8 scanner flagging:
     - Trojan-Source Bidi overrides/isolates (`U+202A..U+202E`, `U+2066..U+2069`) with `.SecurityBidi` severity.
     - Zero-width spaces and joiners (`U+200B..U+200D`), word joiners and invisible operators (`U+2060..U+2064`), and mid-file `U+FEFF` with `.Warning` severity. A BOM at byte zero is allowed.
     - Non-breaking space (`U+00A0`) with `.Warning` severity.
     - C0/C1 control characters (`U+0000..U+001F` excluding `\t`, `\r`, `\n`, plus `U+007F` and `U+0080..U+009F`) with `.Warning` severity.
   - Emits `UnicodeHazard` entries with `byte_offset`, `byte_len`, zero-based `line` and Unicode scalar `col`, `codepoint`, `kind`, `severity`, and formatted hex `label` (`[U+202E]`).

3. **LSP Folding Ranges + `#region` + Indentation Fallback Merger (`FoldingStore`, `std.Storable`)**
   - `parse_lsp_folding_ranges`: parses LSP `textDocument/foldingRange` arrays or JSON-RPC `"result"` envelopes (`startLine`, `endLine`, `kind`: `comment` | `imports` | `region`, optional `collapsedText`).
   - `scan_region_markers`: pairs nested `#region`/`#endregion`, `// region`/`// endregion`, `// #region`/`// #endregion`, and `/* #region */`/`/* #endregion */` markers.
   - `scan_indent_folding_ranges`: indentation-based fallback folding.
   - `FoldingStore.merge` / `FoldingStore.merge_json` / `merge_folding_ranges`: merges LSP > markers > indentation without duplicate start lines or overlapping broken ranges.
   - Supports `fold_all_comments`, `fold_all_imports`, `fold_all_regions`, `fold_level(n)`, `unfold_level(n)`, `fold_all`, `unfold_all`, `find_range`, and `is_line_hidden`.
   - `FoldingStore` is pure owned data satisfying `std.Storable`.

## Testing

```powershell
blood test mods/editorpro --engine native --db ..\..\db\pc-w15-editorpro
```
