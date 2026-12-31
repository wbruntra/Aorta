[![BloodPkg](https://bloodpkg.org/badge/aarushvan/aorta.svg)](https://bloodpkg.org/pkg/aarushvan/aorta/)

<p align="center">
  <img src="brand/aorta-banner.png" alt="Aorta — Native VS Code-class editor written in Blood" width="100%">
</p>

<p align="center">
  <a href="#install"><b>Download &amp; set up</b></a> &middot;
  <a href="docs/USER-GUIDE.md">User guide</a> &middot;
  <a href="#benchmarks">Benchmarks</a> &middot;
  <a href="ARCHITECTURE.md">Architecture</a> &middot;
  <a href="SECURITY.md">Security</a> &middot;
  <a href="#contributing">Contribute</a>
</p>

<p align="center"><sub>For download verification and signing details, see the <a href="SECURITY.md">security policy</a>.</sub></p>

![Aorta editing Blood source on Windows with Explorer, breadcrumbs and minimap](docs/screenshots/aorta-editor-hero.png)

| Metric (Apple M5, 5-run median, 513 MB `vscode` repo) | **Aorta `0.1.7`** | Aorta `0.1.0` | RS Code `1.151` | VSCodium `1.143` | VS Code `1.151` |
| --- | ---: | ---: | ---: | ---: | ---: |
| **App bundle size (arm64)** | **15 MiB** (13.4 MiB bin) | 14 MiB | 388 MiB | 583 MiB | 940 MiB |
| **Window visible** | **200 ms** | 180 ms | 390 ms | 330 ms | 260 ms |
| **Ready (CPU quiet) / CPU used** | **1.85 s / 0.41 s** | 1.87 s / 0.44 s | 2.00 s / 1.38 s | 6.81 s / 4.18 s | 11.29 s / 5.79 s |
| **Peak / idle RAM (`phys_footprint`)** | **133 / 57 MiB** | 165 / 82 MiB | 269 / 184 MiB | 852 / 411 MiB | 1,253 / 700 MiB |

<sub>Measured on Apple M5 with RSCode's own `port/tools/perf/bench` (`RUNS=5`, `IDLE_FROM=60`, `IDLE_SECONDS=30`, opening the 513 MB `microsoft/vscode` 1.151.0 checkout). On Windows x64 (`v0.1.7`), Aorta ships as a **14.88 MiB** native exe (**6.07 MiB** portable ZIP; **328 ms** cold launch, **113 / 153 MiB** idle RAM vs VS Code's 4,704 ms / 1,578 MiB). Full methodology & raw samples in [Benchmarks](#benchmarks) ([macOS](bench/RESULTS-MAC.md) · [Windows](bench/RESULTS.md)).</sub>

---

## Install

[See the native Mac diff view](docs/screenshots/aorta-diff-mac.png) · [Try the browser sample](https://aarush.tech/Aorta/#playground)

**Windows 10+ · x64** — **[Installer (6.46 MiB, recommended)](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/Aorta-Setup-0.1.7-x64.exe)** · [Portable ZIP (6.07 MiB)](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/Aorta-0.1.7-windows-x64.zip) · [Release notes & checksums](https://github.com/aarushvan/Aorta/releases/tag/v0.1.7)

If you trust the verified download and SmartScreen warns, click **More info → Run anyway**. The Windows preview is **unsigned**, so SmartScreen may warn; compare its SHA-256 with [`SHA256SUMS.txt`](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/SHA256SUMS.txt) ([verification details](SECURITY.md)). The installer is per-user and needs no administrator prompt. For the portable ZIP, unzip and run `Aorta\Aorta.cmd` (it keeps data in `data\` beside the app). Windows 10+ x64 only; Windows on ARM64 is not supported.

PowerShell one-liner (downloads the installer, verifies its SHA-256, then runs it):

```powershell
irm https://aarush.tech/Aorta/install.ps1 | iex
```

To install with Scoop and keep settings across updates, run the following commands. Use `scoop update aorta` for new versions.

```powershell
scoop bucket add aorta https://github.com/aarushvan/scoop-bucket
scoop install aorta/aorta
```

The [PowerShell installer](install.ps1) supports `-Uninstall` and `-Force`. For portable installs, include `-Portable` when updating or removing Aorta.

**macOS 15+ · Apple silicon** — **[DMG download (7.3 MiB, unsigned preview)](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/Aorta-0.1.7-macos-arm64-unsigned.dmg)**

1. Open the DMG, drag **Aorta.app** to **Applications**, then eject the disk image.
2. Try opening Aorta. On macOS 15 Sequoia and later, Control-click → **Open** no longer reliably bypasses Gatekeeper: go to **System Settings → Privacy & Security** and click **Open Anyway**, or run `xattr -dr com.apple.quarantine /Applications/Aorta.app`.
3. Open Aorta from Applications, then choose **File → Open Folder**. To open the current folder from Terminal, run `/Applications/Aorta.app/Contents/MacOS/aorta .`.

> **Unsigned preview:** the 0.1.7 Mac DMG is **ad-hoc signed, not notarized**, and labeled `-unsigned`. Gatekeeper will warn on first launch; Developer ID signing and notarization are still pending. Verify it with `shasum -a 256 Aorta-0.1.7-macos-arm64-unsigned.dmg` against [`SHA256SUMS.txt`](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/SHA256SUMS.txt) ([verification details](SECURITY.md)).

To install with Homebrew, review the [cask](https://github.com/aarushvan/homebrew-tap/blob/main/Casks/aorta.rb) first. If Homebrew asks for explicit trust, run `brew trust --cask aarushvan/tap/aorta` after tapping.

```bash
brew tap aarushvan/tap
brew install --cask aarushvan/tap/aorta
```

Alternatively, the [Mac installation script](install.sh) verifies the checksum and preserves Gatekeeper protections. Run it again to update. Use `bash install.sh --uninstall` from the source tree to remove the app while keeping settings.

Apple silicon only (no Intel or Universal build), macOS 15+ only. To update, quit Aorta, move the previous app to Trash and repeat with a fresh DMG; settings and projects stay in place.

<details>
<summary><b>Fallback: build from source</b></summary>

[Download the source ZIP](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/Aorta-0.1.7-source.zip), extract it, install Xcode Command Line Tools 16.3 or newer (`xcode-select --install`), then run `bash mac/setup.sh` in the extracted folder. [Setup](mac/setup.sh) finds Blood 0.0.23 or downloads and verifies a temporary compiler (130 MB), builds Aorta locally, checks the ad-hoc signature and installs **Aorta.app** in Applications or your user Applications folder.

</details>

**Linux · x86_64 (preview)** — **[AppImage](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/Aorta-0.1.7-x86_64.AppImage)** · [Debian/Ubuntu `.deb`](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/aorta_0.1.7_amd64.deb) · [Portable `.tar.gz`](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/Aorta-0.1.7-linux-x86_64.tar.gz)

Built and smoke-tested on Ubuntu 24.04 (Wayland/X11 + Vulkan). Verify against [`SHA256SUMS.txt`](https://github.com/aarushvan/Aorta/releases/download/v0.1.7/SHA256SUMS.txt). Preview caveats: window minimize/toggle-maximize currently use stubs and Trash uses `$HOME/.Trash` — see [`docs/LINUX-READINESS.md`](docs/LINUX-READINESS.md). [Browse all releases](https://github.com/aarushvan/Aorta/releases) · [Release verification](SECURITY.md) · [Windows packaging](windows/README.md) · [Mac packaging](mac/PACKAGING.md)


---

## Progress

<p align="center">
  <img src="brand/progress-card.svg" alt="Aorta progress: 406/406 VS Code 1.151.0 port ledger rows, 107/107 desktop modules wired" width="100%">
</p>

Tracked against **Visual Studio Code 1.151.0** (`527` total rows: `306 ported`, `100 alike`, `0 partial`, `0 missing`, `121 left_out`). Recount anytime with:

```powershell
node docs/port-ledger.mjs --check --check-md   # validates docs/port-ledger.json and docs/PORT-LEDGER.md
```

The ledger measures **mapped code coverage**, not feature-for-feature identity with Electron VS Code. All **107 / 107** modules under [`mods/`](mods/) are wired into `app/package.blood` (**106 direct** + **1 transitive** `shellintegration`).

---

## Why Aorta

- **Tiny native binary.** No JavaScript engine, Electron, or webview — pure Blood compiled ahead of time to a single stripped executable.
- **VS Code workflows.** Default keybinding table, chords and `when` clauses, Command Palette, Quick Open, splits, tabs, breadcrumbs, minimap, Explorer, Find in Files with replace preview, integrated terminal, Git source control & diff views, Run and Debug UI, Settings UI, and themes.
- **Deep editing model.** Multi-cursor & box selection, smart select, linked tag rename, surround, sort/join/case/subword ops, comment toggling, indent detection, `.editorconfig`, Unicode highlighting, autosave, and encoding detection.
- **Language smarts without a server.** ~40 bundled TextMate grammars (Oniguruma), built-in lexers (Blood included), outline, completion, snippets, Emmet, signature help, hover, inlay hints, formatters, and an optional LSP client (`aorta.lsp`).
- **Bring your VS Code setup.** One-click **Import from VS Code** on the Welcome screen imports supported `settings.json`, `keybindings.json`, and themes, and classifies local data-only extensions.
- **Careful with your files.** Workspace Trust, safe saves (`ReplaceFileW` / `fcopyfile`), post-save integrity checks, crash recovery, local history, and zero telemetry.

<p align="center">
  <img src="docs/screenshots/aorta-welcome.png" alt="Aorta welcome screen with Start actions and Import from VS Code button" width="90%" />
</p>

<details>
<summary><b>All 107 wired modules (106 direct + 1 transitive)</b></summary>

`app/package.blood` depends directly on the `aorta` core package ([`core/`](core/), 43 files), **106 direct** `aorta.*` feature modules, 9 vendored platform packages, and **1 transitive** module (`shellintegration`):

| Area | Modules wired into `aorta.app` |
| --- | --- |
| **Editing & text model** | `editorcore`, `rope`, `graphemes`, `cursors`, `selection`, `boxselect`, `wordpart`, `casechange`, `linejoin`, `sortlines`, `commenttoggle`, `indentdetect`, `linkededit`, `surround`, `paste`, `wrap`, `autosave`, `encoding`, `formatters`, `interruptsave`, `fileintegrity` |
| **Window chrome & UI** | `chrome`, `icons`, `menus`, `notices`, `banner`, `welcome`, `trust`, `scale`, `splits`, `tabgroups`, `tablabels`, `minimap`, `sticky`, `colorpicker`, `mediapreview`, `preview` |
| **Syntax, themes & languages** | `textmate`, `grammars`, `highlight`, `semantic`, `hover`, `inlay`, `langconfig`, `themes`, `unicodehl`, `outline`, `complete`, `suggest`, `signature`, `snippet`, `emmet`, `lsp` *(client only)*, `quickfix`, `peek`, `workspaceedit`, `locations`, `problems` |
| **Workspace, search & settings** | `explorer`, `files`, `fileindex`, `ignore`, `nesting`, `pathlinks`, `search`, `regexfind`, `findbox`, `findhistory`, `palette`, `bookmarks`, `todos`, `roots`, `workspaces`, `sync`, `history`, `live`, `editorconfig`, `preferences`, `settingsui`, `vscode`, `store`, `cli` |
| **Source control & diff** | `git`, `blame`, `compare`, `merge`, `diffview` |
| **Terminal, tasks, tests, SSH & debugging** | `term`, `termfind`, `terminal`, `shellintegration` *(transitive)*, `buildlog`, `jobs`, `tasks`, `testtree`, `ssh`, `dap`, `debugwire`, `debugview`, `breakpoints`, `launchconfig` |
| **Commands, keys & local extensions** | `registry`, `bindings`, `whenexpr`, `keyui`, `extensions`, `extview` *(data-only; no JS extension host)* |

</details>

---

## Known limitations

- **No JS extension host & no bundled LSP/DAP servers.** Local extension support is data-only (themes, grammars, snippets, languages, icon themes). See [`docs/LSP-DAP-GUIDE.md`](docs/LSP-DAP-GUIDE.md) to connect external stdio servers or `lldb-dap`.
- **macOS support is newer than Windows.** Bundle metadata, `mac/build-dmg.sh`, and `mac/PACKAGING.md` exist for Apple silicon (`arm64`, macOS 15+); manual verification is tracked in [`AORTA-CHECKS.md`](AORTA-CHECKS.md). No Intel or Universal build.
- **Windows release verification.** Manual checklist items live in [`AORTA-CHECKS.md`](AORTA-CHECKS.md).
- **Linux preview.** Windows (`pkg/ui/win/`) and macOS (`pkg/ui/mac/`) backends ship today; the Linux `x86_64` Wayland/X11 + wgpu workflow (`.github/workflows/linux.yml`), AppImage, DEB, and Nix packaging recipes are ready for the first Ubuntu 24.04 CI run. See [`docs/LINUX-READINESS.md`](docs/LINUX-READINESS.md) and [`docs/LINUX-PACKAGING.md`](docs/LINUX-PACKAGING.md).
- **Experimental toolchain.** Aorta is pinned to the pre-release Blood `0.0.23` toolchain.
- **Atomic save race window.** See [`SECURITY.md`](SECURITY.md) and [`core/disk.blood`](core/disk.blood).
- **Intentionally left out.** Notebooks, agents/chat window, telemetry, surveys, auto-update, and Electron/DOM-only pieces are `left_out` in [`docs/port-ledger.json`](docs/port-ledger.json).

---

## Benchmarks

![Aorta v0.1.7 Apple M5 benchmarks vs Aorta v0.1.0, RSCode, VSCodium and VS Code](bench/aorta-v0.1.7-mac-chart.png)

On Apple M5 (`v0.1.7`, 5-run median opening the 513 MB `microsoft/vscode` 1.151.0 checkout with RSCode's `port/tools/perf/bench`), Aorta opens a visible window in **200 ms**, reaches CPU quiet in **1.85 s** using **0.41 s CPU**, peaks at **133 MiB** `phys_footprint`, and settles to **57 MiB** idle RAM at 90 s (**-30%** vs Aorta `0.1.0`'s 82 MiB, **3.2x** less than RSCode's 184 MiB, **7.2x** less than VSCodium's 411 MiB, and **12.3x** less than VS Code's 700 MiB) inside a **15 MiB** `.app` bundle (`13.42 MiB` arm64 binary). On Windows x64, Aorta `v0.1.7` builds to a **14.88 MiB** native exe (**6.07 MiB** portable ZIP), and the Windows x64 benchmark reached CPU quiet in **328 ms** on empty cold launch with **113 / 153 MiB** idle RAM (vs VS Code's 4,704 ms / 1,578 MiB).

- **[`bench/RESULTS-MAC.md`](bench/RESULTS-MAC.md)** — Apple M5 (`port/tools/perf/bench`): Aorta `0.1.7` vs **Aorta `0.1.0`** vs **RS Code** vs **VSCodium** vs **VS Code** ([raw TSV](bench/mac-rscode-bench.tsv))
- **[`bench/RESULTS.md`](bench/RESULTS.md)** — Windows x64 (`bench/bench.ps1`): Aorta vs **VS Code** vs **RS Code**

---

## Build & test from source

<details>
<summary><b>Windows x64 build (dev &amp; release)</b></summary>

Prerequisites ([`windows/toolchain/README.md`](windows/toolchain/README.md)): **Blood `0.0.23`**, **llvm-mingw `20261215-ucrt-x86_64`**, and **Go `1.27.5`**.

```powershell
git clone https://github.com/aarushvan/Aorta.git
cd Aorta

$env:AORTA_BLOOD_HOME = 'C:\tools\blood-0.0.23'
$env:AORTA_LLVM_HOME  = 'C:\tools\llvm-mingw-20261215-ucrt-x86_64'

powershell -NoProfile -ExecutionPolicy Bypass -File windows\toolchain\Bootstrap.ps1 -AdapterOnly
powershell -NoProfile -ExecutionPolicy Bypass -File windows\Build-App.ps1
.\.blood\aorta-app.exe .

# Optimised, stripped release (exe, portable ZIP, optional Inno Setup installer, SHA256SUMS.txt)
powershell -NoProfile -ExecutionPolicy Bypass -File windows\Build-Release.ps1
```

</details>

<details>
<summary><b>macOS Apple silicon build (DMG)</b></summary>

Requires macOS 15+, Apple silicon (`arm64`), Xcode Command Line Tools 16.3+, and Blood `0.0.23` on `PATH`:

```bash
git clone https://github.com/aarushvan/Aorta.git
cd Aorta
bash mac/build-dmg.sh
```

Public Developer ID signing + notarization options live in [`mac/PACKAGING.md`](mac/PACKAGING.md).

</details>

<details>
<summary><b>Running tests &amp; checks</b></summary>

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\hb.ps1 -Lane app check app
powershell -NoProfile -ExecutionPolicy Bypass -File tools\hb.ps1 -Lane app test app --engine native
powershell -NoProfile -ExecutionPolicy Bypass -File tools\hb.ps1 -Lane <mod> test mods\<mod> --engine native
powershell -NoProfile -ExecutionPolicy Bypass -File tools\Test-Modules.ps1 -Modules rope,files -Lane ci
node docs/port-ledger.mjs --check --check-md
node docs/check-links.mjs
```

Desktop UI smoke tests open real windows and require `$env:AORTA_UI_SMOKE_OPT_IN = '1'` ([`windows/uitest/README.md`](windows/uitest/README.md)). Release helpers: [`tools/Set-Version.ps1`](tools/Set-Version.ps1) (version/hash bump across manifests) and [`tools/Publish-Release.ps1`](tools/Publish-Release.ps1).

</details>

---

## How it was built

Aorta started as a bet: can you build a genuinely fast, VS Code-class desktop editor **purely in Blood** — no Electron, no webview, no JS runtime — and track every single module honestly against VS Code 1.151.0?

The codebase was built with parallel AI coding agents coordinating across isolated Git worktrees and Blood build lanes (`tools/hb.ps1`), with every port verified by native tests and tracked in [`docs/port-ledger.json`](docs/port-ledger.json). Automated checks validate the ledger, README links, release checksums, and PR reviews via CodeRabbit.

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for how the layers, concurrency model, and repository layout fit together.

---

## Contributing

Contributions are welcome — read [`CONTRIBUTING.md`](CONTRIBUTING.md) first (dual **MIT OR Apache-2.0** inbound/outbound, workspace isolation, and ledger/notice rules).

- [Report a bug](https://github.com/aarushvan/Aorta/issues/new?template=bug_report.yml) · [Request a feature](https://github.com/aarushvan/Aorta/issues/new?template=feature_request.yml) · [Security policy](SECURITY.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Agent guide](AGENTS.md)

## License & Acknowledgements

Original Aorta code is dual-licensed under **[MIT](LICENSE-MIT)** OR **[Apache-2.0](LICENSE-APACHE)** at your option. Ported and third-party components (VS Code / Code - OSS, RSCode, Codicons, Seti UI, Oniguruma, `vscode-textmate`, grammars, themes, and vendored Blood `pkg/`/`std/`) remain under their upstream licenses documented in [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) and [`CODE-OSS-NOTICES.md`](CODE-OSS-NOTICES.md).

Aorta is not affiliated with or endorsed by Microsoft.
