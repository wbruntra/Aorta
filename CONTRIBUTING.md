# Contributing to Aorta

Thank you for contributing to Aorta.

## Licensing (Inbound = Outbound)

Original contributions to Aorta are dual-licensed under **MIT OR Apache-2.0** ([`LICENSE-MIT`](LICENSE-MIT) and [`LICENSE-APACHE`](LICENSE-APACHE)).

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in this repository shall be dual-licensed as **MIT OR Apache-2.0**, without any additional terms or conditions.

Ported code from Visual Studio Code (Code - OSS) remains under its upstream MIT License, and other third-party code/assets remain under their original licenses as recorded in [`CODE-OSS-NOTICES.md`](CODE-OSS-NOTICES.md) and [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md). Do not remove upstream source headers or license notices from ported files.

## Development & Headless Testing

- Follow the pinned toolchain setup in [`windows/toolchain/README.md`](windows/toolchain/README.md) (Blood `0.0.23`, `llvm-mingw`, Go).
- Do not edit vendored `pkg/` or `std/` sources except as part of a reviewed compiler upgrade (currently `std/` at Blood `v0.0.28` and `pkg/` at `v0.0.23`, commit `f3fc22cb`; Linux builds with the `0.0.28` compiler).
- Keep changes focused on Blood where applicable (no JS, Electron, or webview runtime).
- Always compile and run headless tests through `tools\hb.ps1`, which isolates each lane under `.blood\ws\<lane>` and limits concurrent compiles:

```powershell
# Check and test the desktop app
powershell -NoProfile -ExecutionPolicy Bypass -File tools\hb.ps1 -Lane app check app
powershell -NoProfile -ExecutionPolicy Bypass -File tools\hb.ps1 -Lane app test app --engine native

# Check and test a single module
powershell -NoProfile -ExecutionPolicy Bypass -File tools\hb.ps1 -Lane <mod> check mods\<mod>
powershell -NoProfile -ExecutionPolicy Bypass -File tools\hb.ps1 -Lane <mod> test mods\<mod> --engine native

# Incremental isolated runner for modules
powershell -NoProfile -ExecutionPolicy Bypass -File tools\Test-Modules.ps1 <mod>
```

- Desktop UI smoke scripts under `windows/uitest/` open real editor windows and require explicit opt-in (`AORTA_UI_SMOKE_OPT_IN=1`). Use `-List` to inspect cases without launching windows. See [`windows/uitest/README.md`](windows/uitest/README.md) and [`windows/SMOKE-TESTS.md`](windows/SMOKE-TESTS.md).
- For module-level conventions and layout expectations, see [`mods/README.md`](mods/README.md).

## Keeping the Port Ledger & Notices Accurate

- When you port code or tests from upstream Visual Studio Code, RSCode, or another third-party project:
  1. Keep an attribution header at the top of each ported/translated file naming its upstream source.
  2. Update [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) (and [`CODE-OSS-NOTICES.md`](CODE-OSS-NOTICES.md) if applicable) with accurate credit and license details.
  3. Update [`docs/port-ledger.json`](docs/port-ledger.json) and validate totals with:

     ```powershell
     node docs/port-ledger.mjs --check --check-md
     node docs/check-links.mjs
     ```

- Only mark rows as `ported` when the corresponding upstream tests have been ported to Blood and pass in this repository. Never fabricate metrics, test results, or attributions.

## Docs, site and release copy

- Keep [`README.md`](README.md), [`SECURITY.md`](SECURITY.md), [`docs/USER-GUIDE.md`](docs/USER-GUIDE.md), [`docs/RELEASING.md`](docs/RELEASING.md) and [`site/index.html`](site/index.html) consistent with `bench/RESULTS*.md` and the port ledger.
- Do not invent download links, checksums, signing claims, or unreleased platform assets. Keep pending-release wording accurate until the matching GitHub release and package manifests are live.
- Before opening a PR that touches docs or the site, run:

  ```powershell
  node docs/check-links.mjs
  node docs/port-ledger.mjs --check --check-md
  ```
