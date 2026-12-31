# aorta.debugpro

Rich VS Code / Debug Adapter Protocol (DAP) debugging models for Aorta:

- **Rich Breakpoint & Exception Store (`BreakpointProStore`)**: standard, conditional (`condition`), hit-count (`hit_condition`: `== N`, `= N`, `!= N`, `> N`, `>= N`, `< N`, `<= N`, `% N`, bare `N`), logpoint (`log_message` with `{expr}` template interpolation and `{{`/`}}` escaping), and exception breakpoint filters (`all`, `uncaught`, `userUnhandled` with optional conditions).
- **DAP JSON Request Builders**: `setBreakpoints` (1-based lines, enabled breakpoints only, `condition`, `hitCondition`, `logMessage`) and `setExceptionBreakpoints` (`filters` and `filterOptions`).
- **Inline Variable Values Projector**: scans visible lines up to `stopped_line`, skips strings and comments (including multiline `/* ... */` blocks), deduplicates identifiers in first-appearance order, and emits byte-capped `name = value` badges (`inline_badges`).
- **Disassembly View Model**: parses DAP `disassemble` responses (`body.instructions`, `instructions`, or bare arrays), interleaves source/symbol header rows on location changes, tracks `pc_address`, and provides virtualized `viewport` slicing and `ensure_visible_top` scroll positioning.

All state and view types are plain owned data satisfying `std.Storable` with no GUI or blocking I/O.

## API (`namespace aorta.debugpro`)

- Store & breakpoints: `BreakpointProStore.new`, `add_standard`, `add_conditional`, `add_hit_count`, `add_logpoint`, `remove`, `set_enabled`, `set_condition`, `set_hit_condition`, `set_log_message`, `kind_of`, `breakpoint_at`, `exists`, `list`, `len`, `file_len`, `hits_at`, `record_hit`, `record_hit_with_vars`.
- Hit conditions: `parse_hit_condition`, `eval_hit_condition`, `eval_hit`.
- Logpoints: `parse_log_message`, `log_expressions`, `format_log_parts`, `format_log_message`.
- Exception filters: `is_known_exception_filter`, `exception_filters`, `set_exception_filter`, `set_exception_condition`, `exception_filter_enabled`.
- DAP JSON builders: `set_breakpoints_json`, `BreakpointProStore.set_breakpoints_json`, `set_exception_breakpoints_json`, `BreakpointProStore.set_exception_breakpoints_json`.
- Inline values: `Variable.new`, `line_identifiers`, `inline_badges`.
- Disassembly: `DisassemblyView.from_instructions`, `parse_disassembly_json`, `viewport`, `ensure_visible_top`, `row_len`.

## Verification

Run native tests from the checkout root:

```powershell
blood test mods/debugpro --engine native --db ..\..\db\pc-w15-debugpro
ok listed=0 picked=19 executed=19 passed=19 failed=0 skipped=0 refused=0
```
