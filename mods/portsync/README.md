# aorta.portsync

`aorta.portsync` detects development servers from terminal output and merges settings snapshots locally.

## Local ports

Pass terminal text to `PortRegistry.ingest_output(terminal_id, output)`. The scanner strips ANSI escape sequences and detects local addresses (`localhost`, `127.0.0.1`, `0.0.0.0`, `[::]`, and `[::1]`) and messages such as `listening on port 3000`. It accepts ports from 1 to 65535 and deduplicates by port.

`PortRegistry.panel_rows()` returns rows ordered by pin state and port number. Each row includes an HTTP or HTTPS URL suitable for the panel’s **Open in Browser** action. Wildcard bind addresses use `localhost` in the URL. The registry holds owned `std.Storable` state with labels, pins, manual entries, and terminal cleanup.

## Settings sync

`merge_settings_three_way(base_json, local_json, remote_json)` accepts three JSON objects. It merges disjoint edits, recognizes matching changes, and reports conflicts with the base, local, and remote values. Object member order is ignored. Arrays are compared as whole values, and numeric literals retain their exact decimal text. A missing member represents a deletion. Each conflict initially keeps the local value and can be resolved with `.KeepLocal` or `.KeepRemote`. Use `resolve_at` with the conflict index when a nested path and a literal dotted key share the same display name.

Use `default_ignored_keys()` or supply custom glob patterns to `redact_settings_with_report`. Patterns match dotted paths and leaf names case-insensitively. The default patterns cover common credentials and machine-specific settings such as `git.path` and terminal profiles. Redaction visits object keys inside arrays as well as nested objects.

`SyncBundle.export_sanitized` redacts the settings payload with the supplied patterns and validates the embedded JSON. Schema version 1 carries settings, keybindings, snippets, profiles, and a timestamp. Use `to_json` or `to_pretty_json` to encode the bundle and `from_json` to read it.

## Native tests

Run from the isolated checkout.

```powershell
blood test mods/portsync --engine native --db ..\..\db\pc-w15-portsync
```
