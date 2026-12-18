// scripts/cases/chrome/layers-filter-linear.mjs: Layers' Filter blocks box (layers-filter.js) draws a list of many blocks
// in linear time. Each row looked for its block with rows.find from the top, so 40,000 rows took seconds a keystroke and
// time grew with the square of the rows. The rows are now read once; each row finds the same block as before, the first
// one with its id, and a broken row throws where find threw. Plain Node with stand-in elements: the box itself is read in
// a browser by t11-check.
import { bindLayersFilter } from '../../../app/src/layers-filter.js';

// Stand-in elements: just what layers-filter.js and layers-chips.js touch.
const node = (tag) => {
  const kids = [];
  return {
    tag, kids, className: '', hidden: false, dataset: {}, style: {}, innerHTML: '', value: '', clientWidth: 200,
    offsetLeft: 0, attrs: {}, hasHit: false, marked: false,
    setAttribute(k, v) { this.attrs[k] = v; }, addEventListener() {}, focus() {}, setSelectionRange() {},
    classList: { toggle(c, on) { if (c === 'has-hit') { this.owner.hasHit = on; this.owner.marked = true; } } },
    contains: () => false, append(x) { kids.push(x); }, after() {}, prepend() {}, remove() {},
    querySelector(sel) { return sel === '.lp-hit' ? kids.find((k) => k.className === 'lp-hit') ?? null : null; },
  };
};
const make = (tag) => { const n = node(tag); n.classList.owner = n; return n; };
const li = (id) => { const n = make('li'); n.dataset.layer = id; return n; };

export default ({ errors }) => {
  const say = (what) => errors.push(`layers filter linear: ${what}`);
  const run = (lis, rows, typed = '') => {
    const had = Object.getOwnPropertyDescriptor(globalThis, 'document');
    let box = null;
    globalThis.document = { createElement: (tag) => { const n = make(tag); if (tag === 'input' && !box) box = n; return n; }, activeElement: null };
    try {
      const panel = { querySelector: () => null, querySelectorAll: (sel) => (sel === 'li[data-layer]' ? lis : []), prepend() {} };
      const f = bindLayersFilter(panel);
      box.value = typed;
      const t = performance.now();
      f.draw(() => {}, rows);
      return performance.now() - t;
    } finally { if (had) Object.defineProperty(globalThis, 'document', had); else delete globalThis.document; }
  };
  const state = (lis) => lis.map((l) => `${l.hidden ? 'h' : 's'}${l.kids.find((k) => k.className === 'lp-hit')?.innerHTML ?? ''}`);

  // 40,000 rows, each li its own block: one walk, every row shown.
  const n = 40000;
  const rows = Array.from({ length: n }, (_, i) => ({ id: `b${i}`, label: `Text ${i}`, type: 'text', hay: `word ${i}` }));
  const lis = rows.map((r) => li(r.id));
  const ms = run(lis, rows);
  if (ms > 1000) say(`40,000 rows took ${Math.round(ms)} ms`);
  if (lis.some((l) => l.hidden || l.hasHit)) say('40,000 rows: a row was hidden or marked with no words');

  // The lis in reverse order and typed words: the same rows shown, each marked from its own block.
  const back = [...rows].reverse().map((r) => li(r.id));
  const ms2 = run(back, rows, 'word 1999');
  if (ms2 > 1000) say(`40,000 rows in reverse with words took ${Math.round(ms2)} ms`);
  const shown = back.filter((l) => !l.hidden).map((l) => l.dataset.layer).sort();
  const want = rows.filter((r) => `${r.label} ${r.type} ${r.hay}`.toLowerCase().includes('1999')).map((r) => r.id).sort();
  if (JSON.stringify(shown) !== JSON.stringify(want)) say(`words shown ${JSON.stringify(shown)}, want ${JSON.stringify(want)}`);
  const hit = back.find((l) => l.dataset.layer === 'b1999')?.kids.find((k) => k.className === 'lp-hit')?.innerHTML;
  if (hit !== '<mark>word</mark> <mark>1999</mark>') say(`b1999's hit line: ${JSON.stringify(hit)}`);

  // Short lists read as rows.find did: the first row of an id gives the hit line, an li with no row stays unmarked,
  // ids that are not strings never match, and lis asked again or out of order find the same rows.
  const small = [
    { id: 'a', label: 'A', type: 'text', hay: 'first cat' },
    { id: 'a', label: 'A', type: 'text', hay: 'second cat' },
    { id: 1, label: 'One', type: 'text', hay: 'number cat' },
    { id: 'b', label: 'B', type: 'text', hay: 'cat b' },
    { id: 'c', label: 'C', type: 'text' },
  ];
  const sl = ['b', 'a', 'x', '1', 'a', 'c', 'b'].map(li);
  run(sl, small, 'cat');
  const got = state(sl);
  const exp = ['s<mark>cat</mark> b', 'sfirst <mark>cat</mark>', 'h', 'h', 'sfirst <mark>cat</mark>', 'h', 's<mark>cat</mark> b'];
  if (JSON.stringify(got) !== JSON.stringify(exp)) say(`short list: got ${JSON.stringify(got)}, want ${JSON.stringify(exp)}`);

  // Every li of the short list against rows.find itself.
  for (const l of sl) {
    const want1 = small.find((r) => r.id === l.dataset.layer);
    const mark = l.kids.find((k) => k.className === 'lp-hit')?.innerHTML ?? '';
    if (!l.hidden && !!want1?.hay !== !!mark) say(`${l.dataset.layer}: marked ${JSON.stringify(mark)} for ${JSON.stringify(want1)}`);
  }

  // A hole ahead of the match throws find's TypeError at the same li; one after every match throws nothing.
  const throwsAt = (list, ids) => {
    const ls = ids.map(li);
    try { run(ls, list); } catch (e) { return `${e.constructor.name}: ${e.message} @${ls.findIndex((l) => !l.marked)}`; }
    return 'none';
  };
  const holed = [{ id: 'a' }, , { id: 'b' }]; // eslint-disable-line no-sparse-arrays
  let e1 = ''; try { holed.find((r) => r.id === 'b'); } catch (e) { e1 = `${e.constructor.name}: ${e.message}`; }
  const t1 = throwsAt(holed, ['a', 'b']);
  if (t1 !== `${e1} @1` || !e1) say(`hole before b: got ${t1}, want ${e1} @1`);
  if (throwsAt(holed, ['a', 'a']) !== 'none') say('hole after every match threw');
  const t2 = throwsAt(holed, ['a', 'z']);
  if (t2 !== `${e1} @1`) say(`hole before a missing id: got ${t2}, want ${e1} @1`);
  if (throwsAt(holed, ['a', 'b', 'a']) !== `${e1} @1`) say('hole before b: a later li ran');

  // Rows that are not a plain array keep rows.find: an own find is asked for each li, as before.
  let asked = 0;
  const own = [{ id: 'a', label: 'A', type: 'text', hay: 'cat' }];
  own.find = function (fn) { asked++; return Array.prototype.find.call(this, fn); };
  const ol = ['a', 'a', 'z'].map(li);
  run(ol, own, 'cat');
  if (asked !== 3) say(`own find asked ${asked} times, want 3`);
  if (JSON.stringify(state(ol)) !== JSON.stringify(['s<mark>cat</mark>', 's<mark>cat</mark>', 'h'])) say(`own find rows: ${JSON.stringify(state(ol))}`);
};
