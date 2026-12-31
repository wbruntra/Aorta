# aorta.hierarchy

Native Blood module for Call Hierarchy and Type Hierarchy tree state, virtualized flat row
projection, keyboard navigation, and LSP 3.17 JSON-RPC request/response codecs. All state is
plain owned data (`std.Storable`), with no file, process, or UI handles.

## Features

1. **Call Hierarchy & Type Hierarchy Tree State (`HierarchyTree`)**
   - `HierarchyKind`: `.IncomingCalls`, `.OutgoingCalls`, `.Supertypes`, `.Subtypes`.
   - `HierarchyItem`: `name`, `detail`, `kind`, `uri`, `range`, `selection_range`, `tags`,
     plus optional `data_json` for opaque LSP server tokens.
   - `CallSite`: `from_ranges` list with call-site count and primary site helpers.
   - Lazy expansion lifecycle (`LoadState`: `.Unloaded`, `.Loading`, `.Loaded`) returning
     `ExpandOutcome` (`.NeedsFetch`, `.Expanded`, `.Collapsed`, `.AlreadyLoading`, `.Leaf`,
     `.Blocked`, `.Invalid`).
   - Depth cap at `MAX_DEPTH = 32` and ancestor-chain cycle detection (`is_cycle: true`) while
     preserving shared diamond DAG branches without false cycle flags.
   - Direction switching (`toggle_direction`: `IncomingCalls <-> OutgoingCalls`,
     `Supertypes <-> Subtypes`) preserving root items and resetting child branches.
   - Keyboard navigation (`NavAction`: `Up`, `Down`, `Left`, `Right`, `Home`, `End`, `PageUp`,
     `PageDown`, `Toggle`, `CollapseAll`, `ToggleDirection`) and viewport clamping
     (`scroll_into_view`).
   - Virtualized flat `VisibleRow` projection (`visible_rows`, `visible_slice`, `visible_window`)
     with `depth` indentation, `ChevronState`, `kind_badge`, `call_site_badge`, and `file:line`
     `subtitle`.

2. **LSP JSON-RPC 2.0 Codecs**
   - Request builders for:
     - `textDocument/prepareCallHierarchy` (`build_prepare_call_hierarchy_request`)
     - `callHierarchy/incomingCalls` (`build_incoming_calls_request`)
     - `callHierarchy/outgoingCalls` (`build_outgoing_calls_request`)
     - `textDocument/prepareTypeHierarchy` (`build_prepare_type_hierarchy_request`)
     - `typeHierarchy/supertypes` (`build_supertypes_request`)
     - `typeHierarchy/subtypes` (`build_subtypes_request`)
   - Defensive response parsers (`parse_prepare_call_hierarchy`, `parse_incoming_calls`,
     `parse_outgoing_calls`, `parse_prepare_type_hierarchy`, `parse_supertypes`,
     `parse_subtypes`, `parse_hierarchy_children`) accepting either JSON-RPC envelopes or bare
     results and handling `null`, empty, RPC error, and malformed payloads without trapping.

## Testing

From the repository root:

```powershell
blood test mods/hierarchy --engine native --db ..\..\db\pc-w15-hierarchy
```
