# RSCode benchmark on Apple Silicon MacBook Pro

Date: December 31, 2026. Raw TSV: [mac-rscode-bench.tsv](mac-rscode-bench.tsv).

Measured with RSCode's own `port/tools/perf/bench` from `github.com/rokartur/rscode` tag `v1.151.0.5` (commit `fe776d60824291f2256f6fed7476b6682165ed00`), using its exact default methodology with zero deviations: one warm-up run plus five measured runs per app in rotation, warm file cache, `IDLE_FROM=60`, `IDLE_SECONDS=30` (idle CPU and end-of-idle memory measured from 60 s to 90 s after launch), `SETTINGS='{"chat.disableAIFeatures":true}'`, separate `user-data`/`extensions` dirs per app. Peak memory pressure level stayed at `1` across all runs.

## Environment

- Hardware: MacBook Pro `Mac17,2`, Apple M5 (10 cores: 4 performance, 6 efficiency), 16 GB RAM
- OS: macOS 27.4, build `26D5036l`
- Folder opened: shallow clone of `microsoft/vscode` tag `1.151.0` at `<scratch>/vscode-1.151.0`, commit `b0a88f1ae0e77a6c2f8c67a67ff4f514ab307a97` (513 MB)
- Aorta: `0.1.7` build 8, arm64, ad-hoc signed/not notarized, built with pinned Blood `0.0.23` (`--release --opt z`); `14,068,882` byte binary (`13.42 MiB`), `15 MiB` `.app` bundle, `7.3 MiB` DMG
- RSCode: `1.151.0.5`, arm64, official release zip `RSCode-1.151.0.5-darwin-arm64.zip` (`388 MiB` `.app` bundle), extracted to `<scratch>/mac-bench-apps/RSCode.app`
- VSCodium: `1.143.17232`, arm64 (`/Applications/VSCodium.app`, `583 MiB` `.app` bundle, installed via Homebrew cask `vscodium`)
- Reference baselines (same M5 MacBook Pro, same `vscode-1.151.0` folder, same 5-run `port/tools/perf/bench` run on December 26, 2026): Aorta `0.1.0` (`14 MiB` `.app`) and VS Code `1.151.1` arm64 (`/Applications/Visual Studio Code.app`, `940 MiB` `.app`, `--disable-extension GitHub.copilot-chat`)

## Commands

```sh
cd <scratch>/rscode-bench-src
env -u ELECTRON_RUN_AS_NODE \
  FOLDER=<scratch>/vscode-1.151.0 \
  RUNS=5 \
  IDLE_FROM=60 \
  IDLE_SECONDS=30 \
  SETTINGS='{"chat.disableAIFeatures":true}' \
  APPS='aorta=env AORTA_DATA_DIR=$BENCH_DATA/data "<lane>/.blood/macos-arm64/stage/Aorta.app/Contents/MacOS/aorta" $FOLDER;rscode="<scratch>/mac-bench-apps/RSCode.app/Contents/MacOS/rscode";vscodium="/Applications/VSCodium.app/Contents/MacOS/VSCodium"' \
  port/tools/perf/bench > run.tsv 2> run.err
```

## Results (medians of five measured runs, warm-up excluded)

| Metric | **Aorta 0.1.7** | Aorta 0.1.0 *(Dec 26)* | RSCode 1.151.0.5 | VSCodium 1.143.17232 | VS Code 1.151.1 *(Dec 26)* |
|---|---:|---:|---:|---:|---:|
| `.app` bundle size | **15 MiB** | 14 MiB | 388 MiB | 583 MiB | 940 MiB |
| `window_s` | **0.20** | 0.18 | 0.39 | 0.33 | 0.26 |
| `ready_s` | **1.85** | 1.87 | 2.00 | 6.81 | 11.29 |
| `cpu_s` | **0.41** | 0.44 | 1.38 | 4.18 | 5.79 |
| `idle_pct` | **0.1** | 0.2 | 0.3 | 0.3 | 0.4 |
| `exthost_mib` | **0** | 0 | 77 | 84 | 104 |
| `quit_s` | **0.11** | 0.12 | 0.11 | 0.12 | 1.18 |
| `peak_footprint_mib` (tree peak) | **133** | 165 | 269 | 852 | 1253 |
| `peak_rss_mib` (tree peak) | **120** | 110 | 369 | 1441 | 1900 |
| `process_peaks_footprint_mib` | **138** | 166 | 380 | 1191 | 1574 |
| `process_peaks_rss_mib` | **120** | 110 | 587 | 2012 | 2259 |
| `footprint_mib` (~90 s, end of idle) | **57** | 82 | 184 | 411 | 700 |
| `rss_mib` (~90 s, end of idle) | **115** | 110 | 325 | 1220 | 1584 |

Samples for each metric of the December 31 run are in [mac-rscode-bench.tsv](mac-rscode-bench.tsv).

### Highlights (Aorta `0.1.0` -> `0.1.7`)

Even after adding 21 new native Blood modules and 292 desktop commands (Vim mode, bracket colors, persistent sticky scroll, Git Graph, Merge3, local timeline, notebooks, REST client, CSV/SVG/hex viewers, Remote SSH/WSL, detached windows, VS Code extension/VSIX import):

- **Idle memory (`footprint_mib` at 90 s):** `82 MiB` -> **`57 MiB`** (**-30%**; **3.2x** less than RSCode, **7.2x** less than VSCodium, **12.3x** less than VS Code)
- **Peak memory (`peak_footprint_mib`):** `165 MiB` -> **`133 MiB`** (**-19%**; **2.0x** less than RSCode, **6.4x** less than VSCodium, **9.4x** less than VS Code)
- **CPU until ready (`cpu_s`):** `0.44 s` -> **`0.41 s`** (**3.4x** less than RSCode, **10.2x** less than VSCodium, **14.1x** less than VS Code)
- **Idle CPU (`60-90 s`):** `0.2%` -> **`0.1%`**
- **Bundle size:** **`15 MiB`** (**26x** smaller than RSCode, **39x** smaller than VSCodium, **63x** smaller than VS Code)

## Notes & deviations

- No benchmark-method deviations: `RUNS=5`, `IDLE_FROM=60`, `IDLE_SECONDS=30`, warm cache, default warm-up + five measured runs in rotation.
- `ELECTRON_RUN_AS_NODE` was unset via `env -u ELECTRON_RUN_AS_NODE` so Electron apps (`VSCodium`) launch as GUI apps rather than Node.
- Aorta runs no extension-host process, so `exthost_mib` is `0`.
- `Aorta 0.1.0` and `VS Code 1.151.1` columns come from the earlier December 26, 2026 5-run benchmark on the same M5 MacBook Pro and same `vscode-1.151.0` checkout.
