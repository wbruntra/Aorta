# aorta.semantictokens

Pure Blood implementation of LSP semantic tokens full/delta decoding, `O(log n)` viewport line and
range queries, and specificity-ranked theme style resolution. Owns no UI, server, process, thread,
or file.

## What works

- **Legend (`SemanticLegend`)**:
  - `SemanticLegend.standard()` constructs the 23 standard LSP token types (`namespace` through
    `decorator`) and 10 standard modifiers (`declaration` through `defaultLibrary`) in protocol
    enumeration order.
  - `SemanticLegend.new(token_types, token_modifiers)` builds a server-negotiated legend, mapping
    standard names to typed `TokenType` variants and non-standard names to `TokenType.Custom(index)`.
    Rejects empty or duplicate names, `> 65536` token types, or `> 31` modifiers (`BadLegend`).
  - `token_type(name)` and `modifier_bit(name)` look up compiled `TokenType` values and `u32` bit
    masks.
- **Single-pass relative decoder (`decode_tokens`)**:
  - Pre-sizes the output `Vec<SemanticToken>` to `raw_data.len() / 5` and decodes the 5-integer
    relative stream (`deltaLine`, `deltaStart`, `length`, `tokenType`, `tokenModifiers`) in one pass.
  - Validates multiple-of-5 length (`Truncated`), `0..=2_147_483_647` `uinteger` bounds
    (`BadValue`), positive token length (`EmptyToken`), legend type bounds (`UnknownType`), allowed
    modifier bitmask (`UnknownModifiers`), same-line non-overlap (`Overlap`), and accumulated
    line/end `uinteger` bounds (`BadPosition`).
- **O(n) delta splicing (`apply_delta_edits`)**:
  - Applies `textDocument/semanticTokens/full/delta` `SemanticTokensEdit` splices (`start`,
    `delete_count`, `data`) in a single pre-sized output pass without decoding partial splices.
  - Validates bounds (`start`, `delete_count`, `start + delete_count <= raw_data.len()`), output
    size overflow, and non-overlapping deletion ranges (`BadEdit`); stably sorts out-of-order edits
    with an `O(n)` counting sort when needed.
- **Atomic state & `O(log n)` viewport queries (`SemanticTokens`)**:
  - `SemanticTokens.full` and `SemanticTokens.delta` decode and validate before replacing the stored
    base (`raw_data`, `tokens`, `result_id`), leaving prior state untouched on any `Fault`.
    `delta` requires a base `result_id` (`NoBase` when absent).
  - `tokens_in_range(first_line, last_line)` and `tokens_on_line(line)` binary-search the decoded
    token buffer via `lower_bound` and return a borrowed `[SemanticToken]` slice with zero copies.
- **Specificity-ranked style resolution (`SemanticStyleResolver`)**:
  - `SemanticStyleResolver.new(legend, rules, fallback)` compiles `<type|*>`, `.modifier` chains
    into `TokenType` + required modifier bitmask, rejecting empty, unknown, or duplicate terms
    (`BadSelector`).
  - `resolve(token_type, modifier_mask)` scores 1 per explicit token type and 1 per required
    modifier (`*` adds 0 specificity); later rules win ties, falling back to `fallback` when no
    rule matches.

## Verification

Tested with Blood `0.0.23` (`--engine native`):

```powershell
blood check mods/semantictokens --db ..\..\db\pc-w15-semtokens
blood test mods/semantictokens --engine native --db ..\..\db\pc-w15-semtokens
```

20 native tests covering standard/custom legends, error bounds, single-pass decoding, delta edits
(ordered, unordered, coincident insertions, atomicity), `O(log n)` line/range queries,
specificity-ranked style resolution, and a 50,000-token full decode + delta edit + 500
viewport-line query benchmark (`20/20` passing).
