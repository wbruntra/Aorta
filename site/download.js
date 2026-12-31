/* Aorta — OS-aware download buttons.
 * Windows -> installer EXE, macOS -> DMG (Apple silicon, or Universal when the
 * release provides one; macOS 15+). Linux x86_64 -> AppImage. Other platforms keep the
 * default "get aorta" -> #setup links.
 * Any Mac gets a DMG; Intel Macs prefer a Universal DMG when available. Without
 * a Universal DMG they are flagged when the browser exposes User-Agent Client
 * Hints, otherwise the note names the Apple silicon requirement.
 * Filenames never prove signing or notarization: -unsigned DMGs keep explicit
 * ad-hoc/not-notarized warnings, and other DMGs say signing/notarization is not
 * confirmed. A newer API release replaces the static metadata and, when it
 * provides a Universal DMG, stale Apple-silicon-only page copy. Older, equal, or
 * malformed API releases are ignored.
 */
(() => {
  const FALLBACK_VERSION = '0.1.7';
  const ASSETS = 'https://github.com/aarushvan/Aorta/releases/download/v' + FALLBACK_VERSION + '/';

  function dmgMetadata(version, filename) {
    const unsigned = /-unsigned\.dmg$/.test(filename);
    const universal = /-macos-universal(?:-unsigned)?\.dmg$/.test(filename);
    const arch = universal ? 'on Apple silicon and Intel' : 'on Apple silicon';
    const kind = universal ? 'universal' : 'apple silicon';
    if (unsigned) {
      return {
        unsigned: true,
        universal,
        title: 'Aorta ' + version + ' DMG preview for macOS 15+ ' + arch + ' (ad-hoc signed, not notarized)',
        note: 'detected macos · ' + kind + ' dmg · ad-hoc signed, not notarized',
        panel: 'This preview is ad-hoc signed and not notarized, so macOS may block the first launch.',
        foot: 'Ad-hoc signed, not notarized yet.',
        req: 'ad-hoc signed, not notarized',
        faq: 'The preview is ad-hoc signed and not notarized, so the first launch may be blocked: try opening Aorta, then approve it in System Settings → Privacy & Security → Open Anyway, or run xattr -dr com.apple.quarantine /Applications/Aorta.app in Terminal.',
      };
    }
    // A missing "-unsigned" suffix is not proof of signing, notarization, or
    // trust. Keep the wording conservative unless the release proves otherwise.
    return {
      unsigned: false,
      universal,
      title: 'Aorta ' + version + ' DMG for macOS 15+ ' + arch + ' (signing and notarization not confirmed)',
      note: 'detected macos · ' + kind + ' dmg · signing and notarization not confirmed',
      panel: 'This DMG is not marked unsigned, but its filename does not confirm signing or notarization, so macOS may still block the first launch.',
      foot: 'Signing and notarization not confirmed from the filename.',
      req: 'signing and notarization not confirmed',
      faq: 'The filename does not confirm signing or notarization, so the first launch may still be blocked: try opening Aorta, then approve it in System Settings → Privacy & Security → Open Anyway, or run xattr -dr com.apple.quarantine /Applications/Aorta.app in Terminal. You can still verify the download against the checksum file above.',
    };
  }

  function copyFor(universal) {
    if (!universal) return null;
    return {
      copy: {
        hero: 'A native editor for Windows, Apple silicon and Intel Macs. Bring your VS Code shortcuts, settings and themes.',
        prebuilt: 'Prebuilt downloads for Windows x64, Apple silicon and Intel Macs are ready.',
        panelHead: 'macOS 15+ on Apple silicon and Intel.',
        req: 'macOS 15 (Sequoia) or later, with a Universal DMG for Apple silicon and Intel Macs.',
        faqHead: 'macOS 15+ on Apple silicon and Intel:',
        intelFaq: 'Yes, when the release includes the Universal DMG: it runs on both Apple silicon and Intel Macs. Linux x86_64 preview builds (AppImage, .deb, .tar.gz) are live in v0.1.7.',
      },
      meta: {
        description: 'Aorta is a tiny native code editor for Windows, Apple-silicon and Intel macOS, written in Blood. VS Code shortcuts, themes and settings. No Electron, webview or JavaScript runtime.',
        'og-description': 'A tiny native code editor for Windows, Apple-silicon and Intel macOS with VS Code shortcuts, themes and settings. No Electron, webview or JavaScript runtime.',
        'twitter-description': 'A tiny native code editor for Windows, Apple-silicon and Intel macOS with VS Code shortcuts, themes and settings. No Electron, webview or JavaScript runtime.',
      },
    };
  }

  const STATIC_DMG = 'Aorta-' + FALLBACK_VERSION + '-macos-arm64-unsigned.dmg';
  const STATIC_MAC = dmgMetadata(FALLBACK_VERSION, STATIC_DMG);

  const PLATFORMS = {
    windows: {
      id: 'windows',
      label: 'download for Windows',
      title: 'Aorta ' + FALLBACK_VERSION + ' installer for Windows 10+ x64 (unsigned preview)',
      href: ASSETS + 'Aorta-Setup-' + FALLBACK_VERSION + '-x64.exe',
      tab: 'tab-windows',
      note: 'detected windows · installer',
    },
    linux: {
      id: 'linux', label: 'download for Linux', tab: 'tab-linux',
      title: 'Aorta ' + FALLBACK_VERSION + ' AppImage for Linux x86_64',
      href: ASSETS + 'Aorta-' + FALLBACK_VERSION + '-x86_64.AppImage',
      note: 'detected linux · x86_64 AppImage',
    },
    mac: {
      id: 'mac',
      label: 'download for macOS',
      title: STATIC_MAC.title,
      href: ASSETS + STATIC_DMG,
      tab: 'tab-mac',
      note: STATIC_MAC.note,
    },
  };

  function detect() {
    const nav = window.navigator || {};
    const ua = String(nav.userAgent || '').toLowerCase();
    const hints = nav.userAgentData;
    const platform = String((hints && hints.platform) || nav.platform || '').toLowerCase();
    const touch = (nav.maxTouchPoints || 0) > 1;
    // iPadOS requests the desktop site as "MacIntel"; it is not a Mac download target.
    const isIPad = /ipad|iphone|ipod/.test(ua) || (platform.includes('mac') && touch);

    if (/windows|win32|win64|wow64/.test(platform) || /windows nt/.test(ua)) return PLATFORMS.windows;
    if (!isIPad && (platform.includes('mac') || /macintosh|mac os x/.test(ua))) return PLATFORMS.mac;
    if (!/android|cros/.test(ua) && /linux (x86_64|amd64)/.test(platform + ' ' + ua)) return PLATFORMS.linux;
    return null;
  }

  const os = detect();
  const root = document.documentElement;
  const note = document.getElementById('os-note');

  // Remember the static Apple-silicon copy so a later non-Universal selection
  // can restore it instead of leaving Universal text behind.
  const copyEls = Array.from(document.querySelectorAll('[data-mac-copy]')).map((el) => ({
    el,
    key: el.dataset.macCopy,
    text: el.textContent,
  }));
  const metaEls = Array.from(document.querySelectorAll('meta[data-mac-meta]')).map((el) => ({
    el,
    key: el.dataset.macMeta,
    content: el.getAttribute('content'),
  }));

  function setMacCopy(universal) {
    const next = copyFor(universal);
    for (const { el, key, text } of copyEls) {
      const value = next ? next.copy[key] : text;
      if (value) el.textContent = value;
    }
    for (const { el, key, content } of metaEls) {
      const value = next ? next.meta[key] : content;
      if (value) el.setAttribute('content', value);
    }
  }

  function setMacNote(meta) {
    if (os !== PLATFORMS.mac || !note) return;
    if (cpuArch === 'x86' && !meta.universal) {
      note.textContent = 'intel mac · needs apple silicon';
    } else {
      note.textContent = meta.note;
    }
  }

  function setMacSigningMetadata(meta) {
    document.querySelectorAll('[data-mac-signing]').forEach((el) => {
      const text = meta[el.dataset.macSigning];
      if (text) el.textContent = text;
    });
    setMacCopy(meta.universal);
    setMacNote(meta);
  }

  let cpuArch = null;
  let currentRelease = null;

  function dmgCandidates(v, arch) {
    if (arch === 'x86') {
      return [
        'Aorta-' + v + '-macos-universal.dmg',
        'Aorta-' + v + '-macos-universal-unsigned.dmg',
        'Aorta-' + v + '-macos-arm64.dmg',
        'Aorta-' + v + '-macos.dmg',
        'Aorta-' + v + '-macos-arm64-unsigned.dmg',
      ];
    }
    return [
      'Aorta-' + v + '-macos-arm64.dmg',
      'Aorta-' + v + '-macos.dmg',
      'Aorta-' + v + '-macos-universal.dmg',
      'Aorta-' + v + '-macos-arm64-unsigned.dmg',
      'Aorta-' + v + '-macos-universal-unsigned.dmg',
    ];
  }

  function applyRelease({ tag, version, files }) {
    const v = tag.slice(1);
    const dmgName = dmgCandidates(v, cpuArch).find((name) => files.has(name));
    const names = {
      exe: 'Aorta-Setup-' + v + '-x64.exe',
      zip: 'Aorta-' + v + '-windows-x64.zip',
      dmg: dmgName,
      source: 'Aorta-' + v + '-source.zip',
      sums: 'SHA256SUMS.txt',
    };
    if (!Object.values(names).every((name) => name && files.get(name) > 0)) {
      // A Universal-only release must still work for arm visitors, but an
      // Intel visitor only gains the Universal option when that DMG exists.
      return;
    }

    const linux = { appimage: 'Aorta-' + v + '-x86_64.AppImage', deb: 'aorta_' + v + '_amd64.deb', tar: 'Aorta-' + v + '-linux-x86_64.tar.gz' };
    if (Object.values(linux).every(name => files.has(name))) Object.assign(names, linux);
    const meta = dmgMetadata(v, names.dmg);
    const prefix = 'https://github.com/aarushvan/Aorta/releases/download/';
    document.querySelectorAll('a[href^="' + prefix + '"]').forEach((link) => {
      const old = link.href.split('/').pop();
      const key = old.endsWith('.exe') ? 'exe' : old.endsWith('.dmg') ? 'dmg' :
        old.endsWith('-windows-x64.zip') ? 'zip' : old.endsWith('-source.zip') ? 'source' :
        old.endsWith('.AppImage') ? 'appimage' : old.endsWith('.deb') ? 'deb' :
        old.endsWith('-linux-x86_64.tar.gz') ? 'tar' : old === names.sums ? 'sums' : null;
      if (!key || !names[key]) return;
      link.href = prefix + tag + '/' + names[key];
      if (link.title) {
        link.title = key === 'dmg'
          ? meta.title
          : link.title.replace(/\b\d+\.\d+\.\d+(?:\.\d+)?\b/, v);
      }
    });
    document.querySelectorAll('[data-size]').forEach((el) => {
      const size = files.get(names[el.dataset.size]);
      if (!size) return;
      el.textContent = (size / 1048576).toFixed(2) + ' MiB';
    });
    setMacSigningMetadata(meta);
  }

  if (!os) {
    root.dataset.os = 'other';
    if (note) note.textContent = 'pick windows, macos or linux below';
  } else {
    root.dataset.os = os.id;

    document.querySelectorAll('[data-download]').forEach((link) => {
      link.href = os.href;
      link.download = '';
      link.rel = 'noopener';
      link.title = os.title;
      const label = link.querySelector('.btn-label');
      if (label) label.textContent = os.label;
    });

    // Point the setup tabs at the detected platform without changing page scroll.
    const tab = document.getElementById(os.tab);
    if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click();

    if (note) note.textContent = os.note;

    // Chromium exposes the CPU architecture through UA Client Hints; Safari and
    // Firefox fall back to the generic note above. Intel Macs prefer a Universal
    // DMG when the release has one and otherwise get an Apple silicon warning.
    const hints = navigator.userAgentData;
    if (os === PLATFORMS.mac && hints && typeof hints.getHighEntropyValues === 'function') {
      hints.getHighEntropyValues(['architecture']).then((values) => {
        if (values && values.architecture === 'x86') {
          cpuArch = 'x86';
          if (currentRelease) {
            applyRelease(currentRelease);
          } else if (note) {
            note.textContent = 'intel mac · needs apple silicon';
          }
        }
      }).catch(() => {});
    }
  }

  function parseVersion(tag) {
    const match = /^v(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$/.exec(tag || '');
    if (!match) return null;
    const parts = match.slice(1).map(part => Number(part ?? 0));
    return parts.every(Number.isSafeInteger) ? parts : null;
  }

  function isNewer(a, b) {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return a[i] > b[i];
    }
    return false;
  }

  function validSize(size) {
    return Number.isSafeInteger(size) && size > 0;
  }

  // Retain the working static release if GitHub is unreachable, a release is
  // incomplete or malformed, or the API returns a release at or below the
  // static version (for example a stale cache or an older pinned tag).
  (async () => {
    try {
      const response = await fetch('https://api.github.com/repos/aarushvan/Aorta/releases/latest', {referrerPolicy: 'no-referrer'});
      if (!response.ok) return;
      const {tag_name: tag, assets} = await response.json();
      const version = parseVersion(tag);
      if (!version || !isNewer(version, parseVersion('v' + FALLBACK_VERSION))) return;
      if (!Array.isArray(assets)) return;

      const files = new Map();
      for (const asset of assets) {
        if (!asset || typeof asset.name !== 'string' || !asset.name || !validSize(asset.size)) return;
        files.set(asset.name, asset.size);
      }

      const v = tag.slice(1);
      const required = {
        exe: 'Aorta-Setup-' + v + '-x64.exe',
        zip: 'Aorta-' + v + '-windows-x64.zip',
        source: 'Aorta-' + v + '-source.zip',
        sums: 'SHA256SUMS.txt',
      };
      if (!Object.values(required).every((name) => files.get(name) > 0)) return;
      // Require at least one supported DMG; dmgCandidates also handles the
      // architecture-specific choice when the release is applied.
      const anyDmg = dmgCandidates(v, 'arm').find((name) => files.has(name)) ||
        dmgCandidates(v, 'x86').find((name) => files.has(name));
      if (!anyDmg) return;

      currentRelease = { tag, version, files };
      applyRelease(currentRelease);
    } catch { /* Offline and rate-limited visitors keep the HTML links. */ }
  })();
})();
