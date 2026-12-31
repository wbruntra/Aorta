# aorta.vim

Native Vim modal editing engine for Aorta. Pure Blood over UTF-8 `str` and byte offsets; all
types satisfy `std.Storable`, so `State` can live directly inside `app/`'s `S` struct without any
handles, closures, or globals.

## What works

- **Modes**: `Normal`, `Insert`, `Visual`, `VisualLine`, and `Command` (`:` ex-command line).
- **Count prefix & operator-pending state**: full count accumulation (`5j`, `3w`, `2dd`, `4x`,
  `2d3w`), operator-pending state for `d`, `c`, `y`, `>`, `<`, and a charwise/linewise register
  (`Register`).
- **Core motions**: `h`/`j`/`k`/`l` (with sticky desired column and `$` sticky EOL), `w`/`b`/`e`,
  `0`/`^`/`$`, `gg`/`G` (with optional line counts), `f<ch>`/`F<ch>`/`t<ch>`/`T<ch>`, and `%`
  matching bracket (nesting-aware across lines).
- **Text objects**: `iw`/`aw`, `i(`/a(`, `i{`/`a{`, `i"`/`a"` (plus `]`/`[`/`'`/`b`/`B` aliases),
  usable with operators (`diw`, `ci"`, `da{`) and Visual mode (`viw`, `va(`).
- **Normal actions**: `i`/`a`/`I`/`A`/`o`/`O`, `x`, `dd`/`yy`/`cc`, `>>`/`<<`, `p`/`P`, `u`,
  `Ctrl+R`, `v`/`V`, `Esc` back to `Normal`, and `:` ex-commands (`:w`, `:q`, `:wq`, `:q!`,
  `:<line>`).
- **Undo/Redo**: bounded snapshot stack (`max_undo`, default 100) collapsing each `Insert` session
  into one undo step and supporting counts (`2u`, `2 Ctrl+R`).
- **Status-bar mode badge**: `State.badge()` returns a `ModeBadge` (`NORMAL`, `INSERT`, `VISUAL`,
  `V-LINE`, `COMMAND`, pending key sequence like `2d`, `command_line`, and theme-aware
  `AccentRole` + `role_key`). `State.badge_text()` returns a compact single-string summary.
- **UTF-8 & CRLF safety**: delegates grapheme snapping, stepping, and backspace/delete to
  `aorta.graphemes`, and preserves CRLF line endings on `Enter`, `o`/`O`, and linewise paste.

## Key API (`namespace aorta.vim`)

- `State.new() -> State`
- `State.press(mut s, text, anchor, caret, key) -> Outcome` (alias: `State.handle_key`)
- `State.feed(mut s, text, anchor, caret, seq) -> Outcome`
- `State.selection_span(s, text, anchor, caret) -> Span`
- `State.badge(s) -> ModeBadge` / `State.badge_text(s) -> str`
- `State.pending_keys(s) -> str` / `State.clear_pending(mut s)`
- `parse_ex_command(raw) -> Command`

## Verification

Run in an isolated lane (`.blood/ws/w13-vim`, `--db ../../db/w13-vim`):

```sh
/Users/apple/.blood/toolchains/v0.0.23/blood test mods/vim --engine native --db ../../db/w13-vim
```

## Integration notes

- Not yet wired into `app/`.
- On key input, call `state.press(text, anchor, caret, key)` and apply `outcome.text`,
  `outcome.anchor`, `outcome.caret` when `outcome.handled` is true.
- Dispatch `outcome.command` (`.Write`, `.Quit`, `.WriteQuit`, `.ForceQuit`, `.GotoLine(n)`) to
  the host editor actions.
- Render `state.badge()` in the status bar, mapping `badge.role` / `badge.role_key` to theme
  colors from `app/theme.blood`.
