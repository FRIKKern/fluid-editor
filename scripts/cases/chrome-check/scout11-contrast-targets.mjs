// Scout 11 on main 58ce356a, PR A (ours, not read on the oracle), as drawn:
// - contrast (WCAG 1.4.3), each colour against the first painted ground behind it, at 1440: the section's Add Section
//   words on their fill (was rgb(2, 122, 255), 4.01:1); the Block Editor's X and Y on Scale and Offset, and in Anchor's
//   Position popup (was rgb(148, 148, 148), 2.71:1); Edit Section's anchor "#" and Start from's hints on the focused row
//   (were #6f6f6f, 4.49:1); the open Site Styles card's name on its #cfcfcf (was #666, 3.69:1);
// - target size (WCAG 2.5.8), what a press reaches (elementFromPoint), at 1440: the Scale link keeps its drawn 14 x 14 and
//   the X box's Reset its 16 x 16, each pressed over 24 x 24 or more, the two never on the same spot;
//   and (scout 12 on main 776727c8, from #2129) a press inside the X or Y box, or on the Offset row under them, never
//   reaches the link: its 24 x 24 reached 10 px into each box and down over the Offset row, and a press 4 px inside X's
//   right edge turned it on;
// - the Pages menu's Rename and Remove on a made page's row, Remove and Cancel in its question, and Start from's Back
//   are 24 px tall or more (were 22), at 1440 and 390;
// - Saved, with 30 saved sections and one a 50-letter word, at 390 and 320: every tile inside the window (the word made
//   the right column 391 px wide, 15 of 30 tiles past the edge), and every name whole inside its tile.
import { BASE } from '../../lib/base.mjs';
import { placeholderRatio } from '../../lib/placeholder-contrast.mjs';

const MIN = 4.5;
const LONG = 'Onewordwithoutanyspacesatallthatrunsonandonforever';
// A colour against the first painted ground going up from the element.
const INK = `(e) => { if (!e) return null; const clear = (c) => !c || c === 'transparent' || /^rgba\\(.*,\\s*0\\)$/.test(c);
  let g = 'rgb(255, 255, 255)'; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; if (!clear(c)) { g = c; break; } }
  return { text: (e.textContent || '').trim().slice(0, 24), fg: getComputedStyle(e).color, bg: g }; }`;
// What a press reaches around an element: the reach from its middle in each direction (0.25 px steps), checked over the
// whole box every 2 px, and its drawn box.
const HIT = `(e) => { if (!e) return null; const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const on = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
  const reach = (dx, dy) => { let d = 0; while (d < 40 && on(cx + dx * (d + 0.25), cy + dy * (d + 0.25))) d += 0.25; return d; };
  const L = reach(-1, 0), R = reach(1, 0), T = reach(0, -1), B = reach(0, 1);
  let whole = true; for (let x = cx - L + 0.3; x < cx + R; x += 2) for (let y = cy - T + 0.3; y < cy + B; y += 2) if (!on(x, y)) whole = false;
  return { drawn: [r.width, r.height], hit: [L + R, T + B], box: [cx - L, cy - T, cx + R, cy + B].map((v) => Math.round(v * 4) / 4), whole }; }`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add, capture = () => {} }) => {
  const read = (js) => evalJs(S, js);
  const J = JSON.stringify;
  const ratio = (c) => (c ? placeholderRatio(c.fg, c.bg) : 0);
  const key = async (k, ms = 200) => { browser(S, 'press', k); await pause(ms); };
  const press = async (sel, ms = 300) => {
    const c = read(`(() => { const e = document.querySelector(${J(sel)}); if (!e) return 'null'; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return JSON.stringify([Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]); })()`);
    if (!c) return false;
    mouse(S, 'move', ...c); mouse(S, 'down', ...c, { buttons: 1 }); mouse(S, 'up', ...c); await pause(ms); return true;
  };
  const fresh = async (w, h, seed = '') => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    read(`(() => { localStorage.clear(); sessionStorage.clear(); ${seed} return 1; })()`);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    await pause(800);
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  // The section's controls by keys (chrome-keys.js), as addsec-narrow.mjs opens them.
  const chrome = async () => {
    read(`(() => { const f = document.querySelector('#site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block').focus(); return 1; })()`);
    await key('Alt+Shift+e', 300);
    try { waitFor(S, `(() => !!document.querySelector('#section-chrome [data-sc="add-section-below"]')?.offsetWidth)()`, 10); } catch {}
  };
  const tryWait = (js, s = 10) => { try { waitFor(S, js, s); return true; } catch { return false; } };

  // Contrast, at 1440.
  await fresh(1440, 900);
  await chrome();
  capture('1440-add-section');
  const addSection = read(`(() => JSON.stringify((${INK})(document.querySelector('#section-chrome [data-sc="add-section-below"]'))))()`);
  add('scout 11 contrast: the section\'s Add Section words read 4.5:1 or more on their fill', ratio(addSection) >= MIN, J({ ...addSection, ratio: ratio(addSection) }));

  browser(S, 'click', '#section-chrome [data-sc="edit"]');
  tryWait(`(() => !!document.querySelector('#section-panel .sp-anchor span')?.offsetWidth)()`);
  capture('1440-edit-section');
  const hash = read(`(() => JSON.stringify((${INK})(document.querySelector('#section-panel .sp-anchor span'))))()`);
  add('scout 11 contrast: Edit Section\'s anchor "#" reads 4.5:1 or more on its box', ratio(hash) >= MIN, J({ ...hash, ratio: ratio(hash) }));
  await key('Escape', 300);

  // The Block Editor on a shape (Design: Transforms' Scale and Offset, and Anchor's Position popup).
  read(`(() => { const layout = { area: [1, 2, 5, 8], z: 1, align: 'center', justify: 'center' }; const m = structuredClone(fe.model);
    m.sections[0].blocks = [{ id: 's11', type: 'shape', fill: '#d9d4ca', radius: '0', layout: { desktop: layout, mobile: layout } }]; fe.load(m); return 1; })()`);
  tryWait(`(() => !!document.querySelector('#site-frame').contentDocument.querySelector('[data-block-id="s11"]'))()`);
  browser(S, 'frame', '#site-frame');
  try { browser(S, 'dblclick', '[data-block-id="s11"]'); } finally { browser(S, 'frame', 'main'); }
  tryWait(`(() => !document.querySelector('#block-panel').hidden)()`);
  browser(S, 'click', '#block-panel [data-btab="Design"]'); await pause(400);
  const axes = read(`(() => JSON.stringify([...document.querySelectorAll('#block-panel .an-axis')].filter((e) => e.getClientRects().length).map((e) => { const c = (${INK})(e); return { ...c, field: e.closest('.bp-trow')?.querySelector('.sp-label')?.textContent || '' }; })))()`)
    .map((c) => ({ ...c, ratio: ratio(c) }));
  const sxo = axes.filter((c) => /^(Scale|Offset)$/.test(c.field));
  add('scout 11 contrast: the Block Editor\'s X and Y on Scale and Offset read 4.5:1 or more on their fields',
    sxo.length === 4 && sxo.every((c) => c.ratio >= MIN), J(axes));

  // The Scale link and the X box's Reset (shown with the X box focused off its default).
  read(`(() => { const l = document.querySelector('#block-panel .sc-link'); l?.closest('.bp-trow')?.scrollIntoView({ block: 'center' }); return 1; })()`); await pause(200);
  capture('1440-block-design');
  const link = read(`(() => JSON.stringify((${HIT})(document.querySelector('#block-panel .sc-link'))))()`);
  add('scout 11 targets: the Scale link keeps its drawn 14 x 14 and is pressed over 24 x 24 or more',
    !!link && link.drawn.join() === '14,14' && link.hit[0] >= 23.5 && link.hit[1] >= 23.5 && link.whole, J(link));
  // Every point of the X and Y boxes and of the Offset row, 1 px apart: none reaches the link. Then real presses where the
  // link's old 24 x 24 reached (X's right edge and Y's left, 4 px in, near their foot; the Offset row 3 px under its top,
  // under the pair's middle): the link stays as it was.
  const AREAS = `(() => { const l = document.querySelector('#block-panel .sc-link'), pair = l.closest('.bp-pair'), [x, y] = pair.querySelectorAll('.sc-box');
    const off = [...document.querySelectorAll('#block-panel .bp-trow')].find((r) => r.querySelector('.sp-label')?.textContent.trim() === 'Offset');
    const r4 = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; };
    const sweep = (e) => { if (!e) return null; const [L, T, R, B] = r4(e); let n = 0; for (let i = L + 0.5; i < R; i++) for (let j = T + 0.5; j < B; j++) { const t = document.elementFromPoint(i, j); if (t && l.contains(t)) n++; } return n; };
    return JSON.stringify({ x: r4(x), y: r4(y), off: off ? r4(off) : null, pair: r4(pair), inX: sweep(x), inY: sweep(y), inOffset: sweep(off), pressed: l.getAttribute('aria-pressed') }); })()`;
  const areas = read(AREAS);
  const presses = [];
  if (areas.off) {
    const spots = { 'X right edge': [areas.x[2] - 4, areas.x[3] - 4], 'Y left edge': [areas.y[0] + 4, areas.y[3] - 4], 'Offset row': [(areas.pair[0] + areas.pair[2]) / 2, areas.off[1] + 3] };
    for (const [name, [px, py]] of Object.entries(spots)) {
      const [cx, cy] = [Math.round(px), Math.round(py)];
      mouse(S, 'move', cx, cy); mouse(S, 'down', cx, cy, { buttons: 1 }); mouse(S, 'up', cx, cy); await pause(250);
      presses.push({ name, at: [cx, cy], pressed: read(`document.querySelector('#block-panel .sc-link').getAttribute('aria-pressed')`) });
    }
    read(`(() => { document.activeElement?.blur(); return 1; })()`); await pause(150);
  }
  add('scout 12 targets: a press inside the X or Y box, or on the Offset row, never reaches the Scale link',
    !!areas.off && areas.inX === 0 && areas.inY === 0 && areas.inOffset === 0 && presses.length === 3 && presses.every((q) => String(q.pressed) === String(areas.pressed)), J({ areas, presses }));
  const xIn = `document.querySelector('#block-panel .sc-link').closest('.bp-pair').querySelector('.sc-box input')`;
  read(`(() => { const i = ${xIn}; i.focus(); i.select(); return 1; })()`);
  await key('5', 100); await key('0', 100); await key('Enter', 300);
  // The panel draws the Reset from the kept value; the focus back in the X box shows it.
  read(`(() => { ${xIn}.focus(); return 1; })()`);
  await pause(250);
  capture('1440-reset-shown');
  const reset = read(`(() => { const i = ${xIn}, rs = i.closest('.sc-box').querySelector('.sc-reset'), l = document.querySelector('#block-panel .sc-link');
    const a = (${HIT})(rs), b = (${HIT})(l); const apart = !!a && !!b && (a.box[2] <= b.box[0] || b.box[2] <= a.box[0] || a.box[3] <= b.box[1] || b.box[3] <= a.box[1]);
    return JSON.stringify({ shown: getComputedStyle(rs).opacity === '1', focus: document.activeElement === i, value: i.value, reset: a, link: b, apart }); })()`);
  add('scout 11 targets: the X box\'s Reset keeps its drawn 16 x 16 and is pressed over 24 x 24 or more, never where the Scale link is',
    reset.shown && reset.focus && reset.reset?.drawn.join() === '16,16' && reset.reset.hit[0] >= 23.5 && reset.reset.hit[1] >= 23.5 && reset.reset.whole
      && reset.link?.hit[0] >= 23.5 && reset.link?.hit[1] >= 23.5 && reset.apart, J(reset));
  read(`(() => { document.activeElement?.blur(); return 1; })()`); await pause(150);

  // Anchor's Position popup: its X and Y.
  const anchorOpen = await press('#block-panel .bp-anchor', 400);
  capture('1440-anchor-pop');
  const anchorAxes = read(`(() => JSON.stringify([...document.querySelectorAll('.an-anchor-box .an-axis')].filter((e) => e.getClientRects().length).map((e) => (${INK})(e))))()`)
    .map((c) => ({ ...c, ratio: ratio(c) }));
  add('scout 11 contrast: X and Y in Anchor\'s Position popup read 4.5:1 or more on their fields',
    anchorOpen && anchorAxes.length === 2 && anchorAxes.every((c) => c.ratio >= MIN), J({ anchorOpen, anchorAxes }));
  await key('Escape', 200); await key('Escape', 200);

  // Site Styles: the Themes card open, its name on the open fill.
  await fresh(1440, 900);
  await press('#site-styles-toggle', 500);
  await press('#site-styles .ss-card[data-ss-pop="Themes"]', 500);
  capture('1440-ss-themes-open');
  const card = read(`(() => { const c = document.querySelector('#site-styles .ss-card[data-ss-pop="Themes"]'); return JSON.stringify({ open: c?.getAttribute('aria-expanded'), ...(${INK})(c?.querySelector('.ss-name')) }); })()`);
  add('scout 11 contrast: an open Site Styles card\'s name reads 4.5:1 or more on its open fill', card.open === 'true' && ratio(card) >= MIN, J({ ...card, ratio: ratio(card) }));

  // Pages: Start from's hints and Back, a made page's Rename and Remove, its question's Remove and Cancel.
  const MADE = [{ name: 'scout-eleven', title: 'Scout eleven' }];
  const seed = `const model = { version: 1, title: '', header: null, sections: [{ id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 4, mobile: 4 }, blocks: [] }] };
    for (const p of ${J(MADE)}) localStorage.setItem('fluid-editor:model:v2:' + p.name, JSON.stringify({ ...model, title: p.title }));
    localStorage.setItem('fluid-editor:pages:v1', ${J(J(MADE))});`;
  const SIZE = `(sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; })`;
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    await fresh(w, h, seed);
    await press('#pages-toggle', 400);
    await press('#page-list [data-new]', 400);
    // The hints on the focused row (the row's #f2f2f2).
    read(`(() => { document.querySelector('#page-list [data-starter="blank"]')?.focus(); return 1; })()`); await pause(150);
    const hint = w === 1440 ? read(`(() => JSON.stringify((${INK})(document.querySelector('#page-list [data-starter="blank"] .pl-hint'))))()`) : null;
    if (hint) add('scout 11 contrast: Start from\'s hint reads 4.5:1 or more on the focused row', ratio(hint) >= MIN, J({ ...hint, ratio: ratio(hint) }));
    capture(`${w}-start-from`);
    const back = read(`(() => JSON.stringify((${SIZE})('#page-list .pl-back')))()`);
    await press('#page-list [data-back-pages]', 300);
    // The made page's row, hovered so its buttons show.
    const at = read(`(() => { const r = document.querySelector('#page-list [data-page="scout-eleven"]'); if (!r) return 'null'; r.scrollIntoView({ block: 'nearest' }); const q = r.getBoundingClientRect(); return JSON.stringify([Math.round(q.left + 20), Math.round(q.top + q.height / 2)]); })()`);
    if (at) { mouse(S, 'move', ...at); await pause(250); }
    capture(`${w}-made-row`);
    const row = read(`(() => JSON.stringify((${SIZE})('#page-list [data-page="scout-eleven"] .pl-remove')))()`);
    await press('#page-list [data-page="scout-eleven"] [data-remove]', 300);
    capture(`${w}-remove-ask`);
    const ask = read(`(() => JSON.stringify((${SIZE})('#page-list [data-remove-yes], #page-list [data-remove-no]')))()`);
    const all = [...back, ...row, ...ask];
    add(`scout 11 targets ${w}: Pages' Back, Rename, Remove and Cancel are 24 px tall and wide or more`,
      back.length === 1 && row.length === 2 && ask.length === 2 && all.every(([, bw, bh]) => bw >= 24 && bh >= 24), J({ back, row, ask }));
    await key('Escape', 200); await key('Escape', 200);
  }

  // Saved with 30 sections, one a 50-letter word, at 390 and 320.
  const saved = `const s = structuredClone(fe.model.sections[1] || fe.model.sections[0]); const list = [];
    for (let i = 0; i < 30; i++) list.push({ id: 'sv' + i, name: i === 5 ? ${J(LONG)} : i % 7 === 3 ? 'A very long saved section name for the spring campaign landing page hero ' + i : 'Saved ' + i, section: s });
    localStorage.setItem('fe-saved-sections', JSON.stringify(list));`;
  for (const [w, h] of [[390, 844], [320, 640]]) {
    await fresh(w, h);
    read(`(() => { ${saved} return 1; })()`);
    await chrome();
    read(`document.querySelector('#section-chrome [data-sc="add-section-below"]').focus()`);
    await key('Enter', 400);
    tryWait(`(() => !document.querySelector('#add-section-panel').hidden)()`);
    await press('#add-section-panel [data-as-cat="Saved"]', 500);
    capture(`${w}-saved-30`);
    const tiles = read(`(() => { const W = document.documentElement.clientWidth, t = [...document.querySelectorAll('#add-section-panel .as-saved-tile')];
      const out = t.filter((x) => { const r = x.getBoundingClientRect(); return r.left < -0.5 || r.right > W + 0.5; }).length;
      const cut = t.map((x) => { const n = x.querySelector('.as-saved-add strong'), T = x.getBoundingClientRect(), N = n?.getBoundingClientRect();
        return !n || n.scrollWidth > n.clientWidth + 1 || N.left < T.left - 0.5 || N.right > T.right + 0.5 || N.top < T.top - 0.5 || N.bottom > T.bottom + 0.5 ? n?.textContent : null; }).filter((x) => x !== null);
      const long = t.find((x) => x.querySelector('strong')?.textContent === ${J(LONG)}), lr = long?.getBoundingClientRect();
      return JSON.stringify({ tiles: t.length, out, cut, long: lr ? [Math.round(lr.left), Math.round(lr.right)] : null, W }); })()`);
    add(`scout 11 fit ${w}: Saved with a 50-letter name keeps every tile inside the window and every name whole in its tile`,
      tiles.tiles === 30 && tiles.out === 0 && !tiles.cut.length && !!tiles.long, J(tiles));
  }
  // Scout 15 on main ee8519e0 (slice 4; ours): the off choices of the Edit panels' segment controls were #6f6f6f on the
  // track's #f2f2f2, 4.49:1. New Image, Embed, Social Links and Accordion blocks at 1440, each panel's every tab: each off
  // choice reads 4.5:1 or more on its track, Image's Fill and Shape and Embed's Code Snippet among them.
  await fresh(1440, 900);
  const segIds = read(`(() => { const out = {}; for (const k of ['Image', 'Embed', 'Social Links', 'Accordion']) { const sid = fe.addSection(); fe.addBlock(sid, k, true);
    const b = fe.model.sections.find((x) => x.id === sid)?.blocks.at(-1); out[k] = b ? [sid, b.id] : null; } return JSON.stringify(out); })()`);
  const offs = [];
  for (const [kind, id] of Object.entries(segIds)) {
    if (!id) continue;
    const seen = read(`(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)), p = document.getElementById('block-panel'), ink = ${INK};
      if (!p.hidden) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(200); }
      fe.select(${J(id[0])}, ${J(id[1])}); await wait(300);
      document.getElementById('site-frame').contentDocument.querySelector('[data-block-id="${id[1]}"]')?.scrollIntoView({ block: 'center' }); await wait(200);
      document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await wait(500);
      const out = [], tabs = [...p.querySelectorAll('[data-btab]')].map((x) => x.dataset.btab);
      for (const t of tabs.length ? tabs : ['']) {
        if (t) { p.querySelector('[data-btab="' + t + '"]').click(); await wait(300); }
        for (const m of p.querySelectorAll('.bp-mode:not(.is-on)')) if (m.getClientRects().length) out.push({ tab: t, ...ink(m), label: m.getAttribute('aria-label') || '' });
      }
      return JSON.stringify(out); })()`);
    for (const c of seen) offs.push({ kind, ...c, ratio: ratio(c) });
  }
  capture('1440-segments');
  const named = ['Fill', 'Shape', 'Code Snippet'].filter((n) => !offs.some((c) => c.text === n));
  add('scout 15 contrast: every off choice of the Edit panels\' segment controls (Image, Embed, Social Links, Accordion) reads 4.5:1 or more on its track',
    Object.values(segIds).every(Boolean) && offs.length >= 4 && !named.length && offs.every((c) => c.ratio >= MIN),
    `${offs.length} read, lowest ${offs.length ? Math.min(...offs.map((c) => c.ratio)).toFixed(2) : '-'}; missing: ${named.join(', ') || 'none'}; ${J(offs.filter((c) => c.ratio < MIN).slice(0, 6))}`);
  viewport(S, 1600, 1000);
  cleanStart(S, BASE);
  read(`(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  goto(S, `${BASE}/index.html?replay`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
};
