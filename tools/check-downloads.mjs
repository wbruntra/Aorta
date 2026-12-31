#!/usr/bin/env node
// Dependency-free test for site/download.js using mocked DOM and fetch.
// Verifies OS detection (macOS, Intel/arm64 hints, iPad, Windows, unknown),
// offline/error fallback, release link/size updates, and incomplete responses.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = path.dirname(fileURLToPath(import.meta.url));
const scriptPath = path.resolve(here, "..", "site", "download.js");
const source = fs.readFileSync(scriptPath, "utf8");
const compiled = new vm.Script(source, { filename: scriptPath });

const RELEASE_PREFIX = "https://github.com/aarushvan/Aorta/releases/download/";
const FALLBACK_RELEASE = RELEASE_PREFIX + "v0.1.7/";
const LATEST_API = "https://api.github.com/repos/aarushvan/Aorta/releases/latest";

const STATIC_LINKS = {
  exe: FALLBACK_RELEASE + "Aorta-Setup-0.1.7-x64.exe",
  zip: FALLBACK_RELEASE + "Aorta-0.1.7-windows-x64.zip",
  dmg: FALLBACK_RELEASE + "Aorta-0.1.7-macos-arm64-unsigned.dmg",
  source: FALLBACK_RELEASE + "Aorta-0.1.7-source.zip",
  sums: FALLBACK_RELEASE + "SHA256SUMS.txt",
};

const STATIC_SIZES = {
  exe: "6.14 MiB",
  zip: "5.61 MiB",
  dmg: "6.48 MiB",
};

const STATIC_MAC_NOTE = "detected macos · apple silicon dmg · ad-hoc signed, not notarized";
// A filename without "-unsigned" never proves signing or notarization.
const NON_UNSIGNED_MAC_NOTE =
  "detected macos · apple silicon dmg · signing and notarization not confirmed";
const UNIVERSAL_MAC_NOTE =
  "detected macos · universal dmg · signing and notarization not confirmed";
const UNIVERSAL_UNSIGNED_MAC_NOTE =
  "detected macos · universal dmg · ad-hoc signed, not notarized";
const STATIC_MAC_TITLE =
  "Aorta 0.1.7 DMG preview for macOS 15+ on Apple silicon (ad-hoc signed, not notarized)";
const NON_UNSIGNED_MAC_TITLE =
  "Aorta {version} DMG for macOS 15+ on Apple silicon (signing and notarization not confirmed)";
const UNIVERSAL_MAC_TITLE =
  "Aorta {version} DMG for macOS 15+ on Apple silicon and Intel (signing and notarization not confirmed)";
const UNSIGNED_MAC_TITLE =
  "Aorta {version} DMG preview for macOS 15+ on Apple silicon (ad-hoc signed, not notarized)";
const UNIVERSAL_UNSIGNED_MAC_TITLE =
  "Aorta {version} DMG preview for macOS 15+ on Apple silicon and Intel (ad-hoc signed, not notarized)";

const STATIC_MAC_HINTS = {
  panel: "This preview is ad-hoc signed and not notarized, so macOS may block the first launch.",
  foot: "Ad-hoc signed, not notarized yet.",
  req: "ad-hoc signed, not notarized",
  faq: "The preview is ad-hoc signed and not notarized, so the first launch may be blocked: try opening Aorta, then approve it in System Settings → Privacy & Security → Open Anyway, or run xattr -dr com.apple.quarantine /Applications/Aorta.app in Terminal.",
};

const NON_UNSIGNED_MAC_HINTS = {
  panel: "This DMG is not marked unsigned, but its filename does not confirm signing or notarization, so macOS may still block the first launch.",
  foot: "Signing and notarization not confirmed from the filename.",
  req: "signing and notarization not confirmed",
  faq: "The filename does not confirm signing or notarization, so the first launch may still be blocked: try opening Aorta, then approve it in System Settings → Privacy & Security → Open Anyway, or run xattr -dr com.apple.quarantine /Applications/Aorta.app in Terminal. You can still verify the download against the checksum file above.",
};

const UNIVERSAL_UNSIGNED_MAC_HINTS = {
  panel: STATIC_MAC_HINTS.panel,
  foot: STATIC_MAC_HINTS.foot,
  req: STATIC_MAC_HINTS.req,
  faq: STATIC_MAC_HINTS.faq,
};

const UNIVERSAL_COPY = {
  hero: "A native editor for Windows, Apple silicon and Intel Macs. Bring your VS Code shortcuts, settings and themes.",
  prebuilt: "Prebuilt downloads for Windows x64, Apple silicon and Intel Macs are ready.",
  panelHead: "macOS 15+ on Apple silicon and Intel.",
  req: "macOS 15 (Sequoia) or later, with a Universal DMG for Apple silicon and Intel Macs.",
  faqHead: "macOS 15+ on Apple silicon and Intel:",
  intelFaq: "Yes, when the release includes the Universal DMG: it runs on both Apple silicon and Intel Macs. Linux x86_64 preview builds (AppImage, .deb, .tar.gz) are live in v0.1.7.",
};

const STATIC_COPY = {
  hero: "A native editor for Windows and Apple silicon. Bring your VS Code shortcuts, settings and themes.",
  prebuilt: "Prebuilt previews for Windows x64 and Apple-silicon macOS are ready.",
  panelHead: "macOS 15+ on Apple silicon.",
  req: "macOS 15 (Sequoia) or later on Apple silicon (arm64). No Intel or Universal build.",
  faqHead: "macOS 15+ on Apple silicon:",
  intelFaq: "Not on Intel Macs today — the macOS preview is Apple silicon (arm64) only. Linux x86_64 preview builds (AppImage, .deb, .tar.gz) are live in v0.1.7.",
};

const META = {
  description: "Aorta is a tiny native code editor for Windows and Apple-silicon macOS, written in Blood. VS Code shortcuts, themes and settings. No Electron, webview or JavaScript runtime.",
  "og-description": "A tiny native code editor for Windows and Apple-silicon macOS with VS Code shortcuts, themes and settings. No Electron, webview or JavaScript runtime.",
  "twitter-description": "A tiny native code editor for Windows and Apple-silicon macOS with VS Code shortcuts, themes and settings. No Electron, webview or JavaScript runtime.",
};

const UNIVERSAL_META = {
  description: "Aorta is a tiny native code editor for Windows, Apple-silicon and Intel macOS, written in Blood. VS Code shortcuts, themes and settings. No Electron, webview or JavaScript runtime.",
  "og-description": "A tiny native code editor for Windows, Apple-silicon and Intel macOS with VS Code shortcuts, themes and settings. No Electron, webview or JavaScript runtime.",
  "twitter-description": "A tiny native code editor for Windows, Apple-silicon and Intel macOS with VS Code shortcuts, themes and settings. No Electron, webview or JavaScript runtime.",
};

function makeAnchor({ href, title = "", label = null, isDownload = false }) {
  const labelEl = label === null ? null : { textContent: label };
  return {
    href,
    title,
    target: "",
    rel: "",
    isDownload,
    labelEl,
    querySelector(selector) {
      if (selector === ".btn-label") return labelEl;
      return null;
    },
  };
}

function makeTab(id, selected) {
  const tab = {
    id,
    selected: Boolean(selected),
    clicks: 0,
    getAttribute(name) {
      if (name === "aria-selected") return this.selected ? "true" : "false";
      return null;
    },
    setAttribute(name, value) {
      if (name === "aria-selected") this.selected = value === "true";
    },
    click() {
      this.clicks += 1;
      this.selected = true;
    },
  };
  return tab;
}

function createDom() {
  const root = { dataset: {} };
  const osNote = { textContent: "" };
  const tabWindows = makeTab("tab-windows", true);
  const tabMac = makeTab("tab-mac", false);
  const tabLinux = makeTab("tab-linux", false);
  const tabs = [tabWindows, tabMac, tabLinux];

  // Mirror the links and size spans used by site/index.html.
  const heroDownload = makeAnchor({ href: "#setup", label: "get aorta", isDownload: true });
  const asideDownload = makeAnchor({ href: "#setup", label: "get aorta", isDownload: true });
  const outroDownload = makeAnchor({ href: "#setup", label: "get aorta", isDownload: true });
  const setupExe = makeAnchor({ href: STATIC_LINKS.exe });
  const setupZip = makeAnchor({ href: STATIC_LINKS.zip });
  const setupSumsWin = makeAnchor({ href: STATIC_LINKS.sums });
  const setupDmg = makeAnchor({ href: STATIC_LINKS.dmg });
  const setupSumsMac = makeAnchor({ href: STATIC_LINKS.sums });
  const setupSource = makeAnchor({ href: STATIC_LINKS.source });
  const faqSums = makeAnchor({ href: STATIC_LINKS.sums });
  const unrelatedLatest = makeAnchor({ href: "https://github.com/aarushvan/Aorta/releases/latest" });
  const unrelatedRepo = makeAnchor({ href: "https://github.com/aarushvan/Aorta" });

  const allAnchors = [
    heroDownload,
    asideDownload,
    outroDownload,
    setupExe,
    setupZip,
    setupSumsWin,
    setupDmg,
    setupSumsMac,
    setupSource,
    faqSums,
    unrelatedLatest,
    unrelatedRepo,
  ];
  const downloadLinks = allAnchors.filter((a) => a.isDownload);

  const sizeEls = [
    { dataset: { size: "zip" }, textContent: STATIC_SIZES.zip },
    { dataset: { size: "exe" }, textContent: STATIC_SIZES.exe },
    { dataset: { size: "zip" }, textContent: STATIC_SIZES.zip },
    { dataset: { size: "dmg" }, textContent: STATIC_SIZES.dmg },
    { dataset: { size: "exe" }, textContent: STATIC_SIZES.exe },
    { dataset: { size: "zip" }, textContent: STATIC_SIZES.zip },
    { dataset: { size: "dmg" }, textContent: STATIC_SIZES.dmg },
  ];

  const macSigningEls = Object.entries(STATIC_MAC_HINTS).map(([key, text]) => ({
    dataset: { macSigning: key },
    textContent: text,
  }));

  const macCopyEls = Object.entries(STATIC_COPY).map(([key, text]) => ({
    dataset: { macCopy: key },
    textContent: text,
  }));

  const macMetaEls = Object.entries(META).map(([key, content]) => ({
    dataset: { macMeta: key },
    _content: content,
    getAttribute(name) {
      return name === "content" ? this._content : null;
    },
    setAttribute(name, value) {
      if (name === "content") this._content = value;
    },
  }));

  const byId = new Map([
    ["os-note", osNote],
    ["tab-windows", tabWindows],
    ["tab-mac", tabMac],
    ["tab-linux", tabLinux],
  ]);

  const origTabMacClick = tabMac.click.bind(tabMac);
  tabMac.click = () => {
    for (const t of tabs) t.selected = false;
    origTabMacClick();
  };
  const origTabWinClick = tabWindows.click.bind(tabWindows);
  tabWindows.click = () => {
    for (const t of tabs) t.selected = false;
    origTabWinClick();
  };

  const document = {
    documentElement: root,
    getElementById(id) {
      return byId.get(id) || null;
    },
    querySelectorAll(selector) {
      if (selector === "[data-download]") return downloadLinks;
      if (selector === "[data-size]") return sizeEls;
      if (selector === "[data-mac-signing]") return macSigningEls;
      if (selector === "[data-mac-copy]") return macCopyEls;
      if (selector === 'meta[data-mac-meta]') return macMetaEls;
      const prefixMatch = selector.match(/^a\[href\^="([^"]+)"\]$/);
      if (prefixMatch) {
        const prefix = prefixMatch[1];
        return allAnchors.filter((a) => a.href.startsWith(prefix));
      }
      throw new Error(`Unexpected selector in download.js: ${selector}`);
    },
  };

  return {
    document,
    root,
    osNote,
    tabWindows,
    tabMac, tabLinux,
    downloadLinks,
    sizeEls,
    macSigningEls,
    macCopyEls,
    macMetaEls,
    links: {
      heroDownload,
      asideDownload,
      outroDownload,
      setupExe,
      setupZip,
      setupSumsWin,
      setupDmg,
      setupSumsMac,
      setupSource,
      faqSums,
      unrelatedLatest,
      unrelatedRepo,
    },
  };
}

async function flushMicrotasks(turns = 10) {
  for (let i = 0; i < turns; i++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

function makeResponse({ ok = true, status = 200, body, jsonError = null }) {
  return {
    ok,
    status,
    async json() {
      if (jsonError) throw jsonError;
      return body;
    },
  };
}

function offlineFetch() {
  return async () => {
    throw new TypeError("Failed to fetch");
  };
}

function completeRelease(version, { dmgSuffix = "-macos-arm64-unsigned.dmg", extraAssets = [] } = {}) {
  return {
    tag_name: "v" + version,
    assets: [
      { name: `Aorta-Setup-${version}-x64.exe`, size: 7340032 }, // 7.00 MiB
      { name: `Aorta-${version}-windows-x64.zip`, size: 6291456 }, // 6.00 MiB
      { name: `Aorta-${version}${dmgSuffix}`, size: 8126464 }, // 7.75 MiB
      { name: `Aorta-${version}-source.zip`, size: 12582912 }, // 12.00 MiB
      { name: "SHA256SUMS.txt", size: 512 },
      ...extraAssets,
    ],
  };
}

async function runScenario({ navigator = {}, fetchImpl = offlineFetch() }) {
  const dom = createDom();
  const fetchCalls = [];
  const wrappedFetch = async (url, opts) => {
    fetchCalls.push({ url, opts });
    return fetchImpl(url, opts);
  };
  const windowObj = { navigator };
  const sandbox = {
    window: windowObj,
    document: dom.document,
    navigator,
    fetch: wrappedFetch,
  };
  const context = vm.createContext(sandbox);
  compiled.runInContext(context);
  await flushMicrotasks();
  return { ...dom, fetchCalls };
}

function assertStaticReleaseIntact(res) {
  assert.equal(res.links.setupExe.href, STATIC_LINKS.exe);
  assert.equal(res.links.setupZip.href, STATIC_LINKS.zip);
  assert.equal(res.links.setupDmg.href, STATIC_LINKS.dmg);
  assert.equal(res.links.setupSource.href, STATIC_LINKS.source);
  assert.equal(res.links.setupSumsWin.href, STATIC_LINKS.sums);
  assert.equal(res.links.setupSumsMac.href, STATIC_LINKS.sums);
  assert.equal(res.links.faqSums.href, STATIC_LINKS.sums);
  for (const el of res.sizeEls) {
    assert.equal(el.textContent, STATIC_SIZES[el.dataset.size]);
  }
  for (const el of res.macSigningEls) {
    assert.equal(el.textContent, STATIC_MAC_HINTS[el.dataset.macSigning]);
  }
  assertMacCopy(res, false);
}

function assertMacCopy(res, universal) {
  const expectedCopy = universal ? UNIVERSAL_COPY : STATIC_COPY;
  const expectedMeta = universal ? UNIVERSAL_META : META;
  for (const el of res.macCopyEls) {
    assert.equal(el.textContent, expectedCopy[el.dataset.macCopy], `mac copy: ${el.dataset.macCopy}`);
  }
  for (const el of res.macMetaEls) {
    assert.equal(el.getAttribute("content"), expectedMeta[el.dataset.macMeta], `mac meta: ${el.dataset.macMeta}`);
  }
}

function assertMacHints(res, expected) {
  for (const el of res.macSigningEls) {
    assert.equal(el.textContent, expected[el.dataset.macSigning], `mac hint: ${el.dataset.macSigning}`);
  }
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test("macOS Apple silicon detection and tab switch", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15",
      maxTouchPoints: 0,
    },
  });
  assert.equal(res.root.dataset.os, "mac");
  assert.equal(res.osNote.textContent, STATIC_MAC_NOTE);
  assert.equal(res.tabMac.clicks, 1);
  assert.equal(res.tabMac.selected, true);
  assert.equal(res.tabWindows.clicks, 0);
  assert.equal(res.tabWindows.selected, false);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, STATIC_LINKS.dmg);
    assert.equal(link.target, "");
    assert.equal(link.download, "");
    assert.equal(link.rel, "noopener");
    assert.equal(link.title, STATIC_MAC_TITLE);
    assert.equal(link.labelEl.textContent, "download for macOS");
  }
  assertStaticReleaseIntact(res);
});

test("macOS Intel Client Hints flags Apple silicon requirement", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0",
      userAgentData: {
        platform: "macOS",
        async getHighEntropyValues(hints) {
          assert.deepEqual(Array.from(hints), ["architecture"]);
          return { architecture: "x86" };
        },
      },
    },
  });
  assert.equal(res.root.dataset.os, "mac");
  assert.equal(res.osNote.textContent, "intel mac · needs apple silicon");
});

test("macOS arm64 Client Hints keeps Apple silicon note", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0",
      userAgentData: {
        platform: "macOS",
        async getHighEntropyValues() {
          return { architecture: "arm" };
        },
      },
    },
  });
  assert.equal(res.root.dataset.os, "mac");
  assert.equal(res.osNote.textContent, STATIC_MAC_NOTE);
});

test("macOS Client Hints rejection falls back silently", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0",
      userAgentData: {
        platform: "macOS",
        async getHighEntropyValues() {
          throw new Error("denied");
        },
      },
    },
  });
  assert.equal(res.root.dataset.os, "mac");
  assert.equal(res.osNote.textContent, STATIC_MAC_NOTE);
});

test("iPad desktop mode (MacIntel + touch) is not treated as macOS", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/604.1",
      maxTouchPoints: 5,
    },
  });
  assert.equal(res.root.dataset.os, "other");
  assert.equal(res.osNote.textContent, "pick windows, macos or linux below");
  assert.equal(res.tabMac.clicks, 0);
  assert.equal(res.tabWindows.clicks, 0);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, "#setup");
    assert.equal(link.labelEl.textContent, "get aorta");
  }
});

test("iPad UA token is not treated as macOS even without touch points", async () => {
  const res = await runScenario({
    navigator: {
      platform: "iPad",
      userAgent: "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15",
      maxTouchPoints: 0,
    },
  });
  assert.equal(res.root.dataset.os, "other");
  assert.equal(res.osNote.textContent, "pick windows, macos or linux below");
  assert.equal(res.tabMac.clicks, 0);
  assert.equal(res.tabWindows.clicks, 0);
});

test("Windows detection updates download buttons without re-clicking selected tab", async () => {
  const res = await runScenario({
    navigator: {
      platform: "Win32",
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });
  assert.equal(res.root.dataset.os, "windows");
  assert.equal(res.osNote.textContent, "detected windows · installer");
  assert.equal(res.tabWindows.clicks, 0);
  assert.equal(res.tabWindows.selected, true);
  assert.equal(res.tabMac.clicks, 0);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, STATIC_LINKS.exe);
    assert.equal(link.target, "");
    assert.equal(link.download, "");
    assert.equal(link.rel, "noopener");
    assert.match(link.title, /0\.1\.7/);
    assert.equal(link.labelEl.textContent, "download for Windows");
  }
  assertStaticReleaseIntact(res);
});

test("Windows detection via userAgentData platform", async () => {
  const res = await runScenario({
    navigator: {
      platform: "",
      userAgent: "",
      userAgentData: { platform: "Windows" },
    },
  });
  assert.equal(res.root.dataset.os, "windows");
  assert.equal(res.osNote.textContent, "detected windows · installer");
});

test("Linux x64 offers the AppImage directly", async () => {
  const res = await runScenario({
    navigator: {
      platform: "Linux x86_64",
      userAgent: "Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/133.0",
    },
  });
  assert.equal(res.root.dataset.os, "linux");
  assert.equal(res.tabLinux.clicks, 1);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, FALLBACK_RELEASE + "Aorta-0.1.7-x86_64.AppImage");
    assert.equal(link.download, "");
  }
});

test("unsupported platform keeps default setup links", async () => {
  const res = await runScenario({ navigator: { platform: "Linux aarch64", userAgent: "Linux aarch64" } });
  assert.equal(res.root.dataset.os, "other");
  assert.equal(res.osNote.textContent, "pick windows, macos or linux below");
  assert.equal(res.tabMac.clicks, 0);
  assert.equal(res.tabWindows.clicks, 0);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, "#setup");
    assert.equal(link.target, "");
    assert.equal(link.rel, "");
    assert.equal(link.labelEl.textContent, "get aorta");
  }
  assertStaticReleaseIntact(res);
});

test("offline fetch failure keeps static links and sizes", async () => {
  const res = await runScenario({
    navigator: {
      platform: "Win32",
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    },
    fetchImpl: offlineFetch(),
  });
  assert.equal(res.fetchCalls.length, 1);
  assert.equal(res.fetchCalls[0].url, LATEST_API);
  assert.equal(res.fetchCalls[0].opts.referrerPolicy, "no-referrer");
  for (const link of res.downloadLinks) {
    assert.equal(link.href, STATIC_LINKS.exe);
    assert.match(link.title, /0\.1\.7/);
  }
  assertStaticReleaseIntact(res);
});

test("four-part releases update Linux downloads when all packages exist", async () => {
  const version = "0.1.7.1";
  const files = ["Aorta-0.1.7.1-x86_64.AppImage", "Aorta-0.1.7.1-linux-x86_64.tar.gz", "aorta_0.1.7.1_amd64.deb"];
  const res = await runScenario({
    navigator: { platform: "Linux x86_64" },
    fetchImpl: async () => makeResponse({ body: completeRelease(version, {
      extraAssets: files.map(name => ({ name, size: 1000 })),
    }) }),
  });
  for (const link of res.downloadLinks) assert.equal(link.href, RELEASE_PREFIX + "v" + version + "/" + files[0]);
});

test("non-OK GitHub response keeps static links and sizes", async () => {
  const res = await runScenario({
    navigator: { platform: "Linux x86_64", userAgent: "Mozilla/5.0 (X11; Linux x86_64)" },
    fetchImpl: async () => makeResponse({ ok: false, status: 403, body: {} }),
  });
  assertStaticReleaseIntact(res);
});

test("latest release updates macOS download links, titles, setup links, and sizes", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    },
    fetchImpl: async () =>
      makeResponse({
        body: completeRelease("0.2.3", { dmgSuffix: "-macos-arm64.dmg" }),
      }),
  });
  const base = RELEASE_PREFIX + "v0.2.3/";
  assert.equal(res.fetchCalls[0].url, LATEST_API);
  assert.equal(res.fetchCalls[0].opts.referrerPolicy, "no-referrer");
  assert.equal(res.osNote.textContent, NON_UNSIGNED_MAC_NOTE);
  assertMacHints(res, NON_UNSIGNED_MAC_HINTS);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, base + "Aorta-0.2.3-macos-arm64.dmg");
    assert.equal(link.title, NON_UNSIGNED_MAC_TITLE.replace("{version}", "0.2.3"));
    assert.doesNotMatch(link.title, /0\.1\.2/);
  }
  assert.equal(res.links.setupExe.href, base + "Aorta-Setup-0.2.3-x64.exe");
  assert.equal(res.links.setupZip.href, base + "Aorta-0.2.3-windows-x64.zip");
  assert.equal(res.links.setupDmg.href, base + "Aorta-0.2.3-macos-arm64.dmg");
  assert.equal(res.links.setupSource.href, base + "Aorta-0.2.3-source.zip");
  assert.equal(res.links.setupSumsWin.href, base + "SHA256SUMS.txt");
  assert.equal(res.links.setupSumsMac.href, base + "SHA256SUMS.txt");
  assert.equal(res.links.faqSums.href, base + "SHA256SUMS.txt");
  assert.equal(res.links.unrelatedLatest.href, "https://github.com/aarushvan/Aorta/releases/latest");
  assert.equal(res.links.unrelatedRepo.href, "https://github.com/aarushvan/Aorta");

  const expectedSizes = { exe: "7.00 MiB", zip: "6.00 MiB", dmg: "7.75 MiB" };
  for (const el of res.sizeEls) {
    assert.equal(el.textContent, expectedSizes[el.dataset.size]);
  }
});

test("latest release prefers non-unsigned DMG over unsigned DMG", async () => {
  const res = await runScenario({
    navigator: {
      platform: "Win32",
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    },
    fetchImpl: async () =>
      makeResponse({
        body: completeRelease("1.4.0", {
          dmgSuffix: "-macos-arm64-unsigned.dmg",
          extraAssets: [{ name: "Aorta-1.4.0-macos-arm64.dmg", size: 9437184 }],
        }),
      }),
  });
  const base = RELEASE_PREFIX + "v1.4.0/";
  for (const link of res.downloadLinks) {
    assert.equal(link.href, base + "Aorta-Setup-1.4.0-x64.exe");
    assert.match(link.title, /1\.4\.0/);
  }
  assert.equal(res.links.setupDmg.href, base + "Aorta-1.4.0-macos-arm64.dmg");
  assert.equal(res.links.setupDmg.href.includes("unsigned"), false);
  // Sizes follow the selected signed DMG (9.00 MiB), not the unsigned one (7.75 MiB).
  for (const el of res.sizeEls) {
    if (el.dataset.size === "dmg") assert.equal(el.textContent, "9.00 MiB");
  }
  assertMacHints(res, NON_UNSIGNED_MAC_HINTS);
});

test("non-unsigned DMG metadata updates macOS links, note, and hints without claiming notarization", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    },
    fetchImpl: async () =>
      makeResponse({
        body: completeRelease("1.4.0", {
          extraAssets: [{ name: "Aorta-1.4.0-macos-arm64.dmg", size: 9437184 }],
        }),
      }),
  });
  const base = RELEASE_PREFIX + "v1.4.0/";
  assert.equal(res.osNote.textContent, NON_UNSIGNED_MAC_NOTE);
  assertMacHints(res, NON_UNSIGNED_MAC_HINTS);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, base + "Aorta-1.4.0-macos-arm64.dmg");
    assert.equal(link.title, NON_UNSIGNED_MAC_TITLE.replace("{version}", "1.4.0"));
    assert.doesNotMatch(link.title, /ad-hoc|not notarized|unsigned/i);
  }
  assert.equal(res.links.setupDmg.href, base + "Aorta-1.4.0-macos-arm64.dmg");
});

test("unsigned-only DMG keeps ad-hoc signed metadata and hints", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    },
    fetchImpl: async () =>
      makeResponse({
        body: completeRelease("1.4.0", { dmgSuffix: "-macos-arm64-unsigned.dmg" }),
      }),
  });
  const base = RELEASE_PREFIX + "v1.4.0/";
  assert.equal(res.osNote.textContent, STATIC_MAC_NOTE);
  assertMacHints(res, STATIC_MAC_HINTS);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, base + "Aorta-1.4.0-macos-arm64-unsigned.dmg");
    assert.equal(link.title, UNSIGNED_MAC_TITLE.replace("{version}", "1.4.0"));
    assert.match(link.title, /ad-hoc signed, not notarized/);
    assert.doesNotMatch(link.title, /signed and notarized/);
  }
  assert.equal(res.links.setupDmg.href, base + "Aorta-1.4.0-macos-arm64-unsigned.dmg");
});

test("stale API releases never downgrade static links or metadata", async () => {
  for (const version of ["0.1.1", "0.1.0", "0.0.9"]) {
    const res = await runScenario({
      navigator: {
        platform: "MacIntel",
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      },
      fetchImpl: async () =>
        makeResponse({
          body: completeRelease(version, {
            extraAssets: [{ name: `Aorta-${version}-macos-arm64.dmg`, size: 9437184 }],
          }),
        }),
    });
    assertStaticReleaseIntact(res);
    assert.equal(res.links.setupDmg.href, STATIC_LINKS.dmg);
    assert.equal(res.osNote.textContent, STATIC_MAC_NOTE);
    for (const link of res.downloadLinks) {
      assert.equal(link.href, STATIC_LINKS.dmg);
      assert.equal(link.title, STATIC_MAC_TITLE);
    }
  }
});

test("equal-version API release keeps static links and metadata", async () => {
  for (const version of ["0.1.7"]) {
    const res = await runScenario({
      navigator: {
        platform: "MacIntel",
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      },
      fetchImpl: async () =>
        makeResponse({
          body: completeRelease(version, {
            extraAssets: [{ name: `Aorta-${version}-macos-arm64.dmg`, size: 9437184 }],
          }),
        }),
    });
    assertStaticReleaseIntact(res);
    assert.equal(res.links.setupDmg.href, STATIC_LINKS.dmg);
    for (const link of res.downloadLinks) {
      assert.equal(link.href, STATIC_LINKS.dmg);
      assert.equal(link.title, STATIC_MAC_TITLE);
    }
  }
});

test("version comparison is numeric for multi-digit release components", async () => {
  for (const version of ["0.1.10", "0.10.0", "1.0.0"]) {
    const res = await runScenario({
      navigator: { platform: "Linux x86_64", userAgent: "Linux" },
      fetchImpl: async () =>
        makeResponse({ body: completeRelease(version, { dmgSuffix: "-macos-arm64.dmg" }) }),
    });
    const base = RELEASE_PREFIX + "v" + version + "/";
    assert.equal(res.links.setupExe.href, base + `Aorta-Setup-${version}-x64.exe`);
    assert.equal(res.links.setupDmg.href, base + `Aorta-${version}-macos-arm64.dmg`);
  }
});

test("non-numeric or invalid asset sizes reject the whole release", async () => {
  const badSizes = ["8126464", null, undefined, NaN, Infinity, -1, 0, 1.5, "", {}, []];
  for (const bad of badSizes) {
    for (const target of ["exe", "zip", "dmg", "source", "sums"]) {
      const body = completeRelease("2.0.0", { dmgSuffix: "-macos-arm64.dmg" });
      const asset = body.assets.find((a) =>
        target === "exe" ? a.name.endsWith(".exe") :
        target === "zip" ? a.name.endsWith("-windows-x64.zip") :
        target === "dmg" ? a.name.endsWith(".dmg") :
        target === "source" ? a.name.endsWith("-source.zip") :
        a.name === "SHA256SUMS.txt");
      asset.size = bad;
      const res = await runScenario({
        navigator: { platform: "MacIntel", userAgent: "Macintosh" },
        fetchImpl: async () => makeResponse({ body }),
      });
      assertStaticReleaseIntact(res);
      assert.equal(res.links.setupDmg.href, STATIC_LINKS.dmg, `bad ${String(bad)} on ${target}`);
      assert.equal(res.osNote.textContent, STATIC_MAC_NOTE);
      for (const link of res.downloadLinks) {
        assert.equal(link.href, STATIC_LINKS.dmg);
        assert.equal(link.title, STATIC_MAC_TITLE);
      }
    }
  }
});

test("invalid sizes on unrelated or malformed assets reject the release", async () => {
  const body = completeRelease("2.0.0", {
    extraAssets: [
      { name: "Aorta-2.0.0-macos-arm64.dmg", size: 9437184 },
      { name: "notes.txt", size: "n/a" },
    ],
  });
  const res = await runScenario({
    navigator: { platform: "Win32", userAgent: "Windows NT 10.0" },
    fetchImpl: async () => makeResponse({ body }),
  });
  assertStaticReleaseIntact(res);
  for (const link of res.downloadLinks) assert.equal(link.href, STATIC_LINKS.exe);

  for (const malformed of [null, {}, { name: 42, size: 10 }, { name: "", size: 10 }]) {
    const body2 = completeRelease("2.0.0");
    body2.assets.push(malformed);
    const res2 = await runScenario({
      navigator: { platform: "Win32", userAgent: "Windows NT 10.0" },
      fetchImpl: async () => makeResponse({ body: body2 }),
    });
    assertStaticReleaseIntact(res2);
  }
});

test("incomplete release: missing required asset keeps static links and sizes", async () => {
  const required = [
    "Aorta-Setup-0.2.0-x64.exe",
    "Aorta-0.2.0-windows-x64.zip",
    "Aorta-0.2.0-macos-arm64-unsigned.dmg",
    "Aorta-0.2.0-source.zip",
    "SHA256SUMS.txt",
  ];
  for (const missing of required) {
    const body = completeRelease("0.2.0");
    body.assets = body.assets.filter((a) => a.name !== missing);
    const res = await runScenario({
      navigator: { platform: "MacIntel", userAgent: "Macintosh" },
      fetchImpl: async () => makeResponse({ body }),
    });
    assertStaticReleaseIntact(res);
    for (const link of res.downloadLinks) {
      assert.equal(link.href, STATIC_LINKS.dmg, `expected static dmg when missing ${missing}`);
    }
  }
});

test("incomplete release: zero-byte asset keeps static links and sizes", async () => {
  const body = completeRelease("0.2.0");
  body.assets.find((a) => a.name.endsWith(".zip")).size = 0;
  const res = await runScenario({
    navigator: { platform: "Win32", userAgent: "Windows NT 10.0" },
    fetchImpl: async () => makeResponse({ body }),
  });
  assertStaticReleaseIntact(res);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, STATIC_LINKS.exe);
  }
});

test("incomplete release: invalid tag_name keeps static links and sizes", async () => {
  for (const tag_name of ["v0.2.0-beta.1", "0.2.0", "", null]) {
    const body = completeRelease("0.2.0");
    body.tag_name = tag_name;
    const res = await runScenario({
      navigator: { platform: "Linux x86_64", userAgent: "Linux" },
      fetchImpl: async () => makeResponse({ body }),
    });
    assertStaticReleaseIntact(res);
  }
});

test("incomplete release: missing assets array or malformed JSON keeps static links", async () => {
  const resMissing = await runScenario({
    navigator: { platform: "Linux x86_64", userAgent: "Linux" },
    fetchImpl: async () => makeResponse({ body: { tag_name: "v0.2.0" } }),
  });
  assertStaticReleaseIntact(resMissing);

  const resBadJson = await runScenario({
    navigator: { platform: "Linux x86_64", userAgent: "Linux" },
    fetchImpl: async () => makeResponse({ jsonError: new SyntaxError("Unexpected token") }),
  });
  assertStaticReleaseIntact(resBadJson);
});

test("Intel Mac prefers Universal DMG over arm64 when release provides one", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0",
      userAgentData: {
        platform: "macOS",
        async getHighEntropyValues() {
          return { architecture: "x86" };
        },
      },
    },
    fetchImpl: async () =>
      makeResponse({
        body: completeRelease("1.5.0", {
          extraAssets: [
            { name: "Aorta-1.5.0-macos-arm64.dmg", size: 8388608 },
            { name: "Aorta-1.5.0-macos-universal.dmg", size: 9437184 },
            { name: "Aorta-1.5.0-macos-universal-unsigned.dmg", size: 10485760 },
          ],
        }),
      }),
  });
  const base = RELEASE_PREFIX + "v1.5.0/";
  assert.equal(res.root.dataset.os, "mac");
  assert.equal(res.osNote.textContent, UNIVERSAL_MAC_NOTE);
  assertMacHints(res, NON_UNSIGNED_MAC_HINTS);
  assertMacCopy(res, true);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, base + "Aorta-1.5.0-macos-universal.dmg");
    assert.equal(link.title, UNIVERSAL_MAC_TITLE.replace("{version}", "1.5.0"));
    assert.doesNotMatch(link.title, /ad-hoc|not notarized|signed and notarized/i);
  }
  assert.equal(res.links.setupDmg.href, base + "Aorta-1.5.0-macos-universal.dmg");
  for (const el of res.sizeEls) {
    if (el.dataset.size === "dmg") assert.equal(el.textContent, "9.00 MiB");
  }
});

test("Universal-only release updates stale Apple-silicon-only copy and metadata", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15",
    },
    fetchImpl: async () =>
      makeResponse({
        body: completeRelease("1.5.0", { dmgSuffix: "-macos-universal.dmg" }),
      }),
  });
  const base = RELEASE_PREFIX + "v1.5.0/";
  assert.equal(res.osNote.textContent, UNIVERSAL_MAC_NOTE);
  assertMacHints(res, NON_UNSIGNED_MAC_HINTS);
  assertMacCopy(res, true);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, base + "Aorta-1.5.0-macos-universal.dmg");
    assert.equal(link.title, UNIVERSAL_MAC_TITLE.replace("{version}", "1.5.0"));
  }
  const allText = [...res.macCopyEls.map((el) => el.textContent), ...res.macMetaEls.map((el) => el.getAttribute("content"))].join(" ");
  assert.doesNotMatch(allText, /Apple silicon only|No Intel or Universal build|Not today|Windows and Apple silicon\.|Windows and Apple-silicon macOS/i);
});

test("Universal unsigned DMG keeps explicit ad-hoc and not-notarized warnings", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0",
      userAgentData: {
        platform: "macOS",
        async getHighEntropyValues() {
          return { architecture: "x86" };
        },
      },
    },
    fetchImpl: async () =>
      makeResponse({
        body: completeRelease("1.5.0", {
          extraAssets: [
            { name: "Aorta-1.5.0-macos-universal-unsigned.dmg", size: 10485760 },
          ],
        }),
      }),
  });
  const base = RELEASE_PREFIX + "v1.5.0/";
  assert.equal(res.osNote.textContent, UNIVERSAL_UNSIGNED_MAC_NOTE);
  assertMacHints(res, UNIVERSAL_UNSIGNED_MAC_HINTS);
  assertMacCopy(res, true);
  for (const link of res.downloadLinks) {
    assert.equal(link.href, base + "Aorta-1.5.0-macos-universal-unsigned.dmg");
    assert.equal(link.title, UNIVERSAL_UNSIGNED_MAC_TITLE.replace("{version}", "1.5.0"));
    assert.match(link.title, /ad-hoc signed, not notarized/);
    assert.doesNotMatch(link.title, /signed and notarized|trusted/i);
  }
  for (const el of res.sizeEls) {
    if (el.dataset.size === "dmg") assert.equal(el.textContent, "10.00 MiB");
  }
});

test("Intel Mac without a Universal DMG still flags Apple silicon and keeps static copy", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0",
      userAgentData: {
        platform: "macOS",
        async getHighEntropyValues() {
          return { architecture: "x86" };
        },
      },
    },
    fetchImpl: async () =>
      makeResponse({
        body: completeRelease("1.6.0", {
          extraAssets: [{ name: "Aorta-1.6.0-macos-arm64.dmg", size: 9437184 }],
        }),
      }),
  });
  const base = RELEASE_PREFIX + "v1.6.0/";
  assert.equal(res.osNote.textContent, "intel mac · needs apple silicon");
  assertMacCopy(res, false);
  assert.equal(res.links.setupDmg.href, base + "Aorta-1.6.0-macos-arm64.dmg");
  for (const link of res.downloadLinks) {
    assert.equal(link.href, base + "Aorta-1.6.0-macos-arm64.dmg");
    assert.equal(link.title, NON_UNSIGNED_MAC_TITLE.replace("{version}", "1.6.0"));
  }
});

test("stale Universal releases never change static links, copy, or metadata", async () => {
  const res = await runScenario({
    navigator: {
      platform: "MacIntel",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      userAgentData: {
        platform: "macOS",
        async getHighEntropyValues() {
          return { architecture: "x86" };
        },
      },
    },
    fetchImpl: async () =>
      makeResponse({
        body: completeRelease("0.1.2", { dmgSuffix: "-macos-universal.dmg" }),
      }),
  });
  assertStaticReleaseIntact(res);
  assert.equal(res.links.setupDmg.href, STATIC_LINKS.dmg);
  assert.equal(res.osNote.textContent, "intel mac · needs apple silicon");
});

const unhandled = [];
process.on("unhandledRejection", (err) => unhandled.push(err));

let failed = 0;
for (const { name, fn } of tests) {
  try {
    await fn();
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name}`);
    console.error(`  ${err.stack || err}`);
  }
}

await flushMicrotasks();
if (unhandled.length > 0) {
  failed += unhandled.length;
  for (const err of unhandled) {
    console.error(`FAIL: unhandledRejection: ${err.stack || err}`);
  }
}

if (failed > 0) {
  console.error(`\n${failed} failure(s) out of ${tests.length} test(s).`);
  process.exit(1);
}

console.log(`OK: ${tests.length} download.js checks passed (${scriptPath}).`);
