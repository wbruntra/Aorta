# Bracket pair colorization and guides

`aorta.bracketcolor` provides bracket spans and guide geometry for an editor
renderer. Build an index when the document revision or tab size changes and
reuse it for scrolling and cursor movement.

```blood
let index = aorta.bracketcolor.scan(text, tab_size)
let viewport = aorta.bracketcolor.Viewport {}
let options = aorta.bracketcolor.Options { guides: .Active }
aorta.bracketcolor.query(index, first_visible_line, end_visible_line, .Some(cursor_byte), options, mut viewport)
```

## Settings and theme keys

| VS Code setting | Module option | Default |
| --- | --- | --- |
| `editor.bracketPairColorization.enabled` | `colorize` | `true` |
| `editor.guides.bracketPairs` | `guides` | `.Off` |
| `editor.guides.bracketPairsHorizontal` | `horizontal` | `.Active` |
| `editor.guides.highlightActiveBracketPair` | `highlight_active` | `true` |

`.Off`, `.Active` and `.All` correspond to `false`, `"active"` and `true`.
The renderer resolves `bracket_theme_key(span.slot)` and
`guide_theme_key(guide)` against the current theme. The six normal slots
cycle by nesting depth, with the same slot on both ends of a pair.
`ERROR_SLOT` maps to `editorBracketHighlight.unexpectedBracket.foreground`.

## Coordinates and matching

- Viewports use a half-open range of zero-based logical lines. Spans are
  sorted by absolute UTF-8 byte offset and cover one ASCII byte each.
- The active pair is the deepest balanced pair containing the cursor byte,
  including the bracket bytes. It is available independently of render options
  and viewport bounds. Pass `.None` to query without a cursor.
- Guide segments are clipped to the viewport. Vertical segments use
  `[first_line, end_line)`. Horizontal segments use `[first_column, end_column)`
  and specify the top or bottom of their row.
  The vertical column is the minimum of the endpoint columns and intervening
  nonblank indentation. Tabs expand to tab stops, and each UTF-8 scalar
  advances one column. Renderers handle font shaping and wrapping.
- The scanner recognizes `()`, `[]`, `{}`, line comments, non-nesting block
  comments, and escaped single-, double- and backtick-quoted strings. Backtick
  literals are opaque, including interpolation. Single and double quotes
  recover at an unescaped line break. LF, CRLF and CR each count as one break.
- A mismatched closer uses the error color and leaves the opener stack intact
  so a later matching closer can still pair. Unmatched openers keep their
  normal text color.

## Cost and verification

The scanner reserves bounded buffers before its single pass over the source.
Opener links serve as the stack. A range-minimum tree built over line indents
keeps guide geometry independent of the number of rows crossed. Viewport
queries binary-search the bracket index and reuse the caller's output vectors.

If the source exceeds 4 MiB, 262,144 lines, 262,144 bracket tokens or 1,024
levels of nesting, `Index.status()` reports the limit and queries return empty
results. The test suite includes a native 50,000-line scan and 500 viewport
queries against the same index.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/hb.ps1 -Lane bracketcolor test mods/bracketcolor --engine native
```
