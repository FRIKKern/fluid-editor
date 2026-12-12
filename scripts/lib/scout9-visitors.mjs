// Scout 9 (main fe889952; ours, not read on the oracle): what a visitor meets on a published page, at 1440 by 900 and 390 by
// 844, by real Tab presses. t11-check runs socialRows and headingLinkRows, standin-check runs emptyAudioRows.
//  - Social Links: each link reads its service, 'Instagram (opens in a new tab)' (was 'instagram-unauth (opens in a new tab)',
//    the oracle's class name), on the page and in the footer; each panel row's button names its service (was 'Navigate to
//    /squarespace' three times).
//  - The headings' '#' (Copy link): 24 by 24 or more (WCAG 2.5.8; were 16 to 22 wide), 3:1 or more against their background
//    at rest on a touch screen and with the focus (WCAG 1.4.11; .4 read 2.3:1), on a light and a dark section; inside the window,
//    over no other control, no heading taller for them (J13, Y5; #2104 hangs one left at 390, which stays).
//  - An Audio with no file publishes no player and no Tab stop (was a greyed player named 'Audio'); the canvas keeps it.
import { evalJs, goto, viewport, pause, browser } from './cmux.mjs';
import { BASE } from './base.mjs';

const WIDTHS = [[1440, 900], [390, 844]];

// js evaluated on the page with touch emulated (hover: none, as a phone), on a connection of its own: the emulation ends
// with it. cdp-run's media op can't set hover.
async function underTouch(S, js) {
  const port = Number(String(S).split(':')[1]);
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page' && t.url.startsWith(BASE));
  const ws = new WebSocket(page.webSocketDebuggerUrl), wait = new Map();
  let id = 0;
  ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); wait.delete(d.id); };
  await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; wait.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  try {
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await pause(300);
    const v = await send('Runtime.evaluate', { expression: js, returnByValue: true });
    return JSON.parse(v.result?.result?.value ?? 'null');
  } finally {
    await send('Emulation.setTouchEmulationEnabled', { enabled: false });
    ws.close();
  }
}
const at = (row, cols = [2, 8]) => ({ desktop: { area: [row, cols[0], row + 3, cols[1]], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [row, 2, row + 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } });

// Saves fe.model with these sections' blocks (index: { theme, blocks }) and opens page.html?saved; returns what the editor drew.
async function publish(S, w, h, sections, canvasJs = 'null') {
  viewport(S, w, h);
  goto(S, `${BASE}/index.html`); await pause(1800);
  const canvas = evalJs(S, `(async () => { localStorage.clear(); const m = JSON.parse(JSON.stringify(fe.model)); const want = ${JSON.stringify(sections)};
    for (const [i, s] of Object.entries(want)) { const t = m.sections[i]; if (!t) return JSON.stringify({ error: 'no section ' + i }); t.rows = { desktop: 16, mobile: 24 }; t.blocks = s.blocks; if (s.theme) t.theme = s.theme; }
    fe.load(m); await new Promise((r) => setTimeout(r, 400)); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m));
    const d = document.getElementById('site-frame').contentDocument; return JSON.stringify(${canvasJs}); })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  return canvas;
}

// Focus el (a selector, programmatic), then n real Tab presses; the focused element's name after each.
async function tabsFrom(S, sel, n) {
  const on = evalJs(S, `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return 'false'; e.scrollIntoView({ block: 'center' }); e.focus(); return JSON.stringify(document.activeElement === e); })()`);
  const names = [];
  for (let k = 0; k < n; k++) {
    browser(S, 'press', 'Tab'); await pause(150);
    names.push(evalJs(S, `(() => { const e = document.activeElement; return JSON.stringify({ block: e?.closest('[id^="block-"]')?.id || null, cls: e?.className?.baseVal ?? e?.className ?? '', name: e?.getAttribute('aria-label') || e?.textContent.trim() || e?.tagName }); })()`));
  }
  return { on, names };
}

export async function socialRows({ S, add }) {
  const blocks = [{ id: 'svb1', type: 'button', label: 'Before', href: '#before', layout: at(1) }, { id: 'svs1', type: 'social', layout: at(5) }];
  const seen = {};
  for (const [w, h] of WIDTHS) {
    await publish(S, w, h, { 1: { blocks } });
    const t = await tabsFrom(S, '#block-svb1 a', 3);
    const all = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('.sqs-svg-icon--list a')].map((a) => a.getAttribute('aria-label'))))()`);
    seen[w] = { tabs: t, all };
  }
  const want = 'Instagram (opens in a new tab),Facebook (opens in a new tab),Twitter (opens in a new tab)';
  add('scout9 Social Links published at 1440 and 390: Tab reads each link by its service, none by its class name',
    WIDTHS.every(([w]) => { const x = seen[w]; return x.tabs.on && x.tabs.names.every((n) => n.block === 'block-svs1') && x.tabs.names.map((n) => n.name).join() === want
      && x.all.length >= 3 && x.all.every((l) => !/-unauth\b/.test(l)); }), JSON.stringify(seen));

  // The panel's rows: each row's button names its service, at 1440 and at 390, reached by Tab.
  const rows = {};
  for (const [w, h] of WIDTHS) {
    viewport(S, w, h);
    goto(S, `${BASE}/index.html`); await pause(1800);
    const opened = evalJs(S, `(async () => { localStorage.clear(); const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.blocks = ${JSON.stringify(blocks.slice(1))}; fe.load(m); await new Promise((r) => setTimeout(r, 400)); fe.select(s.id, 'svs1'); await new Promise((r) => setTimeout(r, 300)); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await new Promise((r) => setTimeout(r, 400));
      const p = document.getElementById('block-panel'); const go = [...p.querySelectorAll('.bp-soc-go')]; if (go[0]) go[0].focus(); return JSON.stringify({ shown: !p.hidden && !!p.getBoundingClientRect().width, names: go.map((g) => g.getAttribute('aria-label')), on: !!go[0] && document.activeElement === go[0] }); })()`);
    const reached = [];
    for (let k = 0; k < 8 && reached.length < 2; k++) {
      browser(S, 'press', 'Tab'); await pause(120);
      const n = evalJs(S, `(() => { const e = document.activeElement; return JSON.stringify(e?.classList.contains('bp-soc-go') ? e.getAttribute('aria-label') : null); })()`);
      if (n) reached.push(n);
    }
    rows[w] = { opened, reached };
  }
  const names = ['Edit Instagram link, /squarespace', 'Edit Facebook link, /squarespace', 'Edit Twitter link, /squarespace'];
  add('scout9 Social Links panel at 1440 and 390: each row\'s button names its service, reached by Tab, no two alike',
    WIDTHS.every(([w]) => { const x = rows[w]; return x.opened.shown && x.opened.on && x.opened.names.join() === names.join() && x.reached.join() === names.slice(1).join(); }), JSON.stringify(rows));
}

// Every '#' on the page: its box, opacity and contrast against the first painted background behind its heading.
const LINKS = `(() => {
  const rgb = (s) => (s.match(/[\\d.]+/g) || []).map(Number), lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  // What is painted under the '#': a section's background is a layer beside its content, not an ancestor of it.
  const bgOf = (b) => { const q = b.getBoundingClientRect(), x = Math.min(Math.max(q.left + q.width / 2, 0), innerWidth - 1), y = Math.min(Math.max(q.top + q.height / 2, 0), innerHeight - 1);
    for (const n of document.elementsFromPoint(x, y)) { if (n === b) continue; const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0) return c.slice(0, 3); } return [255, 255, 255]; };
  const edge = document.documentElement.clientWidth;
  const stops = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((e) => !e.classList.contains('fe-hlink') && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const all = [...document.querySelectorAll('.fe-hlink')].map((b) => {
    b.scrollIntoView({ block: 'center', behavior: 'instant' });
    const q = b.getBoundingClientRect(), h = b.closest('.fe-hlink-h'), cs = getComputedStyle(b), fg = rgb(cs.color), op = Number(cs.opacity) * (fg[3] ?? 1), bg = bgOf(b);
    const ink = fg.slice(0, 3).map((v, i) => v * op + bg[i] * (1 - op));
    const over = stops.filter((e) => !h.contains(e) && !e.contains(b)).filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && r.left < q.right - 0.5 && r.right > q.left + 0.5 && r.top < q.bottom - 0.5 && r.bottom > q.top + 0.5; });
    return { words: h.textContent.trim().slice(0, 24), tag: h.tagName, box: [q.left, q.top, q.width, q.height].map(Math.round), moved: b.classList.contains('fe-hlink-in'), pos: cs.position, op: Math.round(op * 100) / 100,
      ratio: Math.round(ratio(ink, bg) * 100) / 100, words_ratio: Math.round(ratio(fg.slice(0, 3), bg) * 100) / 100, over: over.map((e) => e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20) || e.tagName) };
  });
  const heads = [...document.querySelectorAll('.fe-hlink-h')], tall = () => heads.map((h) => Math.round(h.getBoundingClientRect().height));
  const withLinks = tall(), hide = document.createElement('style'); hide.textContent = '.fe-hlink{display:none!important}'; document.head.append(hide);
  const without = tall(); hide.remove();
  return JSON.stringify({ edge, hoverNone: matchMedia('(hover: none)').matches, all, grew: heads.filter((h, i) => withLinks[i] !== without[i]).map((h) => h.textContent.trim().slice(0, 24)) });
})()`;

export async function headingLinkRows({ S, add }) {
  // A small H4 on a light section and one on a dark section, besides the starter page's own headings.
  // Opening hours is grey on white, #767676, 4.5:1 for its words: the palette nearest the line a heading may keep.
  const sections = { 1: { theme: 'white', blocks: [{ id: 'svh1', type: 'text', html: '<h4 style="color:#767676">Opening hours</h4><p>Monday to Friday.</p>', layout: at(1, [2, 14]) }] },
    2: { theme: 'dark', blocks: [{ id: 'svh2', type: 'text', html: '<h4>Find us</h4><p>By the river.</p>', layout: at(1, [2, 14]) }] } };
  const seen = {};
  for (const [w, h] of WIDTHS) {
    await publish(S, w, h, sections);
    evalJs(S, `(() => { window.scrollTo(0, 0); return 1; })()`);
    // The '#' a visitor meets: at 390 one that hangs left of its heading (#2104), at 1440 the light section's H4. Focus what
    // comes before it in the page's order, then a real Tab.
    const pick = evalJs(S, `(() => { const ls = [...document.querySelectorAll('.fe-hlink')]; const b = ${w < 768 ? "ls.find((x) => x.classList.contains('fe-hlink-in')) || ls[0]" : "document.querySelector('#block-svh1 .fe-hlink')"}; if (!b) return JSON.stringify(null);
      const order = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((e) => e.getClientRects().length && !e.disabled && e.tabIndex >= 0);
      const i = order.indexOf(b); b.id ||= 'sv-pick'; const prev = order[i - 1]; if (prev) { prev.id ||= 'sv-prev'; } return JSON.stringify({ i, prev: prev ? '#' + CSS.escape(prev.id) : null, pick: '#' + CSS.escape(b.id), words: b.closest('.fe-hlink-h').textContent.trim().slice(0, 24) }); })()`);
    let focused = null;
    if (pick?.prev) {
      evalJs(S, `(() => { const e = document.querySelector(${JSON.stringify(pick.prev)}); e.scrollIntoView({ block: 'center' }); e.focus(); return 1; })()`);
      browser(S, 'press', 'Tab'); await pause(300);
      focused = evalJs(S, `(() => { const b = document.activeElement, q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, top = document.elementFromPoint(x, y);
        return JSON.stringify({ is: b.matches(${JSON.stringify(pick.pick)}), name: b.getAttribute('aria-label'), clear: top === b || b.contains(top) }); })()`);
    }
    // Read with the focus on it (its opacity is the focused one), then at rest; at 390 at rest as a touch screen reads it.
    const withFocus = evalJs(S, LINKS);
    evalJs(S, `(() => { document.activeElement?.blur(); return 1; })()`);
    const rest = w < 768 ? await underTouch(S, LINKS) : null;
    seen[w] = { pick, focused, withFocus, rest };
  }
  const fits = (r) => r.all.length > 0 && r.all.every((b) => b.box[2] >= 24 && b.box[3] >= 24 && b.pos === 'absolute' && b.box[0] >= 0 && b.box[0] + b.box[2] <= r.edge && !b.over.length) && r.grew.length === 0;
  const focusedLink = (x) => x.withFocus.all.find((b) => b.words === x.pick?.words);
  for (const [w] of WIDTHS) {
    const x = seen[w], f = x.focused && focusedLink(x);
    add(`scout9 headings' # at ${w}: each 24 by 24 or more, inside the window, over no other control, no heading taller for it`, fits(x.withFocus), JSON.stringify(x.withFocus));
    add(`scout9 headings' # at ${w}: reached by Tab, named, not covered, 3:1 or more against its background with the focus${w < 768 ? ' (one hung left of its heading)' : ''}`,
      !!f && x.focused.is && x.focused.clear && /^Copy link to /.test(x.focused.name) && f.ratio >= 3 && (w >= 768 || f.moved), JSON.stringify({ pick: x.pick, focused: x.focused, link: f }));
  }
  const r = seen[390].rest;
  add('scout9 headings\' # at 390 at rest on a touch screen: every one shown, 3:1 or more against its background, on the light and the dark section',
    !!r && r.hoverNone && fits(r) && r.all.every((b) => b.op > 0 && b.ratio >= 3) && ['Opening hours', 'Find us'].every((t) => r.all.some((b) => b.words === t)), JSON.stringify(r));
}

// An Audio with no file between two Buttons: a Tab from the first goes straight to the second, and the block's box is there
// with nothing in it; the canvas keeps the player for the author to fill in.
export async function emptyAudioRows({ S, add }) {
  const blocks = [{ id: 'eab1', type: 'button', label: 'Before', href: '#before', layout: at(1) }, { id: 'eau1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Audio', sp: { auTitle: 'Nothing yet' }, layout: at(5) }, { id: 'eab2', type: 'button', label: 'After', href: '#after', layout: at(9) }];
  const seen = {};
  for (const [w, h] of WIDTHS) {
    const canvas = await publish(S, w, h, { 1: { blocks } }, `{ player: !!d.getElementById('block-eau1')?.querySelector('.audio-player') }`);
    const box = evalJs(S, `(() => { const b = document.getElementById('block-eau1'), r = b?.getBoundingClientRect(); return JSON.stringify({ there: !!b, box: r ? [Math.round(r.width), Math.round(r.height)] : null, player: !!b?.querySelector('.audio-player'), stops: b ? b.querySelectorAll('a[href], button, input, [tabindex]').length : -1, words: b ? b.textContent.trim() : null }); })()`);
    const t = await tabsFrom(S, '#block-eab1 a', 1);
    seen[w] = { canvas, box, tabs: t };
  }
  add('scout9 Audio with no file, published at 1440 and 390: no player and no Tab stop; a Tab goes from the Button before to the one after; the canvas keeps its player',
    WIDTHS.every(([w]) => { const x = seen[w]; return x.canvas?.player && x.box.there && x.box.box[0] > 0 && x.box.box[1] > 0 && !x.box.player && x.box.stops === 0 && x.box.words === '' && x.tabs.on && x.tabs.names[0].block === 'block-eab2'; }),
    JSON.stringify(seen));
  viewport(S, 1600, 1400);
}
