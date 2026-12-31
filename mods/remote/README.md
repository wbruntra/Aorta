# aorta.remote

VS Code Remote SSH, WSL, and Dev Containers configuration parser, URI codec, compact status-bar
authority badges, and safe process argv / tunnel planning.

All functions are pure data parsing, validation, and formatting (plus explicit `load_*` helpers
taking a caller-supplied path). Nothing in `aorta.remote` spawns `ssh`, `wsl.exe`, or container
CLIs, opens network connections, or writes user files.

## What works

1. **OpenSSH `~/.ssh/config` parser, resolver & argv builder**
   - `parse_ssh_config(text)` / `load_ssh_config(path)`: parses global directives and `Host`
     blocks, comments, single/double quotes, `Key value` and `Key=value`, `HostName`, `User`,
     `Port`, `IdentityFile`, `ProxyJump`, `ForwardAgent`, `LocalForward`, `RemoteForward`, and
     pass-through options. Refuses `Include` and `Match` rather than silently ignoring them.
   - `ssh_glob_match(pat, text)`: `*`, `?`, `[...]` character classes with ranges and `!`/`^`.
   - `resolve_ssh_host(cfg, alias)`: OpenSSH first-match-wins resolution over global and
     matching `Host` blocks (including `!pattern` negation), accumulating `IdentityFile`,
     `LocalForward`, and `RemoteForward`.
   - `build_ssh_args(r, remote_command)` / `build_ssh_argv(r, program, remote_command)`:
     emits independent argv elements with `-F none`, `-l`, `-p`, `-J`, `-A` / `-o ForwardAgent=no`,
     `-i`, `-L`, `-R`, `-o Key=Value`, `--`, and validated hostname (no shell injection).

2. **WSL & Dev Containers engine**
   - `decode_wsl_output(bytes)` / `parse_wsl_list(bytes)` / `parse_wsl_list_text(text)`:
     parses `wsl.exe --list --verbose` output in UTF-16LE (with `FF FE` BOM or BOM-less
     NUL-interleaved bytes) or UTF-8 (with or without BOM).
   - `windows_to_wsl_path(path)` / `wsl_to_windows_path(path, distro)`: converts Windows drive
     paths (`C:\...`, `C:/...`, `\\?\C:\...`) and WSL UNC paths (`\\wsl.localhost\<distro>\...`,
     `\\wsl$\<distro>\...`) to/from `/mnt/<drive>/...` and native Linux paths.
   - `build_wsl_args(distro, dir, command)` / `build_wsl_argv(...)`: builds safe
     `wsl.exe -d <distro> [--cd <dir>] [-- <command...>]` argv vectors.
   - `parse_devcontainer_jsonc(text)` / `load_devcontainer(path)`: JSONC parser (BOM, `//`,
     `/* */`, trailing commas) extracting `name`, `image`, `build`, `dockerComposeFile`, `service`,
     `workspaceFolder`, `workspaceMount`, `remoteUser`, `containerUser`, `forwardPorts`,
     `remoteEnv`, `containerEnv`, `features`, `customizations.vscode.extensions` + `extensions`,
     `runArgs`, `mounts`, `shutdownAction`, and lifecycle commands.

3. **Remote URI codec & status-bar authority badges**
   - `parse_remote_uri(uri)` / `format_remote_uri(uri)`: supports `aorta-remote://` and
     `vscode-remote://` with `ssh-remote+`, `wsl+`, and `dev-container+` authorities, UTF-8
     percent-encoding/decoding, query, and fragment.
   - `decode_devcontainer_authority(target)` / `encode_devcontainer_hex(text)`: decodes VS Code
     hex-encoded JSON `dev-container+` authority payloads.
   - `format_authority_badge(authority, container_name, max_len)` / `authority_badge(uri, ...)`:
     produces compact status-bar labels (`"SSH: host"`, `"WSL: distro"`, `"Container: name"`)
     with UTF-8-safe truncation.

## App integration notes

- All public structs and enums (`SshConfig`, `ResolvedSshHost`, `WslDistro`, `DevContainerConfig`,
  `RemoteUri`, `AuthorityBadge`) are plain owned data (`std.Storable`) with no linear handles.
- **On startup / workspace open**: call `parse_remote_uri` on the workspace URI to derive
  `authority_badge` for the status bar, or load `~/.ssh/config` / `.devcontainer/devcontainer.json`
  on demand.
- **On user-triggered connect**: resolve host / WSL / container config, pass `build_ssh_argv` or
  `build_wsl_argv` directly to the host/terminal launcher as an argv array (never a shell string).
- **Each frame / on exit**: no per-frame calls or cleanup required.
