# aorta.smartnav

Smart navigation primitives in native Blood. Local spans use half-open UTF-8 byte offsets.
LSP positions use zero-based lines and the negotiated UTF-8, UTF-16, or UTF-32 column encoding.

## Linked tag editing

`linked_tag_ranges(text, cursor_byte, mode)` returns the opening and closing name spans for a
tag under the caret. It tracks nested tags with the same name and includes single-tag results
for self-closing tags and HTML void elements. HTML names match case-insensitively and the
scanner skips raw text inside elements such as `script` and `textarea`. JSX mode supports
fragments and skips expressions in attributes. XML mode matches names case-sensitively.

`LinkedTagSession` applies successive replacements through `linked_tag_sync_edit`. The
`encode_linked_editing_params` and `decode_linked_editing_params` functions handle LSP request
parameters. Use `encode_linked_editing_ranges`, `decode_linked_editing_ranges`, and
`linked_editing_ranges_to_bytes` for the response payload.

## Smart selection

Start a `SelectionChain` at a caret with `new` or at an existing selection with `from_span`.
`expand` grows through enclosing words, expressions, delimiters, statements, lines, blocks,
and the document. `shrink` restores the previous span. Call `reset` when the caret moves or
the document changes. `selection_hierarchy` returns up to 128 expansion steps.

`decode_selection_ranges` reads an LSP `textDocument/selectionRange` result in request order
and validates that each parent encloses its child. Use `selection_chain_to_bytes` for a single
chain or `lsp_selection_bytes_at` to read the chain at a request index.

## Document and terminal links

`detect_links(text)` returns links in source order. It recognizes HTTP and HTTPS URLs,
`file://` URIs, and path locations such as `./src/lib.rs:10:2` and
`C:\src\main.cpp(12,4)`. URL spans exclude trailing prose punctuation and keep balanced
parentheses. File URIs can include a location such as `#L42C7`. Path locations use one-based
line and column numbers. `link_at(text, cursor_byte)` resolves a caret hit using those spans.

## Native tests

Run in an isolated checkout with Blood 0.0.23.

```powershell
blood test mods/smartnav --engine native --db ..\..\db\pc-w15-smartnav
```
