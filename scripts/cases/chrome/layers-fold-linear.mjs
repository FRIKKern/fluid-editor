// scripts/cases/chrome/layers-fold-linear.mjs: Layers' folded stacks (layers-fold.js) read the rows once. foldedRows asked,
// for each child of a folded stack, whether a child opens it, and read every row again to answer; the panel's rowsShown
// also counted each row's children with a filter over every row. So a folded stack of 5,000 blocks with a word in the
// Filter box took about 5 s (20,000: 70 s), and time grew with the square of the rows. Plain rows are now read once into
// maps; anything unusual (getters, toString, holes, own methods, a subclass) is read row by row as before. The shown rows,
// the fold arrows, the counts, the errors and the order of every read are held to main's.
import { execFileSync } from 'node:child_process';
import { foldedRows, bindLayersFold } from '../../../app/src/layers-fold.js';
import { shownRows, matchRow } from '../../../app/src/layers-filter.js';

// main's foldedRows, as it read before the change.
const mainOpened = (rows, id, words) => rows.some((r) => r.kidOf === id && (r.on || (words.length && matchRow(r, words))));
const mainFolded = (rows, folded, words) => {
  const keep = shownRows(rows, words);
  for (const r of rows) if (r.kidOf && folded.has(r.kidOf) && !mainOpened(rows, r.kidOf, words)) keep.delete(r.id);
  return keep;
};

// A Layers panel of li rows, enough for rowsShown: each li already holds its fold arrow and count, as after a first draw.
const fakePanel = (ids) => {
  const handlers = {};
  const lis = ids.map((id) => {
    const attrs = {}, btn = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }, count = { textContent: '', hidden: true };
    return {
      dataset: { layer: id, name: `Row ${id}` }, attrs, btn, count, folded: false,
      classList: { toggle: (c, on) => { lis.byId[id].folded = on; } },
      setAttribute(k, v) { attrs[k] = v; }, getAttribute: (k) => attrs[k] ?? null,
      querySelector: (sel) => (sel === '.lp-fold' ? btn : sel === '.lp-count' ? count : null),
      matches: (sel) => sel === 'li[data-layer]',
    };
  });
  lis.byId = Object.fromEntries(lis.map((li) => [li.dataset.layer, li]));
  return { lis, addEventListener: (t, f) => { handlers[t] = f; }, querySelectorAll: () => lis, handlers };
};
// Folds stack id as ArrowLeft on its row does; toggle reads document.activeElement, so a stand-in is lent for the call.
const fold = (panel, id) => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'document');
  globalThis.document = { activeElement: null };
  try {
    panel.handlers.keydown({ key: 'ArrowLeft', target: panel.lis.byId[id], preventDefault() {}, stopPropagation() {} });
  } finally { if (had) Object.defineProperty(globalThis, 'document', had); else delete globalThis.document; }
};
const drawn = (panel) => panel.lis.filter((li) => li.btn.attrs['aria-expanded'] !== undefined)
  .map((li) => [li.dataset.layer, li.btn.attrs['aria-expanded'], li.attrs['aria-label'], li.count.textContent, li.count.hidden, li.folded]);

export default ({ errors }) => {
  const say = (what) => errors.push(`layers fold linear: ${what}`);
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) say(`${what}: got ${JSON.stringify(got)?.slice(0, 300)}, want ${JSON.stringify(want)?.slice(0, 300)}`); };
  const timed = (what, f, budget = 900) => { const t = performance.now(); const out = f(); const ms = performance.now() - t; if (ms > budget) say(`${what} took ${Math.round(ms)} ms`); return out; };
  const ids = (set) => [...set].sort();
  const N = 20000;

  // One folded stack: no word, a word every block holds, one selected block (20,000 blocks), and a word no block holds
  // (4,000 blocks: main matched every block's words again for each block, about 3 s).
  const stack = (n) => [{ id: 's', label: 'Stack', type: 'stack' }, ...Array.from({ length: n }, (_, i) => ({ id: `k${i}`, label: 'Text', type: 'text', hay: `words ${i}`, kidOf: 's' }))];
  const one = stack(N), small = stack(4000);
  for (const [what, rows, words, want] of [
    ['no word', one, [], 1],
    ['a word every block holds', one, ['words'], N + 1],
    ['one selected block', one.map((r, i) => (i === N ? { ...r, on: true } : r)), [], N + 1],
    ['a word no block holds', small, ['zz'], 0],
  ]) {
    const got = timed(`foldedRows, a folded stack of ${rows.length - 1} blocks, ${what}`, () => foldedRows(rows, new Set(['s']), words));
    if (got.size !== want) say(`foldedRows, ${what}: ${got.size} rows shown, want ${want}`);
  }
  // 10,000 folded stacks of one block each, every other one opened by a word.
  const many = [], folded = new Set();
  for (let i = 0; i < N / 2; i++) { many.push({ id: `s${i}`, label: 'Stack', type: 'stack' }, { id: `k${i}`, label: i % 2 ? 'Text' : 'Button', type: 'text', kidOf: `s${i}` }); folded.add(`s${i}`); }
  same('foldedRows, 10,000 folded stacks of one block', timed('foldedRows, 10,000 folded stacks of one block', () => foldedRows(many, folded, ['button'])).size, N / 4 + N / 4);

  // rowsShown on a panel of 20,001 rows: the stack's arrow, label and count, then folded with and without a word.
  const panel = fakePanel(one.map((r) => r.id)), api = bindLayersFold(panel, { redraw() {} });
  same('rowsShown, open stack of 20,000', [timed('rowsShown, open stack of 20,000', () => api.rowsShown(one, [])).size, drawn(panel)],
    [N + 1, [['s', 'true', 'Row s', '20000 blocks', true, false]]]);
  fold(panel, 's');
  same('rowsShown, folded stack of 20,000', [timed('rowsShown, folded stack of 20,000', () => api.rowsShown(one, [])).size, drawn(panel)],
    [1, [['s', 'false', 'Row s, 20000 blocks', '20000 blocks', false, true]]]);
  same('rowsShown, folded stack opened by a word', [timed('rowsShown, folded stack opened by a word', () => api.rowsShown(one, ['words'])).size, drawn(panel)],
    [N + 1, [['s', 'true', 'Row s', '20000 blocks', true, false]]]);

  // Small pages read as main read them: shown rows, or the same error, and every getter, toString and has in the same order.
  const outcome = (f) => { try { return ['ok', ids(f())]; } catch (e) { return ['throws', e?.constructor?.name, String(e?.message)]; } };
  // make, words and foldedOf are each made afresh for each side, with that side's log.
  const check = (what, make, words, foldedOf = () => new Set(['s'])) => {
    const logA = [], logB = [], wordsOf = typeof words === 'function' ? words : () => words;
    const a = outcome(() => mainFolded(make(logA), foldedOf(logA), wordsOf(logA)));
    const b = outcome(() => foldedRows(make(logB), foldedOf(logB), wordsOf(logB)));
    same(`${what}: outcome`, b, a);
    same(`${what}: reads`, logB, logA);
  };
  const base = () => [
    { id: 's', label: 'Stack', type: 'stack' }, { id: 'a', label: 'Text', type: 'text', hay: 'apple', kidOf: 's' },
    { id: 'b', label: 'Button', type: 'button', kidOf: 's' }, { id: 't', label: 'Stack', type: 'stack' },
    { id: 'c', label: 'Image', type: 'image', hay: 'pear', kidOf: 't' }, { id: 'd', label: 'Line', type: 'line' },
  ];
  for (const words of [[], ['apple'], ['image'], ['zz'], ['stack'], ['', 'a']]) {
    for (const held of [['s'], ['t'], ['s', 't'], []]) check(`plain rows, words ${JSON.stringify(words)}, folded ${held}`, base, words, () => new Set(held));
  }
  check('a selected child', () => base().map((r) => (r.id === 'c' ? { ...r, on: 1 } : r)), [], () => new Set(['t']));
  check('symbol, number and bigint words in rows', () => [{ id: 's', label: Symbol('s') }, { id: 'a', label: Symbol('a'), type: 7, hay: 10n, kidOf: 's' }, { id: 'b', label: null, type: false, kidOf: 's' }], ['symbol(a)']);
  check('falsy and object stack ids', () => { const o = {}; return [{ id: 'x', kidOf: 0 }, { id: 'y', kidOf: '' }, { id: 'z', kidOf: NaN }, { id: 'o', kidOf: o, label: 'Hit' }, { id: 'p', kidOf: o }]; }, ['hit'], () => new Set([0, '', NaN]));
  check('null-prototype rows', () => base().map((r) => Object.assign(Object.create(null), r)), ['apple']);
  check('a label getter', (log) => base().map((r, i) => (i === 2 ? Object.defineProperty({ ...r }, 'label', { get() { log.push('label'); return 'Button'; }, enumerable: true }) : r)), ['button']);
  check('a kidOf getter', (log) => base().map((r, i) => (i === 1 ? Object.defineProperty({ ...r }, 'kidOf', { get() { log.push('kidOf'); return 's'; } }) : r)), []);
  check('a label with toString', (log) => base().map((r, i) => (i === 1 ? { ...r, label: { toString() { log.push('toString'); return 'Text'; } } } : r)), ['zz']);
  check('a label whose toString throws', () => base().map((r, i) => (i === 4 ? { ...r, hay: { toString() { throw new RangeError('no words'); } } } : r)), ['zz']);
  check('a row from a class with a getter', (log) => { class Row { constructor(r) { Object.assign(this, r); } get on() { log.push('on'); return false; } } return base().map((r) => new Row(r)); }, ['zz']);
  check('a hole in rows', () => { const r = base(); delete r[3]; return r; }, ['zz']);
  check('a null row', () => { const r = base(); r[3] = null; return r; }, []);
  check('a getter at a place in rows', (log) => { const r = base(); const c = r[4]; Object.defineProperty(r, 4, { get() { log.push('row 4'); return c; } }); return r; }, ['zz']);
  check('words with a getter', base, (log) => Object.defineProperty([], 0, { get() { log.push('word 0'); return 'zz'; }, enumerable: true }));
  check('words holding an object', base, (log) => [{ toString() { log.push('word'); return 'zz'; } }]);
  check('a folded set with its own has', base, ['zz'], (log) => ({ has(k) { log.push(`has ${String(k)}`); return k === 's'; } }));
  check('rows that are not an array', () => 'rows', []);

  // Outside code that changes a row between two questions: main asked again and saw the change. Each side gets fresh
  // rows, folds and words from setup(log), so a change on one side never reaches the other.
  const checkWith = (what, setup) => {
    const logA = [], logB = [];
    const a = outcome(() => mainFolded(...setup(logA)));
    const b = outcome(() => foldedRows(...setup(logB)));
    same(`${what}: outcome`, b, a);
    same(`${what}: reads`, logB, logA);
    // The block selected midway keeps its row in main; one answer kept from before the change would hide it.
    if (a[0] !== 'ok' || !a[1].includes('b') || a[1].includes('a')) say(`${what}: main shows ${JSON.stringify(a)}, want b shown and a hidden`);
  };
  const selectsB = (rows, log, at) => { let n = 0; return () => { n++; log.push(`call ${n}`); if (n === at) rows[2].on = true; }; };
  checkWith('a folded.has that selects a block on its second call', (log) => {
    const rows = base(), hit = selectsB(rows, log, 2);
    return [rows, { has(k) { hit(); return k === 's'; } }, []];
  });
  checkWith('a Set subclass whose has selects a block', (log) => {
    const rows = base(), hit = selectsB(rows, log, 2);
    class Folds extends Set { has(k) { hit(); return super.has(k); } }
    return [rows, new Folds(['s']), []];
  });
  checkWith('an id getter that selects a block', (log) => {
    const rows = base(), hit = selectsB(rows, log, 2), a = rows[1];
    Object.defineProperty(a, 'id', { get() { hit(); return 'a'; }, enumerable: true });
    return [rows, new Set(['s']), []];
  });

  // Built-ins replaced or deleted while the rows are read: main's reads, and its error, are kept. These run in a child
  // Node: deleting Array[Symbol.species] or replacing Array.prototype.some turns off V8's fast paths for the whole
  // process even once put back, and the case files after this one then ran out of stack (md-html-paste-linear).
  const child = `
    import { foldedRows } from ${JSON.stringify(new URL('../../../app/src/layers-fold.js', import.meta.url).href)};
    import { shownRows, matchRow } from ${JSON.stringify(new URL('../../../app/src/layers-filter.js', import.meta.url).href)};
    const mainOpened = (rows, id, words) => rows.some((r) => r.kidOf === id && (r.on || (words.length && matchRow(r, words))));
    const mainFolded = (rows, folded, words) => {
      const keep = shownRows(rows, words);
      for (const r of rows) if (r.kidOf && folded.has(r.kidOf) && !mainOpened(rows, r.kidOf, words)) keep.delete(r.id);
      return keep;
    };
    const base = () => [
      { id: 's', label: 'Stack', type: 'stack' }, { id: 'a', label: 'Text', type: 'text', hay: 'apple', kidOf: 's' },
      { id: 'b', label: 'Button', type: 'button', kidOf: 's' }, { id: 't', label: 'Stack', type: 'stack' },
      { id: 'c', label: 'Image', type: 'image', hay: 'pear', kidOf: 't' }, { id: 'd', label: 'Line', type: 'line' },
    ];
    const outcome = (f) => { try { return ['ok', [...f()].sort()]; } catch (e) { return ['throws', e?.constructor?.name, String(e?.message)]; } };
    const patched = (target, key, desc, f) => {
      const had = Object.getOwnPropertyDescriptor(target, key);
      try { if (desc) Object.defineProperty(target, key, desc); else delete target[key]; return f(); }
      finally { if (had) Object.defineProperty(target, key, had); else delete target[key]; }
    };
    const some = Array.prototype.some, has = Set.prototype.has, out = [];
    const both = (what, target, key, descOf) => {
      const logA = [], logB = [];
      const a = patched(target, key, descOf(logA), () => outcome(() => mainFolded(base(), new Set(['s']), ['zz'])));
      const b = patched(target, key, descOf(logB), () => outcome(() => foldedRows(base(), new Set(['s']), ['zz'])));
      out.push({ what, a, b, logA, logB });
    };
    both('Array[Symbol.species] deleted', Array, Symbol.species, () => null);
    both('a throwing getter in place of Array.prototype.some', Array.prototype, 'some', () => ({ get() { throw new TypeError('some is not to be read'); }, configurable: true }));
    both('a counting Array.prototype.some', Array.prototype, 'some', (log) => ({ value(...a) { log.push('some'); return some.apply(this, a); }, configurable: true, writable: true }));
    both('a counting Set.prototype.has', Set.prototype, 'has', (log) => ({ value(k) { log.push('has ' + String(k)); return has.call(this, k); }, configurable: true, writable: true }));
    // Rows with their own some or iterator, or of an Array subclass, also turn a V8 fast path off for the process.
    const rowCase = (what, make) => {
      const logA = [], logB = [];
      const a = outcome(() => mainFolded(make(logA), new Set(['s']), ['zz']));
      const b = outcome(() => foldedRows(make(logB), new Set(['s']), ['zz']));
      out.push({ what, a, b, logA, logB });
    };
    rowCase('rows with their own some', (log) => { const r = base(); r.some = function (f) { log.push('some'); return some.call(this, f); }; return r; });
    rowCase('rows with their own iterator', (log) => { const r = base(); r[Symbol.iterator] = function* () { log.push('iterate'); yield* Array.prototype.values.call(this); }; return r; });
    rowCase('rows of an Array subclass', (log) => { class Rows extends Array { some(f) { log.push('sub some'); return super.some(f); } } return Rows.from(base()); });
    process.stdout.write(JSON.stringify(out));
  `;
  let results = [];
  try {
    results = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', child], { encoding: 'utf8', timeout: 60000 }));
  } catch (e) { say(`the built-in cases' child Node failed: ${String(e?.message).slice(0, 300)}`); }
  const want = { 'Array[Symbol.species] deleted': ['ok', []], 'a throwing getter in place of Array.prototype.some': ['throws', 'TypeError', 'some is not to be read'] };
  if (results.length !== 7) say(`the built-in cases' child Node gave ${results.length} cases, want 7`);
  for (const { what, a, b, logA, logB } of results) {
    same(`${what}: outcome`, b, a);
    same(`${what}: reads`, logB, logA);
    if (want[what]) same(`${what}: main's outcome`, a, want[what]);
    else if (!logA.length) say(`${what} was never called by main, so it holds nothing`);
  }

  // NaN is no stack in rowsShown: === never matched it, so a NaN row draws no arrow and counts no blocks.
  {
    const rows = [{ id: 's', label: 'Stack' }, { id: 'n1', kidOf: NaN }, { id: 'n2', kidOf: NaN }];
    const nanPanel = fakePanel(['s', NaN]), nanApi = bindLayersFold(nanPanel, { redraw() {} });
    same('rowsShown with NaN stack ids', [nanApi.rowsShown(rows, []).size, drawn(nanPanel)], [3, []]);
    same('rowsShown with NaN stack ids and a word', [nanApi.rowsShown(rows, ['zz']).size, drawn(nanPanel)], [0, []]);
  }
};
