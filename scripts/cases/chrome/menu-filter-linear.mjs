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

  // Pressing chips and a redraw. apply asked has.includes for every picked chip of every item, and a redraw asked
  // kept.includes for every chip, each reading the whole list: an item carrying all 18,278 marks with every chip pressed
  // took about 1.3 s a press and 1.4 s a redraw. Sets now answer; the items shown and the chips pressed are as before.
  // A fake page whose items have the given texts, with its click handler and body observer caught.
  function page(texts) {
    let r = null, click = null;
    const observers = [];
    const its = texts.map((t) => ({ hidden: false, hasAttribute: () => false, querySelectorAll: () => [{ textContent: t }] }));
    const sec = { hidden: false, querySelectorAll: (q) => (q === '.menu-item' ? its : []) };
    const b = {
      dataset: {}, closest: () => ({ id: 'block-menu3' }),
      querySelector: (q) => (q === ':scope > .menu-filter' ? r : q === ':scope > .menus' ? { before(x) { rowQueries(x); r = x; } } : null),
      querySelectorAll: (q) => (q === '.menus .menu-item' ? its : q === '.menus > .menu .menu-section' ? [sec] : []),
    };
    const w = { MutationObserver: class { constructor(f) { observers.push(f); } observe() {} } };
    bindMenuFilter({ defaultView: w, body: {}, createElement: el, contains: () => true, addEventListener(t, f) { if (t === 'click') click = f; },
      querySelectorAll: (q) => (q === '.menu-block' ? [b] : []) }, marksOf, MARK_NAMES);
    const chips = () => (r?.children || []).filter((c) => c.className === 'menu-filter-chip');
    return {
      its, sec, chips,
      press(mark) { const c = chips().find((x) => x.dataset.mark === mark); c.closest = () => b; c.classList = { contains: () => false }; click({ target: { closest: () => c } }); },
      redraw() { r = null; observers[0](); },
    };
  }
  const big = page([`Soup (${all.join(',')})`, 'Tea']);
  if (big.chips().length !== n) say(`the big page has ${big.chips().length} chips, want ${n}`);
  for (const c of big.chips().slice(1)) c.attrs['aria-pressed'] = 'true';
  timed('pressing the last of 18,278 chips', () => big.press('A'), 300);
  same('every chip pressed: the item with every mark shows, Tea hides', big.its.map((i) => i.hidden), [false, true]);
  timed('a redraw keeping 18,278 pressed chips', () => big.redraw(), 400);
  const kept = big.chips();
  same('the redraw keeps every chip pressed', [kept.length, kept.filter((c) => c.attrs['aria-pressed'] === 'true').length], [n, n]);

  // A small menu: the items shown and the chips kept for each pick are as before.
  const small = page(['Soup (V)', 'Salad (V, GF)', 'Stew (XL) /gf/', 'Tea']);
  small.press('V');
  same('V shows Soup and Salad', small.its.map((i) => i.hidden), [false, false, true, true]);
  small.press('GF');
  same('V and GF show Salad', small.its.map((i) => i.hidden), [true, false, true, true]);
  small.press('XL');
  same('V, GF and XL show none and fold the section', [small.its.map((i) => i.hidden), small.sec.hidden], [[true, true, true, true], true]);
  small.press('V');
  same('GF and XL show Stew', small.its.map((i) => i.hidden), [true, true, false, true]);
  small.redraw();
  same('a redraw keeps GF and XL pressed', small.chips().map((c) => [c.dataset.mark, c.attrs['aria-pressed']]), [['V', 'false'], ['GF', 'true'], ['XL', 'true']]);

  same('null and plain words carry none', [marksOf(null), marksOf(undefined), marksOf('Tea / no marks'), marksOf('(add)')], [[], [], [], []]);
};
