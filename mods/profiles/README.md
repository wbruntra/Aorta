# `aorta.profiles` — VS Code Settings Profiles & Portable `.code-profile` Engine

Pure owned Blood module (`std.Storable`, `caps: []`) implementing VS Code-style settings
profiles, normalized Windows/POSIX workspace bindings, starter templates, and portable
`.code-profile` JSON import/export.

## Files

- `package.blood` — package `aorta.profiles` (`caps: []`).
- `profiles.blood` — `Profile`, `ProfileStore`, path normalization, `.code-profile` codec, and
  starter templates (`namespace aorta.profiles`).
- `profiles_tests.blood` — 16 native tests covering CRUD, immutability, duplicate guards,
  Windows/POSIX workspace binding and rebind-on-delete, `.code-profile` JSON import/export,
  starter templates, and store persistence.

## Features

- **`Profile` & `ProfileStore` (`std.Storable`)**:
  - `ProfileStore.new()` starts with the immutable `"default"` (`Default`) profile active.
  - `create_profile`, `create_profile_with`, `duplicate_profile`, `rename_profile`,
    `update_profile`, `delete_profile`, `switch_profile`, `get`, `find_by_name`.
  - Refuses `delete_profile("default")`, `rename_profile("default", ...)`, and
    `update_profile("default", ...)` with `ProfileErrorKind.CannotModifyDefault`.
  - Case-insensitive, whitespace-trimmed duplicate name guard across create, rename, update,
    duplicate, and import (same-profile case-only renames succeed).
- **Workspace Binding (Windows & POSIX)**:
  - `normalize_workspace_path`, `is_windows_path`, `workspace_path_key`, `same_workspace_path`.
  - Converts `\` to `/`, collapses `.` / `..` and extra slashes, preserves UNC prefixes
    (`//server/share`), unwraps `file://` URIs, folds Windows drive/UNC paths
    case-insensitively, and preserves POSIX case sensitivity.
  - `bind_workspace`, `unbind_workspace`, `bound_profile_id`, `profile_for_workspace`,
    `workspaces_for_profile`.
  - Deleting a bound profile cleanly rebinds its workspaces and active selection to `"default"`.
- **Portable `.code-profile` JSON & Persistence**:
  - `export_code_profile(p)` / `ProfileStore.export_code_profile(id)` emit pretty-printed VS Code
    `.code-profile` JSON.
  - `parse_code_profile(text)` / `ProfileStore.import_code_profile(text, conflict)` accept UTF-8
    BOM, VS Code wrapped resource strings (`{"settings":"..."}`, `{"keybindings":"..."}`,
    `{"snippets":{...}}`, `[{"identifier":{"id":"..."}}]`) and direct JSON objects/arrays, reject
    snippet path traversal (`..`, leading slashes), and support `ImportConflict.{Reject, Rename, Replace}`.
  - `ProfileStore.to_json()` / `ProfileStore.from_json(text)` round-trip the store and enforce
    invariants on load.
- **Starter Templates (`TemplateKind`)**:
  - `.Default` (`"Default"`)
  - `.Minimal` (`"Minimal"`)
  - `.RustSystems` (`"Rust / Systems"`)
  - `.WebTypeScript` (`"Web / TypeScript"`)
  - `builtin_templates()`, `template_profile(kind)`, `template_code_profile(kind)`,
    `find_template_by_name(name)`, `ProfileStore.create_from_template(kind, custom_name)`.

## Integration calls (`app/` not modified)

Add `Dep { name: "aorta.profiles" }` to `app/package.blood`, and store `profiles: aorta.profiles.ProfileStore = aorta.profiles.ProfileStore.new()` directly in `ui.app.Runner`'s `S` state (`std.Storable`):

- **On startup / restore**: `s.profiles = aorta.profiles.ProfileStore.from_json(saved_text)` (or `ProfileStore.new()`).
- **On workspace open**: `let active = s.profiles.profile_for_workspace(workspace_path)` to resolve settings/keybindings/extensions.
- **On profile actions**: `create_profile`, `create_from_template`, `rename_profile`, `update_profile`, `delete_profile`, `switch_profile`, `bind_workspace`, `export_code_profile`, `import_code_profile`.
- **On save / exit**: serialize `s.profiles.to_json()`.

## Tests

```powershell
$env:BLOOD_CC = "...\link.exe"
blood test mods/profiles --engine native --db ..\..\db\pc-w15-profiles
```
