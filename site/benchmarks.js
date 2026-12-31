// <aorta-benchmarks> — interactive editor benchmarks for the Aorta site.
// Self-contained vanilla web component: shadow DOM, no dependencies, no network.
// Sources: bench/RESULTS.md (Windows, bounded run) and bench/RESULTS-MAC.md (macOS, RSCode bench).
(() => {
  'use strict';

  if (customElements.get('aorta-benchmarks')) return;

  const EDITORS = [
    { id: 'aorta', name: 'Aorta', color: '#ff4538' },
    { id: 'rscode', name: 'RS Code', color: '#f3eee3' },
    { id: 'vscodium', name: 'VSCodium', color: '#6b655d' },
    { id: 'vscode', name: 'VS Code', color: '#8e877c' },
  ];

  const EDITOR_META = {
    macos: { aorta: '0.1.7', rscode: '1.151.0.5', vscodium: '1.143.17232', vscode: '1.151.1' },
    windows: { aorta: '0.1.2', rscode: '1.151.0.5', vscodium: '', vscode: '1.151.1' },
  };

  // values are medians in the order [aorta, rscode, vscodium, vscode] (null = not measured on platform).
  const m = (kind, label, definition, values, unit, decimals, note) => ({
    kind, label, definition, values, unit, decimals, note: note || '',
  });
  const mw = (kind, label, definition, [aorta, vscode, rscode], unit, decimals, note) =>
    m(kind, label, definition, [aorta, rscode, null, vscode], unit, decimals, note);

  const WINDOWS_GROUPS = [
    {
      id: 'workspace',
      label: 'Workspace · generated 901-file git repository',
      method: 'Bounded run: 3 measured runs per editor, 30–45 s idle window, warm primed profile, CPU-quiet ready rule. Timing carries background-load noise; memory is less sensitive.',
      metrics: [
        mw('window', 'Window visible', 'Stopwatch start to the first visible, captioned, resizable top-level window.', [307.35, 170.64, 369.86], 'ms', 2),
        mw('ready', 'Ready, CPU quiet', 'First 2 s stretch where the process tree uses under 10% of one core.', [807.35, 4170.64, 2371.86], 'ms', 2),
        mw('cpu', 'CPU until ready', 'Summed kernel + user CPU time of the live process tree at the first quiet sample.', [0.359, 6.297, 1.516], 's CPU', 3),
        mw('idle', 'Idle CPU, 30–45 s', 'Tree CPU delta across the 15 s idle window, as a share of one core.', [0.104, 4.163, 0.104], '% of one core', 3),
        mw('peak_ws', 'Peak working set', 'Largest 250 ms-sampled sum of working set over every process in the tree.', [127.25, 1559.41, 328.78], 'MiB', 2),
        mw('peak_priv', 'Peak private bytes', 'Largest 250 ms-sampled sum of committed private memory over the process tree.', [159.88, 1313.42, 533.22], 'MiB', 2),
        mw('end_ws', 'End working set', 'Tree working set at 45 s, the end of the idle window.', [116.30, 1179.06, 276.98], 'MiB', 2),
        mw('end_priv', 'End private bytes', 'Tree private bytes at 45 s, the end of the idle window.', [157.38, 895.04, 463.64], 'MiB', 2),
        mw('quit', 'Quit (WM_CLOSE)', 'Close message to every tracked process of the tree having exited.', [173.33, 163.27, 101.38], 'ms', 2),
      ],
    },
    {
      id: 'launch-cold',
      label: 'Empty launch, cold · fresh profile each run',
      method: 'Bounded run: 3 measured runs, brand-new isolated profile every launch, 8 s settle. “Cold” means a fresh profile — the OS file cache was not purged.',
      metrics: [
        mw('window', 'Window visible', 'Stopwatch start to the first visible, captioned window at least 400 × 250 px.', [327.53, 274.08, 379.94], 'ms', 2),
        mw('ready', 'Ready, CPU quiet', 'First 2 s stretch of quiet CPU after the window appears.', [327.53, 4703.69, 1879.94], 'ms', 2),
        mw('cpu', 'CPU until ready', 'Summed kernel + user CPU time of the live process tree at first quiet sample.', [0.234, 7.156, 1.297], 's CPU', 3),
        mw('peak_ws', 'Peak working set', 'Largest 250 ms-sampled tree working set from launch through the settle window.', [113.01, 1635.90, 296.52], 'MiB', 2),
        mw('settled_ws', 'Settled working set', 'Tree working set at ready + 8 s settle.', [113.01, 1578.45, 279.89], 'MiB', 2),
        mw('quit', 'Quit (WM_CLOSE)', 'Close message to the whole tracked process tree having exited.', [171.92, 198.00, 120.71], 'ms', 2, 'VS Code: median of 2 clean exits. A third run timed out and was force-killed.'),
      ],
    },
    {
      id: 'launch-warm',
      label: 'Empty launch, warm · copied primed profile',
      method: 'Bounded run: 3 measured runs, profile primed by two untimed warm launches, 8 s settle, 2 s warm-up hold.',
      metrics: [
        mw('window', 'Window visible', 'Stopwatch start to the first visible, captioned window at least 400 × 250 px.', [313.31, 183.41, 374.55], 'ms', 2),
        mw('ready', 'Ready, CPU quiet', 'First 2 s stretch of quiet CPU after the window appears.', [313.31, 4183.41, 1865.41], 'ms', 2),
        mw('cpu', 'CPU until ready', 'Summed kernel + user CPU time of the live process tree at first quiet sample.', [0.234, 7.156, 0.906], 's CPU', 3),
        mw('peak_ws', 'Peak working set', 'Largest 250 ms-sampled tree working set from launch through the settle window.', [110.85, 1546.64, 268.36], 'MiB', 2),
        mw('settled_ws', 'Settled working set', 'Tree working set at ready + 8 s settle.', [110.85, 1359.32, 259.00], 'MiB', 2),
        mw('quit', 'Quit (WM_CLOSE)', 'Close message to the whole tracked process tree having exited.', [182.97, 154.03, 143.69], 'ms', 2),
      ],
    },
    {
      id: 'file-open-5mb',
      label: 'Open 5 MiB text file · warm profile',
      method: 'Bounded run: 3 measured runs, primed profile, 2 s settle. “File ready” is the first moment the window is responsive and its title names the file.',
      metrics: [
        mw('file_ready', 'File ready: named + responsive', 'Window answers WM_NULL and its title contains the opened file name.', [358.79, 747.92, 456.50], 'ms', 2),
        mw('ready', 'Ready, CPU quiet', 'First 2 s stretch of quiet CPU after launch with the file open.', [2297.63, 4177.62, 1969.59], 'ms', 2),
        mw('end_ws', 'Working set at end', 'Tree working set at ready + 2 s settle.', [128.26, 1505.41, 309.57], 'MiB', 2),
        mw('end_priv', 'Private bytes at end', 'Tree private bytes at ready + 2 s settle.', [171.36, 1254.93, 547.79], 'MiB', 2),
      ],
    },
    {
      id: 'file-open-20mb',
      label: 'Open 20 MiB text file · warm profile',
      method: 'Bounded run: 3 measured runs, primed profile, 2 s settle. The 20 MiB fixture is 20,971,603 bytes (~190k lines).',
      metrics: [
        mw('file_ready', 'File ready: named + responsive', 'Window answers WM_NULL and its title contains the opened file name.', [411.74, 772.72, 569.27], 'ms', 2),
        mw('ready', 'Ready, CPU quiet', 'First 2 s stretch of quiet CPU after launch with the file open.', [9305.39, 4191.99, 2494.21], 'ms', 2),
        mw('end_ws', 'Working set at end', 'Tree working set at ready + 2 s settle.', [163.08, 1620.89, 377.50], 'MiB', 2),
        mw('end_priv', 'Private bytes at end', 'Tree private bytes at ready + 2 s settle.', [211.95, 1389.89, 560.08], 'MiB', 2),
      ],
    },
  ];

  const MACOS_GROUP = {
    id: 'workspace',
    label: 'Workspace · real VS Code checkout',
    method: 'Measured with RSCode’s own bench on a 10-core Apple M5 MacBook Pro, macOS 27.4: one warm-up plus five measured runs in rotation, warm file cache, 60–90 s idle window, 513 MB microsoft/vscode 1.151.0 checkout (v0.1.7 Dec 31 run; VS Code 1.151.1 reference from same M5 machine).',
    metrics: [
      m('bundle', 'App bundle size', 'Installed macOS arm64 .app bundle size on disk.', [15, 388, 583, 940], 'MiB', 0),
      m('window', 'Window visible', 'Launch to the first on-screen layer-0 window wider than 400 pt.', [0.20, 0.39, 0.33, 0.26], 's', 2),
      m('ready', 'Ready, CPU quiet', 'Four consecutive quiet 0.5 s samples: tree CPU grows by under 0.05 s each.', [1.85, 2.00, 6.81, 11.29], 's', 2),
      m('cpu', 'CPU until ready', 'Summed tree CPU time at the start of the first quiet sample.', [0.41, 1.38, 4.18, 5.79], 's CPU', 2),
      m('idle', 'Idle CPU, 60–90 s', 'Tree CPU delta across the 30 s idle window, as a share of one core.', [0.1, 0.3, 0.3, 0.4], '% of one core', 1),
      m('quit', 'Quit', 'Quit Apple event until every process in the tree is gone.', [0.11, 0.11, 0.12, 1.18], 's', 2),
      m('peak_ws', 'Peak memory, footprint', 'Largest sampled tree phys_footprint from launch through the end of idle.', [133, 269, 852, 1253], 'MiB', 0),
      m('peak_rss', 'Peak memory, RSS', 'Largest sampled tree resident set size from launch through the end of idle.', [120, 369, 1441, 1900], 'MiB', 0),
      m('sum_peak_ws', 'Sum of per-process peak footprint', 'Kernel lifetime phys_footprint peak summed over every process ever in the tree.', [138, 380, 1191, 1574], 'MiB', 0),
      m('sum_peak_rss', 'Sum of per-process peak RSS', 'Kernel lifetime RSS peak summed over every process ever in the tree.', [120, 587, 2012, 2259], 'MiB', 0),
      m('end_ws', 'Memory at 90 s, footprint', 'Tree phys_footprint at the end of the 60–90 s idle window.', [57, 184, 411, 700], 'MiB', 0),
      m('end_rss', 'Memory at 90 s, RSS', 'Tree resident set size at the end of the 60–90 s idle window.', [115, 325, 1220, 1584], 'MiB', 0),
      m('exthost', 'Extension host footprint', 'phys_footprint of the extension host process; Aorta runs none.', [0, 77, 84, 104], 'MiB', 0, 'Aorta runs no extension-host process, so its footprint is 0 MiB.'),
    ],
  };

  const PLATFORMS = {
    macos: { label: 'macOS', groups: [MACOS_GROUP] },
    windows: { label: 'Windows', groups: WINDOWS_GROUPS },
  };

  const CSS = `
    @font-face {
      font-family: "IBM Plex Mono";
      font-style: normal;
      font-weight: 400;
      font-display: swap;
      src: url("fonts/ibm-plex-mono-400.woff2") format("woff2");
    }
    @font-face {
      font-family: "IBM Plex Mono";
      font-style: normal;
      font-weight: 600;
      font-display: swap;
      src: url("fonts/ibm-plex-mono-600.woff2") format("woff2");
    }
    :host {
      --bg: #0b0b0b;
      --line: #262321;
      --line-strong: #35312d;
      --ink: #f4efe6;
      --muted: #a7a095;
      --faint: #746e66;
      --red: #ff4538;
      --red-soft: #ffd2cc;
      display: block;
      color-scheme: dark;
      font-family: "IBM Plex Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
      color: var(--ink);
      -webkit-font-smoothing: antialiased;
    }
    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }
    .sr-only {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
    }
    .panel {
      background: var(--bg);
      border-top: 3px solid var(--red);
      border-bottom: 1px solid var(--line);
      padding: clamp(20px, 4vw, 52px) clamp(18px, 4.4vw, 64px) clamp(24px, 4vw, 52px);
    }
    .top {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 16px 24px; margin-bottom: clamp(24px, 4.2vw, 52px);
    }
    .eyebrow {
      display: inline-flex; align-items: center; gap: 10px; margin: 0;
      font-size: 11px; font-weight: 600; letter-spacing: .18em; text-transform: uppercase; color: var(--muted);
    }
    .eyebrow::before {
      content: ""; width: 9px; height: 9px; background: var(--red); flex: none;
    }
    .switch {
      display: inline-flex; padding: 3px; gap: 2px;
      border: 1px solid var(--line-strong); background: #11100f;
    }
    .switch button {
      appearance: none; border: 0; margin: 0; cursor: pointer;
      min-height: 40px; padding: 0 20px;
      background: transparent; color: var(--muted);
      font: 600 12px/1 "IBM Plex Mono", ui-monospace, monospace;
      letter-spacing: .12em; text-transform: uppercase;
      transition: background-color .2s ease, color .2s ease;
    }
    .switch button:hover { color: var(--ink); }
    .switch button[aria-pressed="true"] { background: var(--red); color: #0b0b0b; }
    .switch button:focus-visible,
    select:focus-visible {
      outline: 2px solid var(--ink); outline-offset: 3px;
    }
    .controls {
      display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px 24px;
      padding-bottom: clamp(18px, 2.4vw, 28px);
      border-bottom: 1px solid var(--line);
    }
    .field { flex: 1 1 280px; min-width: 0; max-width: 640px; }
    .field label {
      display: block; margin-bottom: 9px;
      font-size: 11px; font-weight: 600; letter-spacing: .18em; text-transform: uppercase; color: var(--muted);
    }
    .select-wrap { position: relative; }
    select {
      appearance: none; -webkit-appearance: none;
      width: 100%; min-height: 50px; padding: 10px 48px 10px 16px;
      border: 1px solid var(--line-strong); border-radius: 0;
      background: #141312; color: var(--ink);
      font: 600 clamp(13px, 1.25vw, 15px)/1.35 "IBM Plex Mono", ui-monospace, monospace;
      letter-spacing: -.01em; cursor: pointer;
      transition: border-color .2s ease, background-color .2s ease;
    }
    select:hover { border-color: #5a544d; background: #181615; }
    select option, select optgroup { background: #141312; color: var(--ink); font: 400 14px "IBM Plex Mono", monospace; }
    select optgroup { font-weight: 600; color: var(--muted); }
    .chevron {
      position: absolute; top: 50%; right: 16px; width: 14px; height: 14px;
      margin-top: -7px; pointer-events: none; color: var(--red);
    }
    .scale-tag {
      display: inline-flex; align-items: center; gap: 8px; min-height: 50px; margin-left: auto;
      font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--faint); white-space: nowrap;
    }
    .scale-tag strong { color: var(--ink); font-weight: 600; letter-spacing: .04em; }
    .hero { padding-top: clamp(22px, 3.4vw, 40px); }
    .context {
      margin: 0 0 12px; font-size: 12px; line-height: 1.5; letter-spacing: .04em; color: var(--red-soft);
    }
    .context::before { content: "// "; color: var(--red); font-weight: 600; }
    h3 {
      margin: 0; max-width: 20ch;
      font-size: clamp(2rem, 5.1vw, 4.35rem); font-weight: 600; line-height: .98;
      letter-spacing: -.045em; text-wrap: balance; color: var(--ink);
    }
    .definition {
      margin: 16px 0 0; max-width: 68ch;
      font-size: clamp(13px, 1.15vw, 15px); line-height: 1.65; color: var(--muted); text-wrap: pretty;
    }
    .chart { margin: clamp(26px, 3.6vw, 44px) 0 0; padding: 0; list-style: none; }
    .row { padding: clamp(16px, 2vw, 24px) 0; border-top: 1px solid var(--line); }
    .row:last-child { border-bottom: 1px solid var(--line); }
    .row-head {
      display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin-bottom: 12px;
    }
    .editor {
      display: inline-flex; align-items: baseline; flex-wrap: wrap; gap: 6px 10px; min-width: 0;
      font-size: clamp(15px, 1.5vw, 19px); font-weight: 600; letter-spacing: -.02em; color: var(--ink);
    }
    .dot { width: 10px; height: 10px; flex: none; align-self: center; background: var(--dot, var(--ink)); }
    .row[data-editor="vscode"] .editor { color: #ddd6ca; }
    .version { font-size: 11px; font-weight: 400; letter-spacing: .06em; color: var(--faint); }
    .badge {
      display: inline-block; padding: 4px 7px 3px; align-self: center;
      background: var(--red); color: #0b0b0b;
      font-size: 9px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase;
    }
    .value {
      display: inline-flex; align-items: baseline; gap: 7px; white-space: nowrap;
      font-variant-numeric: tabular-nums; color: var(--ink);
    }
    .value strong {
      font-size: clamp(1.65rem, 3.3vw, 2.9rem); font-weight: 600; line-height: .9; letter-spacing: -.05em;
    }
    .value .unit { font-size: clamp(11px, 1vw, 13px); letter-spacing: .04em; color: var(--muted); }
    .row[data-editor="vscode"] .value strong { color: #ddd6ca; }
    .track {
      position: relative; height: clamp(12px, 1.2vw, 16px); overflow: hidden;
      background: #171614; border: 1px solid #23211f;
    }
    .bar {
      position: absolute; inset: 0; transform-origin: left center;
      transform: scaleX(0); background: var(--bar, var(--ink));
      transition: transform 760ms cubic-bezier(.16, .84, .28, 1);
      will-change: transform;
      transition-delay: var(--delay, 0ms);
    }
    .note {
      margin: 10px 0 0; font-size: 11px; line-height: 1.6; letter-spacing: .02em; color: var(--faint);
    }
    .foot {
      display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 20px 48px;
      margin-top: clamp(24px, 3.4vw, 40px);
    }
    .method-label {
      margin: 0 0 8px; font-size: 11px; font-weight: 600; letter-spacing: .18em; text-transform: uppercase; color: var(--muted);
    }
    .method { margin: 0; max-width: 78ch; font-size: 12px; line-height: 1.75; color: var(--muted); text-wrap: pretty; }
    .aside { margin: 0; font-size: 12px; line-height: 1.75; color: var(--faint); }
    .aside strong { color: var(--ink); font-weight: 600; }
    .aside .rule { display: block; color: var(--red); font-weight: 600; }
    @media (max-width: 720px) {
      .foot { grid-template-columns: 1fr; }
      .top { align-items: flex-start; }
      .scale-tag { margin-left: 0; min-height: 0; }
      .switch { width: 100%; }
      .switch button { flex: 1; padding: 0 12px; }
    }
    @media (max-width: 460px) {
      .row-head { flex-wrap: wrap; gap: 8px 12px; }
      .value strong { font-size: 1.85rem; }
    }
    @media (prefers-reduced-motion: reduce) {
      .bar, .switch button, select { transition: none !important; transition-delay: 0ms !important; }
    }
    @media (forced-colors: active) {
      .panel { border-color: CanvasText; }
      .bar, .dot, .badge, .switch button[aria-pressed="true"] { forced-color-adjust: none; }
      .track { border-color: CanvasText; }
    }
  `;

  const format = (value, decimals) =>
    value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  class AortaBenchmarks extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.platform = 'macos';
      this.selection = 'workspace:ready';
      this.current = null;
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
      this._frame = 0;

      this.shadowRoot.innerHTML = `
        <style>${CSS}</style>
        <section class="panel" aria-labelledby="metricTitle">
          <div class="top">
            <p class="eyebrow">Benchmarks · median results</p>
            <div class="switch" role="group" aria-label="Platform">
              <button type="button" data-platform="macos" aria-pressed="true">macOS</button>
              <button type="button" data-platform="windows" aria-pressed="false">Windows</button>
            </div>
          </div>

          <div class="controls">
            <div class="field">
              <label for="metric">Metric</label>
              <div class="select-wrap">
                <select id="metric"></select>
                <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5 8 11l5.5-5.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>
              </div>
            </div>
            <p class="scale-tag" id="scaleTag"></p>
          </div>

          <div class="hero">
            <p class="context" id="context"></p>
            <h3 id="metricTitle"></h3>
            <p class="definition" id="definition"></p>
          </div>

          <ul class="chart" id="chart" role="list" aria-label="Median results by editor"></ul>

          <div class="foot">
            <div>
              <p class="method-label">Methodology</p>
              <p class="method" id="method"></p>
              <p class="note" id="metricNote" hidden></p>
            </div>
            <p class="aside">
              <span class="rule">Lower is better.</span>
              Every bar starts at zero and is scaled to the largest median in the selected metric. Values are medians over the measured runs; hover or focus the selector to compare.
            </p>
          </div>

          <p class="sr-only" id="live" aria-live="polite"></p>
        </section>
      `;

      this.select = this.shadowRoot.getElementById('metric');
      this.chart = this.shadowRoot.getElementById('chart');
      this.platformButtons = [...this.shadowRoot.querySelectorAll('[data-platform]')];

      this.platformButtons.forEach((button) => {
        button.addEventListener('click', () => this.setPlatform(button.dataset.platform));
      });
      this.select.addEventListener('change', () => {
        this.selection = this.select.value;
        this.renderMetric(true);
      });

      this.chart.innerHTML = EDITORS.map((editor, index) => `
        <li class="row" role="listitem" data-editor="${editor.id}">
          <div class="row-head">
            <span class="editor">
              <span class="dot" aria-hidden="true" style="--dot:${editor.color}"></span>
              <span class="name">${editor.name}</span>
              <span class="badge" hidden>Lowest</span>
              <span class="version"></span>
            </span>
            <span class="value" aria-hidden="true"><strong></strong><span class="unit"></span></span>
          </div>
          <div class="track" aria-hidden="true"><span class="bar" style="--bar:${editor.color};--delay:${index * 70}ms"></span></div>
          <p class="note" hidden></p>
        </li>
      `).join('');

      this.rows = EDITORS.map((editor) => {
        const root = this.chart.querySelector(`[data-editor="${editor.id}"]`);
        return {
          editor,
          root,
          name: root.querySelector('.name'),
          badge: root.querySelector('.badge'),
          version: root.querySelector('.version'),
          value: root.querySelector('.value strong'),
          unit: root.querySelector('.value .unit'),
          bar: root.querySelector('.bar'),
          note: root.querySelector('.note'),
        };
      });

      this.buildOptions();
    }

    connectedCallback() {
      this.select.value = this.selection;
      this.renderMetric(false);
    }

    get groups() {
      return PLATFORMS[this.platform].groups;
    }

    findMetric(selection) {
      const [groupId, ...rest] = String(selection).split(':');
      const kind = rest.join(':');
      for (const group of this.groups) {
        if (group.id !== groupId) continue;
        const metric = group.metrics.find((item) => item.kind === kind);
        if (metric) return { group, metric };
      }
      return null;
    }

    buildOptions() {
      this.select.innerHTML = '';
      for (const group of this.groups) {
        const optgroup = document.createElement('optgroup');
        optgroup.label = group.label;
        for (const metric of group.metrics) {
          const option = document.createElement('option');
          option.value = `${group.id}:${metric.kind}`;
          option.textContent = metric.label;
          optgroup.append(option);
        }
        this.select.append(optgroup);
      }
      if (!this.findMetric(this.selection)) {
        const preferred = this.groups.some((g) => g.metrics.some((x) => x.kind === this.selection));
        this.selection = preferred ? `${this.groups[0].id}:${this.selection}` : `${this.groups[0].id}:ready`;
        if (!this.findMetric(this.selection)) this.selection = `${this.groups[0].id}:${this.groups[0].metrics[0].kind}`;
      }
      this.select.value = this.selection;
    }

    setPlatform(platform) {
      if (!PLATFORMS[platform] || platform === this.platform) return;
      const previousKind = this.current ? this.current.metric.kind : this.selection.split(':').pop();
      this.platform = platform;
      this.platformButtons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.dataset.platform === platform));
      });
      if (this.findMetric(this.selection)) {
        // Keep the same metric when the new platform reports it for the same scenario.
        const parsedKind = this.selection.split(':').pop();
        const exists = this.groups.some((g) => g.metrics.some((x) => x.kind === parsedKind));
        if (exists) this.selection = `${this.groups[0].id}:${parsedKind}`;
      }
      if (!this.findMetric(this.selection)) {
        this.selection = `${this.groups[0].id}:${previousKind}`;
        if (!this.findMetric(this.selection)) this.selection = `${this.groups[0].id}:ready`;
        if (!this.findMetric(this.selection)) this.selection = `${this.groups[0].id}:${this.groups[0].metrics[0].kind}`;
      }
      this.buildOptions();
      this.select.value = this.selection;
      this.renderMetric(false);
    }

    renderMetric(animate) {
      const found = this.findMetric(this.selection);
      if (!found) return;
      const { group, metric } = found;
      this.current = { group, metric };
      const meta = EDITOR_META[this.platform];
      const values = metric.values;
      const present = values.filter((v) => v !== null && v !== undefined);
      const max = Math.max(...present, 0);
      const min = Math.min(...present);

      this.shadowRoot.getElementById('context').textContent =
        `${PLATFORMS[this.platform].label} · ${group.label}`;
      this.shadowRoot.getElementById('metricTitle').textContent = metric.label;
      this.shadowRoot.getElementById('definition').textContent = metric.definition;
      this.shadowRoot.getElementById('method').textContent = group.method;

      const note = this.shadowRoot.getElementById('metricNote');
      note.hidden = !metric.note;
      note.textContent = metric.note;

      const scaleTag = this.shadowRoot.getElementById('scaleTag');
      scaleTag.innerHTML = '';
      const scaleLabel = document.createElement('span');
      scaleLabel.textContent = 'Bar scale max';
      const scaleValue = document.createElement('strong');
      scaleValue.textContent = `${format(max, metric.decimals)} ${metric.unit}`;
      scaleTag.append(scaleLabel, scaleValue);

      const shares = values.map((value) => (value !== null && value !== undefined && max > 0 ? Math.max(0, Math.min(1, value / max)) : 0));
      let summary = `${metric.label} on ${PLATFORMS[this.platform].label}, lower is better. `;
      this.rows.forEach((row, index) => {
        const value = values[index];
        if (value === null || value === undefined) {
          row.root.hidden = true;
          return;
        }
        row.root.hidden = false;
        const share = shares[index];
        const isFastest = value === min;
        row.version.textContent = meta[row.editor.id];
        row.value.textContent = format(value, metric.decimals);
        row.unit.textContent = metric.unit;
        row.badge.hidden = !isFastest;
        row.root.classList.toggle('is-fastest', isFastest);
        row.note.hidden = true;
        row.note.textContent = metric.note || '';
        row.root.setAttribute('aria-label',
          `${row.editor.name} ${meta[row.editor.id]}: ${format(value, metric.decimals)} ${metric.unit}${isFastest ? ', lowest' : ''}. ${Math.round(share * 100)}% of the longest bar.`);
        summary += `${row.editor.name} ${format(value, metric.decimals)} ${metric.unit}${isFastest ? ' (lowest)' : ''}. `;
      });
      this.shadowRoot.getElementById('live').textContent = summary;

      cancelAnimationFrame(this._frame);
      if (this.reduced.matches) {
        this.rows.forEach((row, index) => { row.bar.style.transform = `scaleX(${shares[index]})`; });
        return;
      }

      if (animate) {
        // Transition from the currently painted proportions to the new ones.
        this.rows.forEach((row, index) => {
          row.bar.style.transitionDelay = `${index * 70}ms`;
          row.bar.style.transform = `scaleX(${shares[index]})`;
        });
        return;
      }

      // Initial paint, platform switch, or first render: grow from zero, staggered.
      this.rows.forEach((row) => {
        row.bar.style.transitionDelay = '0ms';
        row.bar.style.transform = 'scaleX(0)';
      });
      void this.chart.offsetWidth; // commit the zero state before transitioning
      this._frame = requestAnimationFrame(() => {
        this._frame = requestAnimationFrame(() => {
          this.rows.forEach((row, index) => {
            row.bar.style.transitionDelay = `${index * 70}ms`;
            row.bar.style.transform = `scaleX(${shares[index]})`;
          });
        });
      });
    }
  }

  customElements.define('aorta-benchmarks', AortaBenchmarks);
})();
