// The text bar on screen for a block anywhere across the page (text-bar.js textBarPosition, editor.js fitTextRow; the
// 2026-12-10 scout 4 found a right-hand heading's bar starting at the block's left edge and running about 890 px: at 1440
// Outdent, Indent and Clear Formatting off the window, at 1024 seven tools, at 390 everything from Link on, with no way to
// reach them, and "Heading 2" on two lines at every width). The oracle's place (TEXTBAR.json) was read on a left block only.
// At 390, 1024 and 1440, a heading at the left, in the middle and at the right is opened for writing: its bar is wholly
// inside the window and the stage, off the words being written, its style label on one line. Alt+F10 and ArrowRight walk
// every tool, each shown inside the window and the bar's row when focused; a pointer reaches every tool too, pressing the
// row's arrows where it scrolls.
import { BASE } from '../../lib/base.mjs';
import { cdp } from '../../lib/cmux.mjs';

const lay = (desktop, mobile) => ({ desktop: { area: desktop, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: mobile, z: 1, justify: 'flex-start', align: 'flex-start' } });
const BLOCKS = [
  ['left', [2, 2, 4, 9], [2, 2, 4, 5]],
  ['middle', [2, 10, 4, 18], [6, 4, 8, 8]],
  ['right', [2, 19, 4, 26], [10, 7, 12, 10]],
];
const PAGE = { version: 1, title: 'Text bar on screen', sections: [{ id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 14 },
  blocks: BLOCKS.map(([id, d, m]) => ({ id, type: 'text', html: '<h2>About us</h2>', layout: lay(d, m) })) }] };

// The bar as drawn, in the window's coordinates, after the block is opened for writing with the caret in its words.
const OPEN = (id) => `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x));
  const f = document.getElementById('site-frame'), d = f.contentDocument, fr = f.getBoundingClientRect();
  d.querySelector('.fe-block[data-block-id="${id}"]').scrollIntoView({ block: 'center' }); await sleep(250);
  fe.edit('s', '${id}'); await sleep(400);
  if (!d.querySelector('.fe-block[data-block-id="${id}"] [contenteditable="true"]')) return JSON.stringify({ shown: false, why: 'not opened for writing' });
  const bar = document.getElementById('text-bar'), row = bar.querySelector('.tx-row'), st = document.getElementById('stage').getBoundingClientRect();
  const box = (q, dx = 0, dy = 0) => [q.left + dx, q.top + dy, q.right + dx, q.bottom + dy].map(Math.round);
  const label = bar.querySelector('.tx-style'), text = [...label.childNodes].find((n) => n.nodeType === 3);
  const range = document.createRange(); if (text) range.selectNodeContents(text);
  const words = d.querySelector('.fe-block[data-block-id="${id}"] [contenteditable="true"]');
  return JSON.stringify({ shown: !bar.hidden && !!row, win: [0, 0, innerWidth, innerHeight], stage: box(st), row: row && box(row.getBoundingClientRect()),
    words: words && box(words.getBoundingClientRect(), fr.left, fr.top), styleLines: text ? new Set([...range.getClientRects()].map((q) => Math.round(q.top))).size : 0,
    style: text?.textContent || null, scrolls: bar.classList.contains('is-scroll') }); })()`;
// The tools the keys walk: each the focus reaches, read with its box and the row's as it takes the focus (after the bar's
// own focusin, which brings it into view). One batch of keys, so the walk costs a few calls.
const RECORD = `(() => { window.__txWalk = []; window.removeEventListener('focusin', window.__txRec); window.__txRec = (e) => { const a = e.target, row = document.querySelector('#text-bar .tx-row');
  if (!a?.closest?.('#text-bar') || !row) return; const box = (x) => { const q = x.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); };
  window.__txWalk.push({ label: a.getAttribute('aria-label'), box: box(a), row: box(row) }); }; window.addEventListener('focusin', window.__txRec); return 1; })()`;
const TOOLS = `JSON.stringify([...document.querySelectorAll('#text-bar .tx-row button[data-fmt]')].filter((b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true').map((b) => b.getAttribute('aria-label')))`;
// The tools a pointer can press where they stand now: the button itself is what is under its middle.
const HIT = `JSON.stringify([...document.querySelectorAll('#text-bar .tx-row button[data-fmt]')].filter((b) => { const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
  return !b.disabled && x >= 0 && x < innerWidth && document.elementFromPoint(x, y)?.closest('button') === b; }).map((b) => b.getAttribute('aria-label')))`;
const ARROW = `(() => { const a = document.querySelector('#text-bar.more-right .tx-scroll.is-right'); if (!a || !a.getClientRects().length) return 'null'; const q = a.getBoundingClientRect(); return JSON.stringify([Math.round(q.left + q.width / 2), Math.round(q.top + q.height / 2)]); })()`;

const inside = (b, o) => !!b && !!o && b[0] >= o[0] && b[1] >= o[1] && b[2] <= o[2] && b[3] <= o[3];
const meet = (a, b) => !!a && !!b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, add }) => {
  for (const [w, h] of [[390, 844], [1024, 800], [1440, 900]]) {
    viewport(S, w, h);
    goto(S, `${BASE}/index.html?replay`); waitFor(S, 'window.fe'); await pause(600);
    evalJs(S, `(() => { ${w >= 768 ? "fe.setBp('desktop');" : ''} fe.load(${JSON.stringify(PAGE)}); return 1; })()`); await pause(500);
    for (const [id] of BLOCKS) {
      const name = `text bar on screen ${w}, ${id} block`;
      const r = evalJs(S, OPEN(id));
      add(`${name}: the bar shows wholly inside the window and the stage`, r.shown && inside(r.row, r.win) && inside(r.row, r.stage), JSON.stringify(r));
      add(`${name}: the bar is off the words being written`, !!r.words && !meet(r.row, r.words), JSON.stringify(r));
      add(`${name}: the style label "${r.style}" is on one line`, r.style === 'Heading 2' && r.styleLines === 1, JSON.stringify(r));
      // The keys: Alt+F10, then ArrowRight round the bar, each tool shown in the window and in the row as it takes the focus.
      const tools = evalJs(S, TOOLS);
      evalJs(S, RECORD);
      cdp(S, { op: 'presses', keys: ['Alt+F10', ...Array(Math.max(0, tools.length - 1)).fill('ArrowRight')], gapMs: 40 }); await pause(200);
      const walk = evalJs(S, `(() => { window.removeEventListener('focusin', window.__txRec); return JSON.stringify(window.__txWalk); })()`);
      const seen = walk.map((f) => f.label), hidden = walk.filter((f) => !inside(f.box, r.win) || !inside(f.box, f.row)).map((f) => `${f.label} ${f.box} row ${f.row}`);
      add(`${name}: Alt+F10 and ArrowRight reach every tool, each in view as it is focused`,
        tools.length >= 16 && JSON.stringify(seen) === JSON.stringify(tools) && !hidden.length, `tools ${tools}; walked ${seen}; out of view: ${hidden.join('; ')}`);
      cdp(S, { op: 'presses', keys: ['Escape'] }); await pause(150);
      // The pointer: every tool pressable where it stands, or once the row's right arrow has brought it in.
      evalJs(S, `(() => { const r = document.querySelector('#text-bar .tx-row'); if (r) r.scrollLeft = 0; return 1; })()`); await pause(150);
      const hit = new Set(evalJs(S, HIT));
      for (let n = 0; n < 12; n++) {
        const at = evalJs(S, ARROW);
        if (!at) break;
        mouse(S, 'move', at[0], at[1]); await pause(30); mouse(S, 'down', at[0], at[1], { buttons: 1 }); await pause(30); mouse(S, 'up', at[0], at[1]); await pause(450);
        for (const l of evalJs(S, HIT)) hit.add(l);
      }
      const missed = tools.filter((t) => !hit.has(t));
      add(`${name}: a pointer reaches every tool${r.scrolls ? ', by the row\'s arrows' : ''}`, !missed.length, `out of reach: ${missed.join(', ')}`);
      // Done writing: Escape leaves the words, a second one the block.
      cdp(S, { op: 'presses', keys: ['Escape', 'Escape'], gapMs: 150 }); await pause(250);
      evalJs(S, `(() => { fe.select(null); return 1; })()`); await pause(200);
    }
  }
};
