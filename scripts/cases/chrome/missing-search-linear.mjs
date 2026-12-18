// scripts/cases/chrome/missing-search-linear.mjs: Page Not Found's Search the site rows (pageWords in missing-search.js) read a
// page's Text in linear time. Its words cut tags with .replace(/<[^>]+>/g, ' '), which V8 tries at every '<' and, with no '>'
// after it, runs on to the text's end: 40,000 '<' in a Text took about 0.6 s and 80,000 about 4 s, growing with the square of
// the run. Tags are now cut by a walk that stops once no '>' is left; the words read as before.
import { pageWords } from '../../../app/src/missing-search.js';

// The words as the regex wrote them, for the short texts and the fuzz below.
const before = (model) => {
  const plain = (h) => String(h ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const out = [];
  const walk = (b) => {
    if (b?.type === 'text') out.push(plain(b.html));
    else if (b?.type === 'button' && b.label) out.push(String(b.label));
    for (const c of b?.children || []) walk(c);
  };
  for (const s of model?.sections || []) for (const b of s.blocks || []) walk(b);
  return out.join(' ').split(/\s+/).filter((w) => w && !w.includes('@')).join(' ').slice(0, 4000);
};
const text = (...htmls) => ({ sections: [{ blocks: htmls.map((html) => ({ type: 'text', html })) }] });
const outcome = (f, model) => { try { return `ok ${JSON.stringify(f(model))}`; } catch (e) { return `${e?.constructor?.name}: ${e?.message}`; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`missing search linear: ${what}`);
  const fast = (what, model, want) => {
    const t = performance.now();
    const got = pageWords(model);
    const ms = performance.now() - t;
    if (ms > 250) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${JSON.stringify(got.slice(0, 120))}, want ${JSON.stringify(want.slice(0, 120))}`);
  };
  const N = 120000, run = '<'.repeat(N);

  // Long runs of '<' with no '>' after them: one pass each (the words keep their first 4,000 characters).
  fast('120,000 "<"', text(run), run.slice(0, 4000));
  fast('a tag, then 120,000 "<"', text(`one <b>two</b> ${run}`), `one two ${run}`.slice(0, 4000));
  fast('120,000 "<a "', text('<a '.repeat(N / 3)), '<a '.repeat(N / 3).trim().slice(0, 4000));
  fast('four Texts of 30,000 "<"', text(...[1, 2, 3, 4].map((n) => `w${n}${run.slice(90000)}`)), `w1${run.slice(90000)}`.slice(0, 4000));
  fast('120,000 "<" in a child', { sections: [{ blocks: [{ type: 'columns', children: [{ type: 'text', html: `x${run}` }] }] }] }, `x${run}`.slice(0, 4000));
  fast('120,000 "<" then a ">"', text(`${run}> tail &amp; more`), 'tail & more');

  // Short texts: each tag and only tags become a space, then the entities are read.
  for (const [html, want] of [
    ['', ''],
    ['<p>Our <b>best</b> work</p>', 'Our best work'],
    ['a<<b>c', 'a c'],
    ['a<b>c>d', 'a c>d'],
    ['<>x<', '<>x<'],
    ['a<>b<c>d', 'a<>b d'],
    ['x&lt;b&gt;y &amp;lt; z@w.co', 'x<b>y &lt;'],
    ['$& <i>$1</i>', '$& $1'],
  ]) {
    const got = pageWords(text(html));
    if (got !== want) say(`${JSON.stringify(html)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }

  // Not a string: read through String() as before, and an object whose toString throws still throws the same.
  const odd = [null, undefined, Symbol('s'), new String('<a>b<'), { toString: () => 'x<y>z' }, 5, ['<a>', 'b'], {},
    { toString() { throw new RangeError('no text'); } }, Object.create(null)];
  for (const html of odd) {
    const got = outcome(pageWords, text(html)), want = outcome(before, text(html));
    if (got !== want) say(`${typeof html} as html: ${got}, want ${want}`);
  }

  // Seeded fuzz (mulberry32): short texts of tags, entities and words read as the regex read them.
  let seed = 0x5eed;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const parts = ['<', '>', 'a', ' ', '\n', '&nbsp;', '&amp;', '&lt;', '&gt;', '&', '@', '<b>', '</b>', '$&', 'é'];
  for (let k = 0; k < 20000; k++) {
    const pick = () => { let s = ''; for (let n = Math.floor(rand() * 14); n > 0; n--) s += parts[Math.floor(rand() * parts.length)]; return s; };
    const model = { sections: [{ blocks: [{ type: 'text', html: pick() }, { type: 'button', label: pick() }, { children: [{ type: 'text', html: pick() }] }] }] };
    const got = outcome(pageWords, model), want = outcome(before, model);
    if (got !== want) { say(`fuzz ${JSON.stringify(model)}: ${got}, want ${want}`); return; }
  }
};
