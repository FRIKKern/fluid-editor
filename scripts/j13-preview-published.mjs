// J13 (ours): Save, reload and publish give the page Preview showed. Real keys edit the demo (an ArrowDown on one block,
// Cmd+D on another, a word typed in a Text); Save and a reload keep all three. Then, at the desktop width and in the Mobile
// view, Preview's block boxes (left, top, width, height, relative to their section) and every section's height are read
// and compared with page.html?saved opened at the frame's own width and height (without the word room's margins, 0010): each within 1 px. One row per view, naming
// the blocks that differ. Only the page's sections are read: not the published header, not the editor's Preview bar.
// Boxes are layout boxes (offsetLeft/Top/Width/Height), which no transform moves, and every running animation is finished
// or stopped first, so an Appear animation cannot move a block during the read; a picture is waited for before it.
// Called by chrome-check beside its page.html?saved case: run({ S, add }) with add(name, ok, detail).
import { evalJs, goto, reload, waitFor, viewport, pause, browser, cleanStart } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { near } from './lib/near.mjs';

const WORD = 'quince';
const obj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);

// READ(d, ids): for each section id, its height and its blocks' boxes relative to it; 'hidden' for a block not drawn,
// null for a section not on the page. Lazy pictures load now and are waited for (at most 5 s), and fonts too.
const READ = `async (d, ids) => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
  d.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
  for (let i = 0; i < 50 && [...d.images].some((x) => !x.complete); i++) await sleep(100);
  await d.fonts?.ready;
  for (const a of d.getAnimations?.() || []) { try { a.finish(); } catch { a.cancel(); } }
  await sleep(150);
  const at = (e) => { let x = 0, y = 0; for (let p = e; p; p = p.offsetParent) { x += p.offsetLeft; y += p.offsetTop; } return [x, y]; };
  const out = {};
  for (const id of ids) { const s = d.querySelector('section[data-section-id="' + id + '"]');
    if (!s) { out[id] = null; continue; }
    const [sx, sy] = at(s), blocks = {};
    for (const b of s.querySelectorAll('.fe-block[data-block-id]')) {
      if (!b.getClientRects().length) { blocks[b.dataset.blockId] = 'hidden'; continue; }
      const [x, y] = at(b); blocks[b.dataset.blockId] = [x - sx, y - sy, b.offsetWidth, b.offsetHeight];
    }
    out[id] = { h: s.offsetHeight, blocks };
  }
  return out; }`;

// What differs between Preview's read and the page's, and how many blocks were compared.
function differ(ids, a, b) {
  const out = [];
  let blocks = 0;
  for (const id of ids) {
    const x = a[id], y = b[id];
    if (!x || !y) { if (x || y) out.push(`section ${id} ${x ? 'not on the page' : 'not in Preview'}`); continue; }
    if (Math.abs(x.h - y.h) > 1) out.push(`section ${id} height ${x.h} in Preview, ${y.h} on the page`);
    for (const bid of new Set([...Object.keys(x.blocks), ...Object.keys(y.blocks)])) {
      const p = x.blocks[bid], q = y.blocks[bid];
      blocks++;
      const same = Array.isArray(p) && Array.isArray(q) ? near(p, q, 1) : p === q;
      if (!same) out.push(`block ${bid}: ${JSON.stringify(p ?? 'missing')} in Preview, ${JSON.stringify(q ?? 'missing')} on the page`);
    }
  }
  return { out, blocks };
}

export async function run({ S, add }) {
  viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const I = obj(evalJs(S, `(() => { const m = fe.model, t = m.sections[4].blocks.find((x) => x.type === 'text');
    return JSON.stringify({ a: [m.sections[0].id, m.sections[0].blocks[0].id], d: [m.sections[2].id, m.sections[2].blocks[0].id], t: [m.sections[4].id, t.id] }); })()`));
  const state = () => obj(evalJs(S, `(() => { const I = ${JSON.stringify(I)}, sec = (id) => fe.model.sections.find((s) => s.id === id), blk = ([s, b]) => sec(s).blocks.find((x) => x.id === b);
    return JSON.stringify({ area: blk(I.a).layout.desktop.area.join('/'), n: sec(I.d[0]).blocks.length, word: blk(I.t).html.includes('${WORD}'), dirty: fe.isDirty() }); })()`));
  const focusOn = ([sid, bid]) => evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    fe.select(${JSON.stringify(sid)}, ${JSON.stringify(bid)}); await sleep(200); const f = document.getElementById('site-frame'), b = f.contentDocument.querySelector('.fe-block[data-block-id="${bid}"]');
    if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  const start = state();
  await focusOn(I.a);
  browser(S, 'press', 'ArrowDown'); await pause(300);
  await focusOn(I.d);
  browser(S, 'press', 'Meta+d'); await pause(400);
  evalJs(S, `(async () => { fe.select(null); await new Promise((res) => setTimeout(res, 150)); fe.edit(${JSON.stringify(I.t[0])}, ${JSON.stringify(I.t[1])}); await new Promise((res) => setTimeout(res, 300)); return 1; })()`);
  for (const ch of WORD) { browser(S, 'press', ch); await pause(40); }
  evalJs(S, `(() => { fe.finishEdit(); return 1; })()`); await pause(300);
  const made = state();
  browser(S, 'click', '#save'); await pause(400);
  reload(S); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const back = state();
  const kept = made.area !== start.area && made.n === start.n + 1 && made.word && back.area === made.area && back.n === made.n && back.word && !back.dirty;
  add('J13: Save and a reload keep a real ArrowDown, Cmd+D and a typed word', kept, JSON.stringify({ start, made, back }));

  for (const view of ['desktop', 'mobile']) {
    if (view === 'mobile') { viewport(S, 1600, 1000); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800); }
    evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:phone-width:v1'); fe.select(null); fe.setBp('${view}'); return '1'; })()`); await pause(600);
    browser(S, 'click', '#preview'); await pause(1500);
    const shown = obj(evalJs(S, `(async () => { const f = document.getElementById('site-frame'), W = f.contentWindow, ids = fe.model.sections.map((s) => s.id);
      return JSON.stringify({ on: document.body.classList.contains('is-preview'), w: W.innerWidth, h: W.innerHeight, ids, boxes: await (${READ})(f.contentDocument, ids) }); })()`));
    browser(S, 'click', '#preview'); await pause(300);
    viewport(S, shown.w, shown.h);
    goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(1500);
    // Preview keeps the stored layout, and the published page adds the word room (word-room.js, docs/decisions/0010): a block
    // whose words would lie on another's gets a top margin (the ArrowDown above makes one at 1600). The page is read with
    // those margins taken off, so the row still holds every other box to Preview's; how many it moved is in the detail.
    const page = obj(evalJs(S, `(async () => { const room = document.querySelectorAll('.fe-room').length, st = document.createElement('style');
      st.textContent = '.fe-room { margin-top: 0 !important; }'; document.head.append(st);
      return JSON.stringify({ w: innerWidth, room, boxes: await (${READ})(document, ${JSON.stringify(shown.ids)}) }); })()`));
    const { out, blocks } = differ(shown.ids, shown.boxes, page.boxes);
    const ok = shown.on && page.w === shown.w && blocks > 0 && !out.length;
    add(`J13 ${view}: every block box and section height in Preview equals page.html?saved's within 1 px`, ok,
      `${shown.on ? '' : 'Preview did not open; '}width ${shown.w} in Preview, ${page.w} on the page; ${blocks} blocks compared; word room on ${page.room}; ${out.slice(0, 8).join('; ')}${out.length > 8 ? `; and ${out.length - 8} more` : ''}`);
  }
  viewport(S, 1600, 1000);
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return '1'; })()`); // the next case starts clean
}
