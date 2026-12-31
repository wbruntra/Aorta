# `aorta.auxwindows`

`WindowManager` coordinates the main editor window and floating editors. Its
owned Blood state satisfies `std.Storable`. The host owns the OS windows,
buffer contents, and LSP connection. The manager stores buffer IDs and
revisions and queues commands without calling the OS or an LSP server.

## Host integration

Start with `WindowManager.new()` or `WindowManager.new_with(bounds)`. The main
window has ID zero and survives an empty tab strip. Auxiliary IDs increase
monotonically. Each window has bounds, a title, an always-on-top flag, an
ordered list of shared buffer IDs and an optional active tab. Use
`focus_window` to update the most recently used (MRU) order.

Read `commands()` in order and call `clear_commands()` after processing them.

| Command | Host action |
| --- | --- |
| `.CreateOsWindow` | Create the auxiliary window at the supplied bounds. Read presentation state from `get_window`. |
| `.CloseOsWindow` | Remove the specified OS window. |
| `.FocusOsWindow` | Give focus to the specified window. |
| `.OpenLspBuffer` | Send one `didOpen` when the first view opens. |
| `.ChangeLspBuffer` | Send one `didChange` for the new shared revision. |
| `.SyncBufferRev` | Refresh one editor view from the shared buffer. |
| `.ReleaseLspBuffer` | Send `didClose` after the last view closes. |

Route LSP commands by `buf_id`. The window field on a change identifies a
live view, which may differ from the editing window. Use either
`note_buffer_changed` to increment the revision or `sync_buffer_revision`
to supply a newer revision. Closed buffers and stale or repeated revisions
produce no change commands. Reopening a known ID retains its last revision.

## Moving tabs

- `should_tear_off` uses screen pixels. A drag tears off once it is more
  than the threshold beyond any edge of the host window.
- `detach_tab` places an 800 by 600 window on the monitor under the pointer,
  including displays to the left of or above the primary display.
- `move_tab_between_windows` reorders or transfers a tab. A duplicate at
  the destination becomes active and keeps its position.
- `redock_window` and `redock_all` append unique tabs to main in order.
  Moving the last tab out of an auxiliary window closes it. `close_window`
  closes its tabs and restores focus to the most recently used survivor.
- `open_aux_window` allows an empty window while the host populates it.
  `close_empty_aux_windows` removes any abandoned empty windows.

## Layout persistence

Save with `to_layout_json()`. Restore with `WindowManager.from_layout_json(text,
monitors)` or `parse_layout_json(text, monitors)` after restoring the shared
buffer store with matching IDs. The versioned JSON carries the window layout,
focus history and buffer revisions. Pending commands and document contents
stay out of the file. Restore reconstructs ownership, queues creation and
synchronization commands, then focuses the selected window.

The reader accepts an optional UTF-8 BOM and limits input to 1 MiB. It rejects
unknown fields, unsupported versions, absent main windows, duplicate IDs or
tabs within a window, and invalid active tabs. Empty auxiliary windows are
pruned. `clamp_to_monitors` fits each rectangle to a connected display while
preserving its maximized flag. With no usable monitor information, only the
minimum size is enforced.

## Native tests

Run from the isolated checkout with Blood 0.0.23 and the native linker configured.

```powershell
blood test mods/auxwindows --engine native --db ..\..\db\pc-w15-auxwindows
```
