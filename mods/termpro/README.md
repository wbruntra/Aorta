# aorta.termpro

VS Code-style Terminal Sticky Scroll, cross-platform Shell Profiles Registry, and Editor-Area /
Split Terminal Placement Manager for Aorta. Pure Blood with zero OS, process, window, filesystem,
or clock dependencies; every type is plain owned data (`std.Storable`) ready to live inside the
app state struct `S` of `ui.app.Runner.next`.

## Components

1. **Terminal Sticky Scroll (`TerminalSticky`)**
   - Tracks OSC 133/633 `CommandSpan` records `(prompt_row, output_start_row, output_end_row, command_text, exit_code: Option<i32>, running: bool)` kept sorted by `prompt_row`.
   - `active_index` / `header` / `header_with` / `sticky_lines` perform O(log n) binary search for the scrolled-off command enclosing `top_row`.
   - Emits up to `max_sticky_lines` (default `5`) wrapped/truncated display lines with UTF-8-safe ellipsis and a status pill (`OK`, `EXIT N`, `RUNNING`, or empty).
   - Auto-hides when the prompt row itself is visible, when scrolled past `output_end_row`, when `max_sticky_lines == 0`, or when `viewport_rows < MIN_VIEWPORT_ROWS` (`3`).
   - Direct lifecycle helpers (`begin_command`, `on_output`, `finish_command`) and OSC payload parser (`on_osc` for `133`/`633` `A`, `B`, `C`, `D[;code]`, `E[;cmd]`).

2. **Cross-Platform Terminal Profiles Registry (`ProfileRegistry`)**
   - Built-in profiles via `ProfileRegistry.for_os(os)`:
     - Windows: `PowerShell 7` (default), `Windows PowerShell`, `Git Bash`, `Command Prompt`, `WSL`.
     - macOS: `zsh` (default), `bash`, `fish`.
     - Linux: `bash` (default), `zsh`, `fish`, `sh`.
   - Custom profile registration/replacement/removal (`register`, `unregister`), default selection (`set_default`, `default_profile`, `resolve`), in-place environment override merging (`merged_env`), and launch argv construction (`argv`).

3. **Editor-Area & Split Terminal Placement Manager (`TerminalHostManager`)**
   - Tracks terminals across `.Panel` and `.EditorArea(group_id)`.
   - Supports moving terminals between Panel and editor groups (`move_terminal`, `move_to_panel`, `move_to_editor`), horizontal/vertical split groups (`split_terminal`, `unsplit_terminal`, `group_members`, `is_split`, `axis_of`), renaming (`rename`), tab color/icon badges (`set_color`, `set_icon`, `badge`), focus cycling (`focus`, `focused_id`, `focus_next`, `focus_prev`), and removal (`kill_terminal`).

## Verification

```powershell
blood test mods/termpro --engine native --db ..\..\db\pc-w15-termpro
```
