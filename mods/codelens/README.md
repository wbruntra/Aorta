# aorta.codelens

A headless Blood module for virtual CodeLens rows above source lines. It has no UI,
file, or network dependencies. Keep one `CodeLensStore.new()` per document. The store
and rows satisfy `std.Storable`.

## Refresh and edit tracking

1. Send `code_lens_request(id, uri)` and remember the requested document revision.
   Both request builders return JSON-RPC 2.0 bodies. The transport owns framing,
   request ID matching, cancellation, and dispatch.
2. Pass the reply to `parse_code_lens_response(text)`. A bare result also works.
   On `.Some(items)`, call `store.accept(rev, items)`. Older revisions are refused.
   Null and empty lists clear the store. Invalid entries are skipped. On malformed
   JSON, a wrong result type, or a server error, the parser returns `.None` so the
   previous state can stay visible.
3. Call `store.apply_line_edit(start_line, removed_lines, inserted_lines)` once per
   revision, including `(line, 0, 0)` for typing within a line. This advances the
   stored revision by one. Coordinates are zero-based. Insertion shifts anchors at
   and after the splice. Replacement keeps offsets within the replacement where
   possible. Deletion pins removed anchors to the splice until the next refresh.
   Columns stay in the server's negotiated units.

## Layout and interaction

`store.layout(first_line, last_line, cell, height)` takes inclusive source lines
and positive pixel dimensions. Draw each returned row directly above its line.
Use `store.height_at(line, height)` to query a single reservation. Multiple lenses
share one row, including while their labels are pending. Rows sort by line, start
column, end column, then response index. The index stays stable across edits.

A binary search finds the first visible lens in O(log n). Layout then visits only
visible lenses and their title bytes. Each label uses the monospaced Unicode
display width. `row.hit(x)` takes pixels relative to the left edge of the bar.
Only command spans are interactive. Right edges and the ` | ` separator are excluded.
Use `store.item(index)` to retrieve the command and its JSON arguments.

## Lazy resolution

For each index from `store.pending_resolve_in_viewport(first_line, last_line)`,
save the current revision and the item returned by `store.item(index)`. Send
`resolve_request(id, item)` once per outstanding request. The query returns a
snapshot of unresolved indices, so the caller tracks requests in flight. On a
successful `parse_resolve_response(text)`, call
`store.accept_resolve(rev, index, sent_item, result)`. This checks the revision,
original item and range before attaching the command. Opaque JSON data survives
resolution. An absent data field uses an empty string and explicit null uses
`"null"`.

## Native tests

Run from the isolated checkout with Blood 0.0.23.

```powershell
blood test mods/codelens --engine native --db ..\..\db\pc-w15-codelens
```
