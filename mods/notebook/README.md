# aorta.notebook

Native nbformat v4 notebook and cell model. `Notebook.parse(text)` reads an
`.ipynb` document and `notebook.serialize()` emits compact JSON. Round trips
preserve source encoding and array segments, raw output text, MIME values,
metadata, attachments, IDs, and extension fields. JSON whitespace, object
member order, and escape spelling can change. Missing document and cell fields
receive defaults. Invalid JSON and incompatible field shapes return errors.
A missing format version defaults to 4.0 when parsing. A new notebook uses 4.5.

Use `Cell.new(kind, source)` with `insert_cell(index, cell)` and read cells
with `cell_at(index)`. Mutating methods return true when they make an edit.
A split rejects offsets inside a UTF-8 scalar, keeps metadata and execution
state on the first cell, and gives the new cell its own ID in 4.5 and later.
Joining concatenates the source verbatim and keeps the leading cell's
metadata, type, and output. Clearing outputs also resets execution counts.
`clear_all_outputs()` is one undo step. History keeps up to 128 edits.
Call `mark_saved()` after writing the notebook successfully to establish the
revision that `dirty()` compares against.

`Output.from_json(value)` interprets a notebook output object, and
`Output.json()` gives back its raw payload. `plain_stream()` and
`plain_traceback()` strip ANSI escapes for display. `preferred_mime()`
selects PNG, HTML, Markdown, or plain text in that order.
