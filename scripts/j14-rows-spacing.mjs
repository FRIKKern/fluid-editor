// J14 rows and spacing (J10 by the keyboard alone; ours, not read on the oracle). Two like sections, s and t, a Shape in each
// that ends at row 6, 12 rows and gaps of 11. t is changed by the real mouse first: its row handle dragged, and in its Edit
// Section's Design tab Custom gap and a press on the Column gap and Row gap sliders. Then s by real key presses alone, its block
// focused: Alt+Shift+E, Tab to the row handle (row-keys.js), ArrowDown three times is three more rows in one undo step once the
// keys pause, Home the lowest the blocks allow in a step of its own, ArrowDown on to t's count; then Tab to Edit Section, Enter,
// Tab to Custom gap, Enter, Tab to each slider and arrows to t's value, one undo step a key; Escape gives the focus back to Edit
// Section. s then has t's rows, gap and row gap in the model and the same computed gaps, row tracks and height on its grid.
// The phone view: the rows the same way, the phone's own count, the desktop's left as it was.
import { evalJs, pause, mouse, browser, cdp } from './lib/cmux.mjs';

const SETUP = (bp) => `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); fe.setBp('${bp}');
  const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
  const shape = (id) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } });
  fe.load({ version: 1, title: 't', sections: [sec('s', [shape('a')]), sec('t', [shape('b')])] }); await sleep(300); return 1; })()`;

const READ = `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, a = document.activeElement, P = document.getElementById('section-panel');
  const grid = (id) => { const g = d.querySelector('section[data-section-id="' + id + '"] .fluid-engine'); if (!g) return null; const c = W.getComputedStyle(g);
    return { columnGap: c.columnGap, rowGap: c.rowGap, tracks: c.gridTemplateRows, h: Math.round(g.getBoundingClientRect().height) }; };
  const sec = (id) => { const s = fe.model.sections.find((x) => x.id === id); return s ? { rows: { ...s.rows }, gap: s.gap, rowGap: s.rowGap ?? s.gap, grid: grid(id) } : null; };
  const h = document.querySelector('#section-chrome:not([hidden]) .sc-rows');
  const focus = a?.matches?.('.sc-rows') ? 'rows' : a?.dataset?.sc ? a.dataset.sc : a === P ? 'panel' : P.contains(a) && a.dataset.sact ? a.dataset.sact + ':' + (a.dataset.v ?? '')
    : P.contains(a) && a.dataset.act ? a.type + ':' + a.dataset.act : a === f ? 'frame:' + (d.activeElement?.dataset?.blockId || d.activeElement?.tagName) : a?.tagName;
  const c = document.getElementById('section-chrome');
  return JSON.stringify({ s: sec('s'), t: sec('t'), depth: fe.undoDepth, focus, on: c.hidden ? null : c.dataset.key?.split('|')[0] ?? null, valuenow: h ? h.getAttribute('aria-valuenow') : null, valuemin: h ? h.getAttribute('aria-valuemin') : null, panel: !P.hidden }); })()`;

// The middle of the first shown element in the top page, or of a section's grid in the page frame; scrolled into view first.
const at = (S, sel, frac = 0.5) => evalJs(S, `(async () => { const f = document.getElementById('site-frame'), o = f.getBoundingClientRect();
  const inFrame = ${JSON.stringify(sel)}.startsWith('section'), el = [...(inFrame ? f.contentDocument : document).querySelectorAll(${JSON.stringify(sel)})].find((x) => x.getClientRects().length && x.getBoundingClientRect().width > 0);
  if (!el) return JSON.stringify(null); if (inFrame) { el.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 250)); }
  const q = el.getBoundingClientRect(); return JSON.stringify([Math.round((inFrame ? o.left : 0) + q.left + q.width * ${frac}), Math.round((inFrame ? o.top : 0) + q.top + q.height / 2)]); })()`);
const click = async (S, p) => { mouse(S, 'move', ...p); await pause(60); mouse(S, 'down', ...p, { buttons: 1 }); await pause(40); mouse(S, 'up', ...p); await pause(300); };
// n presses of one key in one call, gapMs apart, so a run of arrows is not cut by the row handle's 400 ms pause.
const press = (S, key, n = 1, gapMs = 60) => { if (n > 0) cdp(S, { op: 'presses', keys: Array(n).fill(key), gapMs }); };
// Tab (or Shift+Tab) until the focus reads `want`, at most `max` presses; true when it got there.
const tabTo = async (S, want, max = 40) => { for (let i = 0; i <= max; i++) { if (JSON.parse(evalJs(S, READ)).focus === want) return true; if (i < max) { browser(S, 'press', 'Tab'); await pause(80); } } return false; };

export async function run({ S, add }) {
  for (const bp of ['desktop', 'mobile']) {
    const phone = bp === 'mobile', what = phone ? 'phone' : 'desktop';
    evalJs(S, SETUP(bp));
    // By pointer, on t: hovered by the mouse, its row handle dragged down 90 px.
    const tMid = at(S, 'section[data-section-id="t"] .fluid-engine');
    mouse(S, 'move', ...tMid); await pause(400);
    const h = at(S, '#section-chrome:not([hidden]) .sc-rows');
    if (h) { mouse(S, 'move', ...h); await pause(60); mouse(S, 'down', ...h, { buttons: 1 }); await pause(40); mouse(S, 'move', h[0], h[1] + 90, { buttons: 1 }); await pause(80); mouse(S, 'up', h[0], h[1] + 90); await pause(300); }
    let ptr = JSON.parse(evalJs(S, READ));
    const rowsByPointer = ptr.t.rows[bp];
    // And, on the desktop, its spacing by pointer: Edit Section, Custom gap, a press on each slider.
    if (!phone) {
      const edit = at(S, '#section-chrome:not([hidden]) [data-sc="edit"]'); if (edit) await click(S, edit);
      const custom = at(S, '#section-panel [data-sact="gap"][data-v="custom"]'); if (custom) await click(S, custom);
      const col = at(S, '#section-panel input[type="range"][data-act="gap"]', 0.45); if (col) await click(S, col);
      const row = at(S, '#section-panel input[type="range"][data-act="rowGap"]', 0.6); if (row) await click(S, row);
      ptr = JSON.parse(evalJs(S, READ));
      evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return 1; })()`); await pause(200);
    }
    // The pointer goes to the top bar, which leaves every section, so no hover holds a chrome during the keys.
    const bar = evalJs(S, `(() => { const r = document.querySelector('.bar').getBoundingClientRect(); return JSON.stringify([r.left + 40, r.top + r.height / 2]); })()`);
    mouse(S, 'move', ...bar); await pause(250);
    add(`J14 rows and spacing ${what}: the pointer changed t`, h && rowsByPointer > 12 && (phone || (ptr.t.gap !== 11 && ptr.t.rowGap !== 11)), JSON.stringify({ handle: h, t: ptr.t }));

    // By the keys alone, on s: its block focused, as the section chrome keys case does.
    evalJs(S, `(async () => { const f = document.getElementById('site-frame'); f.contentWindow.scrollTo(0, 0); fe.select('s', 'a'); await new Promise((r) => setTimeout(r, 250));
      const b = f.contentDocument.querySelector('.fe-block[data-block-id="a"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await new Promise((r) => setTimeout(r, 100)); return 1; })()`);
    browser(S, 'press', 'Alt+Shift+e'); await pause(250);
    const shown = JSON.parse(evalJs(S, READ)), onEdit = shown.focus === 'edit' && shown.on === 's';
    const onRows = await tabTo(S, 'rows', 10);
    const r0 = JSON.parse(evalJs(S, READ));
    press(S, 'ArrowDown', 3); await pause(700);
    const r3 = JSON.parse(evalJs(S, READ));
    press(S, 'Home'); await pause(300);
    const rh = JSON.parse(evalJs(S, READ));
    press(S, 'ArrowDown', Math.max(0, rowsByPointer - rh.s.rows[bp])); await pause(700);
    const rp = JSON.parse(evalJs(S, READ));
    add(`J14 rows and spacing ${what}: Alt+Shift+E, Tab reaches the row handle`, onEdit && onRows && r0.valuenow === '12' && r0.valuemin === '6', JSON.stringify({ onEdit, onRows, r0 }));
    add(`J14 rows and spacing ${what}: ArrowDown three times is three rows, one undo step`, r3.s.rows[bp] === 15 && r3.valuenow === '15' && r3.depth === r0.depth + 1 && r3.focus === 'rows', JSON.stringify({ r0, r3 }));
    add(`J14 rows and spacing ${what}: Home is the lowest the blocks allow, one undo step`, rh.s.rows[bp] === 6 && rh.valuenow === '6' && rh.depth === r3.depth + 1, JSON.stringify(rh));
    add(`J14 rows and spacing ${what}: rows by keys equal rows by pointer`, rp.s.rows[bp] === rp.t.rows[bp] && rp.s.grid?.tracks === rp.t.grid?.tracks && rp.s.grid?.h === rp.t.grid?.h && rp.depth === rh.depth + 1
      && (phone ? rp.s.rows.desktop === 12 : true) && rp.focus === 'rows', JSON.stringify(rp));
    if (phone) { evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); fe.setBp('desktop'); return 1; })()`); continue; }

    // Edit Section by the keys: Tab round the chrome to it, Enter, then the Design tab's Custom gap and its two sliders.
    const toEdit = await tabTo(S, 'edit', 10);
    browser(S, 'press', 'Enter'); await pause(300);
    const opened = JSON.parse(evalJs(S, READ));
    const toCustom = await tabTo(S, 'gap:custom', 40);
    browser(S, 'press', 'Enter'); await pause(300);
    const custom = JSON.parse(evalJs(S, READ));
    const toCol = await tabTo(S, 'range:gap', 5);
    const c0 = JSON.parse(evalJs(S, READ)), dc = ptr.t.gap - c0.s.gap;
    press(S, dc < 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(dc), 120); await pause(300);
    const c1 = JSON.parse(evalJs(S, READ));
    const toRow = await tabTo(S, 'range:rowGap', 5);
    const g0 = JSON.parse(evalJs(S, READ)), dr = ptr.t.rowGap - g0.s.rowGap;
    press(S, dr < 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(dr), 120); await pause(300);
    const g1 = JSON.parse(evalJs(S, READ));
    browser(S, 'press', 'Escape'); await pause(300);
    const esc = JSON.parse(evalJs(S, READ));
    add('J14 rows and spacing: Tab reaches Edit Section, Enter opens it', toEdit && opened.panel, JSON.stringify({ toEdit, opened }));
    add('J14 rows and spacing: Tab reaches Custom gap, Enter shows the sliders and keeps the focus there', toCustom && custom.focus === 'gap:custom' && custom.depth === opened.depth, JSON.stringify({ toCustom, custom }));
    add('J14 rows and spacing: column gap by keys equals column gap by pointer, one undo step a key', toCol && dc !== 0 && c1.s.gap === ptr.t.gap && c1.s.grid?.columnGap === ptr.t.grid?.columnGap && c1.depth === c0.depth + Math.abs(dc) && c1.focus === 'range:gap', JSON.stringify({ toCol, dc, c0: c0.s, c1, t: ptr.t }));
    add('J14 rows and spacing: row gap by keys equals row gap by pointer, one undo step a key', toRow && dr !== 0 && g1.s.rowGap === ptr.t.rowGap && g1.s.gap === ptr.t.gap && g1.s.grid?.rowGap === ptr.t.grid?.rowGap && g1.s.grid?.columnGap === ptr.t.grid?.columnGap && g1.depth === g0.depth + Math.abs(dr) && g1.focus === 'range:rowGap', JSON.stringify({ toRow, dr, g0: g0.s, g1, t: ptr.t }));
    add('J14 rows and spacing: Escape gives the focus back to Edit Section', !esc.panel && esc.focus === 'edit' && esc.on === 's', JSON.stringify(esc));
    browser(S, 'press', 'Escape'); await pause(250);
    evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return 1; })()`);
  }
}
