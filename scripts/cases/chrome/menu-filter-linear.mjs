// scripts/cases/chrome/menu-filter-linear.mjs: a published Menu's filter chips (menu-filter.js) gather its marks in linear
// time. marksOf asked out.includes for every mark it read, and the chip row asked found.includes for every mark of every
// item, each reading the whole list so far, so time grew with the square of the different marks: 18,000 of them took
// about 1.2 s in marksOf alone, read again for every item on every chip press. A Set now says which are found already;
// the marks and their order are as before.
import { marksOf, bindMenuFilter, MARK_NAMES } from '../../../app/src/menu-filter.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`menu filter linear: ${what}`);
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) say(`${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };

  // Every capital mark of one to three letters: 18,278 different ones.
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', all = [...L];
  for (const a of L) for (const b of L) all.push(a + b);
  for (const a of L) for (const b of L) for (const c of L) all.push(a + b + c);

  const timed = (what, f, budget) => {
    const t = performance.now();
    const got = f();
    const ms = performance.now() - t;
    if (ms > budget) say(`${what} took ${Math.round(ms)} ms`);
    return got;
  };
  const n = all.length;
  same('18,278 marks in one bracket', timed('18,278 marks in one bracket', () => marksOf(`Soup (${all.join(', ')})`), 400), all);
  same('18,278 bracketed marks', timed('18,278 bracketed marks', () => marksOf(all.map((m) => `(${m})`).join(' ')), 400), all);
  same('18,278 marks, each twice', timed('18,278 marks, each twice', () => marksOf(`${all.map((m) => `(${m})`).join(' ')} (${all.join(',')})`), 600), all);
  same('known marks in any case after them', marksOf(`(${all.slice(0, 3).join(',')}) /gf/ (vg) (v)`), [...all.slice(0, 3), 'GF', 'VG', 'V']);

  // The chip row on a fake page: one Menu block of 18,278 items, each with its own mark. The row's chips are every mark
  // once, in the items' order, and building it reads each mark once.
  const el = (tag) => ({
    tag, children: [], attrs: {}, dataset: {}, hidden: false, textContent: '',
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
    append(...c) { this.children.push(...c); }, querySelector: () => null, querySelectorAll: () => [],
  });
  const items = all.map((m) => ({ hidden: false, hasAttribute: () => false, querySelectorAll: () => [{ textContent: `Dish (${m})` }] }));
  let row = null;
  const menus = { before(r) { row = r; } };
  const block = {
    dataset: {}, closest: () => ({ id: 'block-menu1' }),
    querySelector(q) {
      if (q === ':scope > .menu-filter') return row;
      if (q === ':scope > .menus') return menus;
      return null;
    },
    querySelectorAll(q) { return q === '.menus .menu-item' ? items : []; },
  };
  const win = { MutationObserver: class { observe() {} } };
  const doc = { defaultView: win, body: {}, createElement: el, addEventListener() {}, querySelectorAll: (q) => (q === '.menu-block' ? [block] : []) };
  // apply() reads the row's chips, Clear and count line through the row itself.
  const rowQueries = (r) => {
    r.querySelectorAll = (q) => (q.startsWith('.menu-filter-chip') ? r.children.filter((c) => c.className === 'menu-filter-chip' && (!q.includes('true') || c.attrs['aria-pressed'] === 'true')) : []);
    r.querySelector = (q) => r.children.find((c) => `.${c.className}` === q) ?? null;
  };
  const before = menus.before;
  menus.before = (r) => { rowQueries(r); before(r); };
  timed('the chip row of 18,278 items', () => bindMenuFilter(doc, marksOf, MARK_NAMES), 600);
  const chips = row ? row.children.filter((c) => c.className === 'menu-filter-chip') : [];
  same('the chip row has every mark once, in order', [chips.length, chips.slice(0, 3).map((c) => c.dataset.mark), chips.at(-1)?.dataset.mark], [n, ['A', 'B', 'C'], 'ZZZ']);
  same('a known mark is named', bindRow(['Soup (V)', 'Salad (gf) (V)', 'Tea / no marks', 'Stew (XL)']), [['V', 'Vegetarian'], ['GF', 'Gluten free'], ['XL', 'XL']]);

  // A small page with the given item texts (a window of its own: the script binds once a window): its chips as [mark, name].
  function bindRow(texts) {
    let r = null;
    const its = texts.map((t) => ({ hidden: false, hasAttribute: () => false, querySelectorAll: () => [{ textContent: t }] }));
    const b = {
      dataset: {}, closest: () => ({ id: 'block-menu2' }),
      querySelector: (q) => (q === ':scope > .menu-filter' ? r : q === ':scope > .menus' ? { before(x) { rowQueries(x); r = x; } } : null),
      querySelectorAll: (q) => (q === '.menus .menu-item' ? its : []),
    };
    bindMenuFilter({ ...doc, defaultView: { MutationObserver: win.MutationObserver }, querySelectorAll: (q) => (q === '.menu-block' ? [b] : []) }, marksOf, MARK_NAMES);
    return (r?.children || []).filter((c) => c.className === 'menu-filter-chip').map((c) => [c.dataset.mark, c.textContent]);
  }

  // The old marksOf, kept as the reference: out.includes for each mark.
  const reference = (text) => {
    const known = { V: 1, VG: 1, VE: 1, GF: 1, DF: 1, N: 1, S: 1 }, out = [];
    for (const m of String(text ?? '').matchAll(/\(([A-Za-z]{1,3}(?:\s*,\s*[A-Za-z]{1,3})*)\)|(?:^|\s)\/([A-Za-z]{1,3})\/(?=\s|$|[.,;])/g)) {
      for (const raw of (m[1] ?? m[2]).split(/\s*,\s*/)) {
        const k = raw.toUpperCase();
        if ((known[k] || (m[1] && raw === k)) && !out.includes(k)) out.push(k);
      }
    }
    return out;
  };
  // Seeded (mulberry32) short texts of brackets, slashes, commas and marks in both cases.
  let seed = 271;
  const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const parts = ['(', ')', '/', ',', ', ', ' ', 'V', 'v', 'GF', 'gf', 'Vg', 'XL', 'ABC', 'abcd', 'N', 'S', 'DF', '.', ';', '\n', 'Tea', 'é',
    '(V)', '(gf)', '(V, GF)', '(XL)', '(XL,V)', ' /gf/ ', ' /V/', '(V,', 'GF)', '(add)', ' (N) '];
  let diffs = 0, found = 0, repeats = 0;
  for (let i = 0; i < 20000; i++) {
    let s = '';
    for (let k = Math.floor(rand() * 20); k > 0; k--) s += parts[Math.floor(rand() * parts.length)];
    const got = marksOf(s), want = reference(s);
    if (JSON.stringify(got) !== JSON.stringify(want) && ++diffs <= 3) say(`seeded text ${JSON.stringify(s)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
    if (want.length) found++;
    // A text naming a mark it already named: the duplicate path is reached.
    const all2 = [...s.matchAll(/\(([A-Za-z]{1,3}(?:\s*,\s*[A-Za-z]{1,3})*)\)/g)].flatMap((m) => m[1].split(/\s*,\s*/).map((x) => x.toUpperCase()));
    if (all2.length > new Set(all2).size) repeats++;
  }
  if (diffs) say(`${diffs} of 20,000 seeded texts read otherwise`);
  // No skip-pass: the seeded texts find marks and name some twice.
  if (found < 2000 || repeats < 200) say(`seeded texts reach too few cases: ${found} with marks, ${repeats} naming a mark twice`);
  same('null and plain words carry none', [marksOf(null), marksOf(undefined), marksOf('Tea / no marks'), marksOf('(add)')], [[], [], [], []]);
};
