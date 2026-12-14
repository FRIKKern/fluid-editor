// The text bar on screen for a heading anywhere across the page (text-bar-fit.js place; the 2026-12-10 scout 4 found a
// right-hand heading's bar starting at the block's left edge and running about 300 px past a 1440 window, Outdent, Indent
// and Clear Formatting off screen and "Heading 2" on two lines; #2073). A heading at the left, in the middle and at the
// right is opened for writing at 390, 1024 and 1440. Its bar is wholly inside the window and the stage, off the words
// being written, with "Heading 2" on one line. It keeps its place on the block's left edge where that fits, and otherwise
// slides left only as far as it must: it ends 4 px inside the stage. Alt+F10 and ArrowRight walk the bar's tools, each
// inside the window as it takes the focus, and a pointer presses every tool where it stands (on a phone, after More:
// text-bar-phone.mjs checks More itself). Each row is added whatever came before it, so a failure never stops the check.
import { BASE } from '../../lib/base.mjs';
import { cdp } from '../../lib/cmux.mjs';

const lay = (desktop, mobile) => ({ desktop: { area: desktop, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: mobile, z: 1, justify: 'flex-start', align: 'flex-start' } });
const BLOCKS = [
  ['left', [2, 2, 4, 9], [2, 2, 4, 5]],
  ['middle', [2, 10, 4, 18], [6, 4, 8, 8]],
  ['right', [2, 19, 4, 26], [10, 7, 12, 10]],
];
const PAGE = { version: 1, title: 'Text bar slides left', sections: [{ id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 14 },
  blocks: BLOCKS.map(([id, d, m]) => ({ id, type: 'text', html: '<h2>About us</h2>', layout: lay(d, m) })) }] };

// The block opened for writing, the caret in its words, and the bar as drawn: boxes in the window's coordinates, and its
// place in the stage against the oracle's (textBarPosition: 58 px above the block, its left edge on the block's).
const OPEN = (id) => `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x));
  const f = document.getElementById('site-frame'), d = f.contentDocument, fr = f.getBoundingClientRect();
  d.querySelector('.fe-block[data-block-id="${id}"]').scrollIntoView({ block: 'center' }); await sleep(250);
  fe.edit('s', '${id}'); await sleep(400);
  const words = d.querySelector('.fe-block[data-block-id="${id}"] [contenteditable="true"]');
  const bar = document.getElementById('text-bar'), row = bar.querySelector(':scope > .tx-row');
  if (!words || bar.hidden || !row) return JSON.stringify({ shown: false });
  const stage = bar.offsetParent, st = stage.getBoundingClientRect(), q = bar.getBoundingClientRect();
  const box = (r, dx = 0, dy = 0) => [r.left + dx, r.top + dy, r.right + dx, r.bottom + dy].map(Math.round);
  const label = bar.querySelector('.tx-style'), text = label && [...label.childNodes].find((n) => n.nodeType === 3);
  const range = document.createRange(); if (text) range.selectNodeContents(text);
  const { textBarPosition } = await import('./src/text-bar.js');
  const want = textBarPosition(d.querySelector('.fe-block[data-block-id="${id}"]').getBoundingClientRect(), fr, st);
  return JSON.stringify({ shown: true, win: [0, 0, innerWidth, innerHeight], stage: box(st), bar: box(q), words: box(words.getBoundingClientRect(), fr.left, fr.top),
    lines: text ? new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size : 0, style: text?.textContent || null,
    left: Math.round((q.left - st.left) * 10) / 10, want: want.left, room: stage.clientWidth, width: Math.round(q.width * 10) / 10, tight: bar.classList.contains('is-tight') }); })()`;
// The bar's tools as they show now (More's rows only while it is open), in order.
const SHOWN = `JSON.stringify([...document.querySelectorAll('#text-bar > .tx-row > button[data-fmt]')].filter((b) => !b.disabled && b.getClientRects().length).map((b) => b.dataset.fmt))`;
const ALL = `JSON.stringify([...document.querySelectorAll('#text-bar > .tx-row > button[data-fmt]')].filter((b) => !b.disabled && !b.hasAttribute('data-unbuilt') && b.dataset.fmt !== 'more').map((b) => b.dataset.fmt))`;
// The tools a pointer can press where they stand: the button is what is under its middle, inside the window.
const HIT = `JSON.stringify([...document.querySelectorAll('#text-bar > .tx-row > button[data-fmt]')].filter((b) => { if (b.disabled || !b.getClientRects().length) return false;
  const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
  return q.left >= 0 && q.right <= innerWidth && document.elementFromPoint(x, y)?.closest('button') === b; }).map((b) => b.dataset.fmt))`;
// Each tool the focus reaches, with its box as it takes the focus.
const RECORD = `(() => { window.__txWalk = []; window.removeEventListener('focusin', window.__txRec); window.__txRec = (e) => { const a = e.target;
  if (!a?.closest?.('#text-bar')) return; const q = a.getBoundingClientRect(); window.__txWalk.push({ fmt: a.dataset.fmt, box: [q.left, q.top, q.right, q.bottom].map(Math.round) }); };
  window.addEventListener('focusin', window.__txRec); return 1; })()`;

const inside = (b, o) => !!b && !!o && b[0] >= o[0] && b[1] >= o[1] && b[2] <= o[2] && b[3] <= o[3];
const meet = (a, b) => !!a && !!b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, cleanStart, add }) => {
  const press = async (sel, wait = 400) => {
    const c = evalJs(S, `(() => { const e = ${sel}; if (!e || !e.getClientRects().length) return 'null'; const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    if (!c) return false;
    mouse(S, 'move', c[0], c[1]); await pause(30); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(30); mouse(S, 'up', c[0], c[1]); await pause(wait);
    return true;
  };
  for (const [w, h] of [[390, 844], [1024, 800], [1440, 900]]) {
    // A clean editor first (cleanStart clears storage), whatever part ran before this one: after standin-edit-scout15, which
    // opens each Add Block kind's panel or dialog, its 1024 rows found the bar's tools out of reach (run 49209517536, 5 shards).
    viewport(S, w, h); cleanStart(S, BASE);
    goto(S, `${BASE}/index.html?replay`); waitFor(S, 'window.fe'); await pause(600);
    evalJs(S, `(() => { ${w >= 768 ? "fe.setBp('desktop');" : ''} fe.load(${JSON.stringify(PAGE)}); return 1; })()`); await pause(500);
    for (const [id] of BLOCKS) {
      const name = `text bar slides left ${w}, ${id} heading`;
      const r = evalJs(S, OPEN(id)), det = JSON.stringify(r);
      add(`${name}: the bar shows wholly inside the window and the stage`, r.shown && inside(r.bar, r.win) && inside(r.bar, r.stage), det);
      add(`${name}: the bar is off the words being written`, r.shown && !meet(r.bar, r.words), det);
      add(`${name}: the style label Heading 2 is on one line`, r.style === 'Heading 2' && r.lines === 1, det);
      // On the block's left edge where it fits, else slid left to end 4 px inside the stage, never past its left edge.
      const at = r.shown ? Math.max(4, Math.min(r.want, r.room - 4 - r.width)) : null;
      add(`${name}: the bar keeps its place, or slides left only as far as it must`, r.shown && Math.abs(r.left - at) <= 1, `${det} expected left ${at}`);
      // The keys: Alt+F10, then ArrowRight along the tools that show, each inside the window as it takes the focus.
      const shown = evalJs(S, SHOWN) || [], all = evalJs(S, ALL) || [];
      evalJs(S, RECORD);
      cdp(S, { op: 'presses', keys: ['Alt+F10', ...Array(Math.max(0, shown.length - 1)).fill('ArrowRight')], gapMs: 40 }); await pause(200);
      const walk = evalJs(S, `(() => { window.removeEventListener('focusin', window.__txRec); return JSON.stringify(window.__txWalk || []); })()`) || [];
      const seen = walk.map((f) => f.fmt), out = walk.filter((f) => !inside(f.box, r.win)).map((f) => `${f.fmt} ${f.box}`);
      add(`${name}: Alt+F10 and ArrowRight reach each tool that shows, each inside the window`,
        shown.length >= (r.tight ? 3 : 16) && JSON.stringify(seen) === JSON.stringify(shown) && !out.length, `shown ${shown}; walked ${seen}; out of the window: ${out.join('; ')}`);
      cdp(S, { op: 'presses', keys: ['Escape'] }); await pause(150);
      // The pointer: every tool pressable where it stands; on a phone, the rest once More is pressed open.
      const hit = new Set(evalJs(S, HIT) || []);
      if (r.tight && await press(`document.querySelector('#text-bar .tx-more')`)) {
        for (const f of evalJs(S, HIT) || []) hit.add(f);
        await press(`document.querySelector('#text-bar .tx-more')`);
      }
      const missed = all.filter((t) => !hit.has(t));
      add(`${name}: a pointer reaches every tool`, all.length >= 16 && !missed.length, `out of reach: ${missed.join(', ')}`);
      // Done writing: Escape leaves the words, a second one the block.
      cdp(S, { op: 'presses', keys: ['Escape', 'Escape'], gapMs: 150 }); await pause(250);
      evalJs(S, `(() => { fe.select(null); return 1; })()`); await pause(200);
    }
  }
};
