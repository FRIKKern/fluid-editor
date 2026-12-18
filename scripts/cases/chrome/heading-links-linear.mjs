// scripts/cases/chrome/heading-links-linear.mjs: anchorHeadings (heading-links.js) names a page of many alike headings in
// linear time. Each heading's id was found by trying base, base-2, base-3 … from the start, so the 8,000th 'Intro' tried
// 8,000 ids, and it ran twice (the old '#' link ids first): 8,000 alike headings took over a second and 16,000 about 5 s,
// growing with the square of the count. headingSlug now goes on from where the count for that base stopped; the ids read
// as before. The page here is a small stand-in DOM: headings with their words, tag, id and whether they sit in an editor
// or a header/footer/accordion. The ids before are the same headingSlug with anchorHeadings' memory left out.
import { anchorHeadings, bindHeadingLinks, headingSlug } from '../../../app/src/heading-links.js';

class H {
  constructor(tag, text, { id = '', editing = false, noCopy = false } = {}) {
    Object.assign(this, { tag, textContent: text, id, editing, noCopy, aliases: [] });
  }
  closest(sel) { return (sel === '[contenteditable]' ? this.editing : this.noCopy) ? {} : null; }
  matches(sel) { if (sel !== 'h5, h6') throw new Error(`unexpected selector ${sel}`); return this.tag === 'h5' || this.tag === 'h6'; }
  prepend(n) { this.aliases.unshift(n); }
}
const page = (heads, others = []) => ({
  querySelectorAll: (sel) => (sel === '[id]' ? [...others, ...heads].filter((e) => e.id) : heads),
  createElement: () => ({ setAttribute(k, v) { this[k] = v; } }),
});
const ids = (heads) => heads.map((h) => [h.id, ...h.aliases.map((a) => `${a.id}|${a.className}|${a['aria-hidden']}`)].join(' '));
// The same page named twice: by anchorHeadings as it is, and with headingSlug called as before (no memory).
const both = (make) => {
  const a = make(), b = make();
  anchorHeadings(page(a.heads, a.others), headingSlug);
  anchorHeadings(page(b.heads, b.others), (text, taken, legacy) => headingSlug(text, taken, legacy));
  return [ids(a.heads), ids(b.heads)];
};

const slugCases = ({ errors }) => {
  const say = (what) => errors.push(`heading links linear: ${what}`);
  const timed = (what, n, make, want) => {
    const { heads, others } = make();
    const t = performance.now();
    anchorHeadings(page(heads, others), headingSlug);
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    const got = ids(heads);
    const i = got.findIndex((g, k) => g !== want(k));
    if (got.length !== n) say(`${what}: got ${got.length} headings, want ${n}`);
    else if (i >= 0) say(`${what}: heading ${i} is ${JSON.stringify(got[i])}, want ${JSON.stringify(want(i))}`);
  };
  const N = 16000;
  timed(`${N} headings 'Intro'`, N, () => ({ heads: Array.from({ length: N }, () => new H('h2', 'Intro')) }), (k) => (k ? `intro-${k + 1}` : 'intro'));
  // The old '#' ids differ from the new ones ('— Intro —' was '-intro-'), so each heading sets its own free and gets an alias.
  timed(`${N} headings '— Intro —'`, N, () => ({ heads: Array.from({ length: N }, () => new H('h3', '— Intro —')) }),
    (k) => `${k ? `intro-${k + 1}` : 'intro'} ${k ? `-intro--${k + 1}` : '-intro-'}|fe-hlink-alias|true`);
  // h5 and h6 (no '#') take no old id; ids already on the page are kept clear of.
  timed(`${N} h6 'Intro' with intro-2 to intro-11 taken`, N, () => ({
    heads: Array.from({ length: N }, () => new H('h6', 'Intro')),
    others: Array.from({ length: 10 }, (_, i) => ({ id: `intro-${i + 2}` })),
  }), (k) => (k ? `intro-${k + 11}` : 'intro'));

  // Ids as before on mixed pages: decomposed and composed accents (the old ids keep no mark), dashes at the edges, words
  // that end in a number like another heading's id, a heading that already has an id, ones in an editor or a footer.
  const WORDS = ['Intro', 'intro 2', 'Intro-2', 'Intro-2-2', '— Intro —', ' Intro ', 'Café', 'Café', 'cafe', 'café-2', '!!!', '',
    'Intro-02', 'Intro-1', 'section', '- a -', 'A', 'a-2', 'a 3', 'Über uns', 'Über uns', '— Café —'];
  let seed = 7;
  const rand = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let round = 0; round < 300; round++) {
    const plan = Array.from({ length: 1 + rand(40) }, () => [
      `h${1 + rand(6)}`, WORDS[rand(WORDS.length)],
      { id: rand(8) ? '' : ['intro', 'intro-3', 'café', 'cafe', 'section-2', 'a-2'][rand(6)], editing: !rand(12), noCopy: !rand(6) },
    ]);
    const others = Array.from({ length: rand(4) }, () => ({ id: ['intro-2', '-intro-', 'cafe-2', 'section', 'a', '-a-'][rand(6)] }));
    const [got, want] = both(() => ({ heads: plan.map(([t, w, o]) => new H(t, w, o)), others: others.map((o) => ({ ...o })) }));
    if (JSON.stringify(got) !== JSON.stringify(want)) { say(`mixed page ${round}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); break; }
  }
  // Called alone, headingSlug reads as before: a taken id numbered on, nothing taken, and a missing taken still throws.
  const taken = new Set(['our-team', 'our-team-2', 'our-team-4']);
  const got = [headingSlug('Our Team', taken), headingSlug('Our Team', taken), headingSlug('— Our Team —', new Set(), true), headingSlug('', new Set())];
  if (JSON.stringify(got) !== '["our-team-3","our-team-5","-our-team-","section"]') say(`headingSlug alone: ${JSON.stringify(got)}`);
  // With anchorHeadings' memory, a free id is taken only when it is one of base's numbers (2 or more, no leading 0) below
  // where the count stands; otherwise the count goes on, as the old walk from base-2 would.
  for (const [free, want] of [['intro-2', 'intro-2'], ['intro-1', 'intro-4'], ['intro-03', 'intro-4'], ['intro-2x', 'intro-4'], ['introx2', 'intro-4'], ['intro-9', 'intro-4'], [undefined, 'intro-4']]) {
    const set = new Set(['intro', 'intro-3', ...(free === 'intro-2' ? [] : ['intro-2'])]);
    const old = headingSlug('Intro', new Set(set));
    const now = headingSlug('Intro', set, undefined, new Map([['intro', 4]]), free);
    if (now !== want || old !== want) say(`headingSlug with ${free} free: got ${now}, before ${old}, want ${want}`);
  }
  let threw = '';
  try { headingSlug('Intro'); } catch (e) { threw = e.constructor.name; }
  if (threw !== 'TypeError') say(`headingSlug with no taken threw ${threw || 'nothing'}, want TypeError`);
};

// bindHeadingLinks raises a heading's block over a later block that covers its '#' (fe-hlink-lift). Each '#' read every
// block in its grid, box and style: 8,000 headings in one grid read 64 million boxes and styles, growing with the square
// of the count (4,000 in this stand-in DOM took over 3 s each on main, 16,000 about a minute; a browser's getComputedStyle per pair costs far more).
// Each grid is now read once and a '#' asks two interval trees. The lifts must read as before: 'before' is bindHeadingLinks
// with the old loop put back in its text, run on the same random grids (overlapping blocks, equal and 'auto' z-index,
// several headings in one block, lifted blocks covering later ones, boxes of no width, NaN or endless, non-block children,
// a block that is not among its parent's children, and boxes or styles that throw, some only once their block is lifted).
class CL { constructor(c) { this.s = new Set(c); } add(...a) { for (const x of a) this.s.add(x); } remove(...a) { for (const x of a) this.s.delete(x); } contains(x) { return this.s.has(x); } }
let boxes = 0, styles = 0;
class El {
  constructor(tag, cls = []) { Object.assign(this, { tag, classList: new CL(cls), children: [], parentElement: null, id: '', textContent: '', box: null }); this.style = { setProperty() {} }; }
  append(...k) {
    for (const c of k) {
      c.parentElement = this; this.children.push(c);
      if (c.tag === 'button' && this.pt) { const { x, y, w } = this.pt; c.box = { left: x - w / 2, right: x + w / 2, width: w, top: y - 5, bottom: y + 5, height: 10 }; }
    }
  }
  prepend(c) { c.parentElement = this; this.children.unshift(c); }
  setAttribute() {} addEventListener() {} querySelector() { return null; } matches() { return false; }
  closest(sel) { if (sel !== '.fe-block') return null; for (let e = this; e; e = e.parentElement) if (e.classList.contains('fe-block')) return e; return null; }
  getBoundingClientRect() { boxes++; if (this.boom) throw new RangeError(`box ${this.name} gone`); return { ...this.box }; }
}
const makeDoc = (grids, heads) => {
  const btns = [];
  const doc = {
    head: new El('head'), body: new El('body', ['is-preview']), documentElement: Object.assign(new El('html'), { clientWidth: 1e9 }),
    createElement: (t) => { const e = new El(t); if (t === 'button') btns.push(e); return e; },
    querySelectorAll: (sel) => (sel === '.fe-hlink' ? btns : []), getElementById: () => null,
  };
  doc.defaultView = {
    getComputedStyle: (e) => { styles++; return { get zIndex() { if (e.zBoom || (e.zLate && e.classList.contains('fe-hlink-lift'))) throw new SyntaxError(`z ${e.name} gone`); return e.style.zIndex ?? e.z; }, getPropertyValue: () => '', scrollPaddingTop: '0' }; },
    location: { hash: '', href: 'x' }, requestAnimationFrame() {}, addEventListener() {}, MutationObserver: class { observe() {} }, navigator: {}, setTimeout() {}, clearTimeout() {},
  };
  return { doc, anchor: () => { for (const h of heads) h.id ||= 'h'; return { heads, copyable: heads }; }, grids };
};
const lifts = (grids) => grids.map((g) => (g.all ?? g.children).map((e) => `${e.classList.contains('fe-hlink-lift') ? 'L' : '-'}${e.style.zIndex ?? ''}`).join(',')).join(' | ');
const src = bindHeadingLinks.toString();
const from = src.indexOf('    const grids = new Map();'), to = src.indexOf('    // The ids are new');
const OLD = `    for (const b of all) {
      const blk = b.parentElement?.closest('.fe-block');
      if (!blk?.parentElement) continue;
      const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, own = zOf(blk);
      if (!q.width) continue;
      let after = false, over = null;
      for (const e of blk.parentElement.children) {
        if (e === blk) { after = true; continue; }
        if (!e.classList.contains('fe-block')) continue;
        const r = e.getBoundingClientRect(), z = zOf(e);
        if ((z > own || (z === own && after)) && x > r.left && x < r.right && y > r.top && y < r.bottom) over = Math.max(over ?? z, z);
      }
      if (over !== null) { blk.classList.add('fe-hlink-lift'); blk.style.zIndex = String(over + 1); }
    }
`;
// On main the loop is still the old one, so the function is its own 'before'.
const before = from >= 0 && to > from ? new Function(`return ${src.slice(0, from)}${OLD}${src.slice(to)}`)() : bindHeadingLinks;
const run = (fn, page) => { const { doc, anchor, grids } = page(); let threw = ''; try { fn(doc, headingSlug, anchor); } catch (e) { threw = `${e.constructor.name}: ${e.message}`; } return `${lifts(grids)} ${threw}`; };

const liftCases = ({ errors }) => {
  const say = (what) => errors.push(`heading links lift: ${what}`);
  if (before === bindHeadingLinks && from >= 0) say('could not put the old loop back in bindHeadingLinks');
  // A tall column: each block reaches into the next, whose '#' then sits in the one after (all at z 0, so each is lifted
  // to 1 but the last); and a wide row, so the other axis is the one that few blocks cross.
  const stack = (n, row) => () => {
    const g = new El('div'), heads = [];
    for (let i = 0; i < n; i++) {
      const b = new El('div', ['fe-block']); b.z = '0';
      b.box = row ? { left: i * 100, right: i * 100 + 150, top: 0, bottom: 100 } : { left: 0, right: 100, top: i * 100, bottom: i * 100 + 150 };
      const h = new El('h2'); h.pt = row ? { x: i * 100 + 120, y: 50, w: 24 } : { x: 50, y: i * 100 + 120, w: 24 };
      b.append(h); g.append(b); heads.push(h);
    }
    return makeDoc([g], heads);
  };
  const N = 4000, want = `${Array.from({ length: N }, (_, i) => (i < N - 1 ? 'L1' : '-')).join(',')} `;
  for (const row of [false, true]) {
    boxes = 0; styles = 0;
    const t = performance.now(), got = run(bindHeadingLinks, stack(N, row));
    const ms = performance.now() - t;
    if (ms > 1000) say(`${N} headings in a ${row ? 'row' : 'column'} took ${Math.round(ms)} ms`);
    if (boxes > 3 * N || styles > 4 * N) say(`${N} headings in a ${row ? 'row' : 'column'} read ${boxes} boxes and ${styles} styles`);
    if (got !== want) say(`${N} headings in a ${row ? 'row' : 'column'}: ${got.slice(0, 80)}…, want ${want.slice(0, 80)}…`);
  }
  // Random grids, read as before (lifts, z-index, and what is thrown).
  let seed = 11;
  const rand = (n) => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) % n; };
  const Z = ['0', '1', '2', 'auto', '-1', '3px', '', undefined, '1e3'];
  let lifted = 0, thrown = 0;
  // Fixed pages first: a grid's first '#' does not read its own block (here its box throws), nor does a second '#' in it; and a lifted block's z-index
  // (here throwing once lifted) is read only at the grid's next '#' in another block, so the next grid still lifts.
  const B = (o) => ({ block: true, z: '0', box: { left: 0, right: 100, top: 0, bottom: 100 }, heads: [], ...o }), at = [{ x: 50, y: 50, w: 24 }];
  const FIXED = [
    { grids: [[B({ heads: at, boom: true }), B({})]] },
    { grids: [[B({ heads: at, zLate: true }), B({})], [B({ heads: at }), B({})]] },
    { grids: [[B({ heads: at, zLate: true }), B({ heads: at }), B({})]] },
    { grids: [[B({ heads: [...at, ...at], boom: true }), B({})]] },
    // Spans one float wide or whose edges add up past the largest number: their middle is an edge, and the tree's build
    // ran on until the stack gave out (RangeError).
    { grids: [[B({ heads: at }), B({ box: { left: 1, right: 1 + Number.EPSILON, top: 1, bottom: 1 + Number.EPSILON } }),
      B({ box: { left: 0, right: 100, top: 50, bottom: 50 + 2 ** -46 } }), B({ box: { left: 1e308, right: 1.7e308, top: 0, bottom: 100 } }),
      B({ box: { left: -1.7e308, right: -1e308, top: -1.7e308, bottom: 1.7e308 } }), B({})]] },
  ];
  for (let round = 0; round < 600 + FIXED.length; round++) {
    const plan = round < FIXED.length ? FIXED[round] : { grids: Array.from({ length: 1 + rand(3) }, () => Array.from({ length: rand(14) }, () => ({
      block: rand(7) > 0, z: Z[rand(Z.length)], inline: rand(6) ? undefined : Z[rand(4)],
      box: rand(20) ? { left: rand(8) * 10, right: rand(8) * 10 + rand(5) * 10, top: rand(8) * 10, bottom: rand(8) * 10 + rand(5) * 10 }
        : [{ left: NaN, right: 50, top: 0, bottom: 50 }, { left: -Infinity, right: Infinity, top: 0, bottom: 50 }, { left: 0, right: 50, top: 10, bottom: Infinity }][rand(3)],
      heads: Array.from({ length: rand(3) }, () => ({ x: rand(9) * 10 - 5 + rand(3) * 5, y: rand(9) * 10 - 5 + rand(3) * 5, w: [24, 24, 24, 0, NaN][rand(5)] })),
      boom: !rand(600), zBoom: !rand(600), ghost: !rand(20), zLate: !rand(25),
    }))), loose: rand(5) === 0 };
    const page = () => {
      const grids = [], heads = [];
      for (const kids of plan.grids) {
        const g = Object.assign(new El('div'), { all: [] });
        for (const k of kids) {
          const b = new El('div', k.block ? ['fe-block'] : []); Object.assign(b, { z: k.z, box: k.box, boom: k.boom, zBoom: k.zBoom, zLate: k.zLate, name: `${grids.length}.${g.all.length}` });
          if (k.inline !== undefined) b.style.zIndex = k.inline;
          const w = new El('div'); b.append(w);
          for (const pt of k.heads) { const h = new El('h3'); h.pt = pt; w.append(h); heads.push(h); }
          // A ghost block names the grid as its parent but is not among its children.
          if (k.ghost) b.parentElement = g; else g.append(b);
          g.all.push(b);
        }
        grids.push(g);
      }
      if (plan.loose) { const b = new El('div', ['fe-block']); const h = new El('h2'); h.pt = { x: 1, y: 1, w: 24 }; b.append(h); heads.push(h); }
      return makeDoc(grids, heads);
    };
    const got = run(bindHeadingLinks, page), old = run(before, page);
    if (got !== old) { say(`${round < FIXED.length ? 'fixed' : 'random'} grid ${round}: got ${got}, want ${old}`); break; }
    const wantFixed = ['L1,- ', 'L1,- | L1,- ', 'L1,-,- SyntaxError: z 0.0 gone', 'L1,- ', 'L1,-,-,-,-,- '][round];
    if (wantFixed && got !== wantFixed) say(`fixed grid ${round}: got ${got}, want ${wantFixed}`);
    if (got.includes('L')) lifted++;
    if (/Error/.test(got)) thrown++;
  }
  if (lifted < 200 || thrown < 10) say(`random grids lifted on ${lifted} and threw on ${thrown}, too few to compare`);
};

export default (helpers) => { slugCases(helpers); liftCases(helpers); };
