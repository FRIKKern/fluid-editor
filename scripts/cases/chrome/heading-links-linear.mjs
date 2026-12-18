// scripts/cases/chrome/heading-links-linear.mjs: anchorHeadings (heading-links.js) names a page of many alike headings in
// linear time. Each heading's id was found by trying base, base-2, base-3 … from the start, so the 8,000th 'Intro' tried
// 8,000 ids, and it ran twice (the old '#' link ids first): 8,000 alike headings took over a second and 16,000 about 5 s,
// growing with the square of the count. headingSlug now goes on from where the count for that base stopped; the ids read
// as before. The page here is a small stand-in DOM: headings with their words, tag, id and whether they sit in an editor
// or a header/footer/accordion. The ids before are the same headingSlug with anchorHeadings' memory left out.
import { anchorHeadings, headingSlug } from '../../../app/src/heading-links.js';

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

export default ({ errors }) => {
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
