# aorta.codeindex

Fast incremental trigram posting index and multi-language workspace symbol index for instant `#` symbol search and workspace text search candidate filtering. Pure Blood, plain owned state (`std.Storable`), zero external dependencies.

## Features

- **Incremental Trigram Posting Index (`CodeIndex`)**:
  - Case-folded ASCII trigram packing `(b0 << 16) | (b1 << 8) | b2` into `u32` keys.
  - Sorted, deduplicated `u32` doc-ID posting lists per trigram.
  - Configurable memory/file caps (`IndexConfig.max_file_bytes`, `IndexConfig.max_trigrams_per_file`) and NUL-byte binary skipping so binary and minified files never bloat RAM.
  - Incremental `index_file(path, text)` (sorted two-pointer trigram diff on updates) and `remove_file(path)` (removes only the file's trigrams and symbols).
  - `query_candidates(needle)` performs smallest-posting-list-first sorted intersection (galloping binary search on skewed lists, two-pointer merge otherwise) for sub-millisecond candidate filtering with zero false negatives on non-capped files.
- **Single-Pass Multi-Language Symbol Extractor & Scorer**:
  - Extracts top-level functions, structs, classes, interfaces, enums, traits, constants, types, and modules across **Blood**, **Rust**, **TypeScript**, **JavaScript**, **Python**, **Go**, **C**, and **C++** in one linear byte pass (zero regexes, zero per-line string clones).
  - `search_symbols(query, limit)` ranks matches with camelCase / snake_case boundary scoring and bounded top-K selection (`std.Vec.insert_top_k`) without cloning strings for non-winning candidates.

## Verification

From `.lanes/pc-w15-codeindex`:

```powershell
blood test mods/codeindex --engine native --db ..\..\db\pc-w15-codeindex
```
