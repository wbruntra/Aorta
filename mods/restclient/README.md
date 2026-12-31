# aorta.restclient

Pure text handling for VS Code `.http` and `.rest` files: multi-request parsing with exact source
line spans, `{{var}}` substitution with cycle detection and deterministic dynamic variables,
bidirectional cURL conversion (without invoking a shell or `curl`), safe JSON pretty-printing, and
response summary formatting. No network, filesystem, clock, or RNG calls are made.

## Files

- `package.blood` — package `aorta.restclient`, no capabilities.
- `restclient.blood` — public API, namespace `aorta.restclient`.
- `restclient_tests.blood` — 26 native tests covering parsing, resolution, cURL codec, JSON
  formatting, and response summaries.
- `README.md` — this document.

## What works

- **Multi-request `.http`/`.rest` parser (`parse_http`)**:
  - Handles UTF-8 BOM, LF, CRLF, and bare CR line endings.
  - Splits sections on `###` delimiters with optional request names.
  - Skips `#` and `//` comments outside request bodies.
  - Parses `@name = value` declarations (last declaration wins, empty values supported).
  - Parses HTTP method, URL target (allowing spaces inside `{{ ... }}`), and optional `HTTP/x[.y]`
    version token.
  - Joins multi-line `?` and `&` query continuations before any `#fragment` without duplicate
    separators, skipping interleaved comments.
  - Preserves duplicate headers, embedded colons in values, and empty header values; rejects invalid
    header names and control characters.
  - Treats everything after the blank line ending headers through the next `###` or EOF as literal
    body text (preserving comments, `@var` lines, whitespace, and missing trailing newlines).
  - Records zero-based half-open `SourceSpan { start_line, end_line }` where `start_line` is the
    request method line.
- **Variable resolution (`resolve_text`, `resolve_request`)**:
  - File variables shadow environment variables; unresolved and malformed placeholders remain
    literal.
  - Detects direct and cross-scope cycles (`a -> b -> a`, `self -> self`) without blocking
    unrelated substitutions.
  - Bounds expansion work (`64` nesting depth, `65536` substitutions, `8388608` expanded bytes) to
    prevent exponential blowup on acyclic dependency graphs.
  - Supports dynamic variables from explicit `DynamicVariables { unix_ns, guid_seed }`:
    - `{{$timestamp}}` — UTC Unix seconds (floor-rounded for negative timestamps).
    - `{{$isoTimestamp}}` — UTC RFC 3339 timestamp via `std.time.format_rfc3339`.
    - `{{$guid}}` — deterministic RFC 4122 version 4 UUID advancing state across URL, headers, and
      body.
- **cURL codec (`to_curl`, `parse_curl`)**:
  - `to_curl` exports a POSIX-shell-quoted `curl -q --globoff ...` command (using `Name;` for empty
    header values, `--data-raw` for bodies, `--http1.0`/`1.1`/`2`/`3` flags, and `--url`). Returns
    `""` for unrepresentable requests (invalid method/header/URL/version, control characters, or NUL
    in body).
  - `parse_curl` lexes literal shell words (single/double quotes, backslash escapes, LF/CRLF line
    continuations) for `curl`/`curl.exe`, rejects shell operators and unquoted/double-quoted
    expansions (`$`, backticks), handles attached short flags and `--flag=value`, infers `POST`
    when data is present without `-X`, distinguishes missing body from empty `--data-raw ''`, and
    rejects external `@file` inputs and unsupported options via `CurlError`.
- **JSON formatter (`format_json_pretty`)**:
  - Validates a single JSON value using `std.json.skip_value` and rejects trailing tokens,
    invalid escapes, mismatched brackets, and excessive nesting.
  - Pretty-prints valid JSON while preserving exact UTF-8, string escapes, and number spellings;
    returns invalid input verbatim. Indentation width is capped at 32 spaces.
- **Response summary (`ResponseSummary.new`)**:
  - Maps status codes to `"2xx"`, `"3xx"`, `"4xx"`, `"5xx"`, or `"other"`.
  - Formats elapsed milliseconds (`ms` below 1000, `s` with two decimals at/above 1000) and byte
    sizes (`B`, `KB`, `MB` using 1024-byte units).

## API (`namespace aorta.restclient`)

Types:

- `pub struct Header { pub name: str, pub value: str }`
- `pub struct SourceSpan { pub start_line: u64, pub end_line: u64 }`
- `pub struct Request { pub name: str, pub method: str, pub url: str, pub http_version: str, pub headers: Vec<Header>, pub body: Option<str>, pub span: SourceSpan }`
- `pub struct RequestFile { pub variables: Map<str, str>, pub requests: Vec<Request> }`
- `pub struct DynamicVariables { pub unix_ns: i64, pub guid_seed: u64 }`
- `@derive(Copy, Eq, Show) pub enum CurlError { InvalidCommand, InvalidArgument, UnsupportedOption, MissingUrl, MultipleUrls }`
- `pub struct ResponseSummary { pub status: u16, pub badge_class: str, pub duration: str, pub size: str }`

| Call | Returns | Meaning |
|---|---|---|
| `parse_http(source)` | `RequestFile` | Parse `.http`/`.rest` source into variables and requests with line spans. |
| `resolve_text(text, file, env, inputs)` | `str` | Substitute `{{var}}` and dynamic placeholders in one string. |
| `resolve_request(req, file, env, inputs)` | `Request` | Resolve URL, header values, and body while preserving `name`, `method`, `http_version`, header names, and `span`. |
| `to_curl(req)` | `str` | Format a single POSIX-shell `curl` command, or `""` if unrepresentable. |
| `parse_curl(cmd)` | `Result<Request, CurlError>` | Parse one literal `curl` command without invoking a shell. |
| `format_json_pretty(body, indent)` | `str` | Pretty-print one valid JSON value, or return `body` verbatim. |
| `ResponseSummary.new(status, elapsed_ms, bytes)` | `ResponseSummary` | Build badge class and formatted duration/size strings. |

## Known gaps

- Pure text module only: no HTTP client/transport, no UI integration, no response header/cookie jar
  parsing, and no chained request references (`{{req.response.body...}}`).
- Clock and GUID values are injected through `DynamicVariables`; the caller supplies wall-clock
  nanoseconds and a per-request seed.
- `parse_curl` rejects external file inputs (`-d @file`), unquoted/double-quoted shell expansions,
  pipes/redirects, and options outside the supported subset.
- `format_json_pretty` formats only single-value JSON payloads; NDJSON/JSONL is returned verbatim.

## Test command and output

With `BLOOD_CC` pointing at `link.exe` and `blood` 0.0.23:

```powershell
blood test mods/restclient --engine native --db ..\..\db\pc-w15-restclient
```

Output:

```text
ok listed=0 picked=26 executed=26 passed=26 failed=0 skipped=0 refused=0
```

`blood check mods/restclient --db ..\..\db\pc-w15-restclient` prints:

```text
ok: check
```
