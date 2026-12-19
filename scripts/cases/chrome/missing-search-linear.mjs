// scripts/cases/chrome/missing-search-linear.mjs: Page Not Found's Search the site rows (pageWords in missing-search.js) read a
// page's Text in linear time. Its words cut tags with .replace(/<[^>]+>/g, ' '), which V8 tries at every '<' and, with no '>'
// after it, runs on to the text's end: 40,000 '<' in a Text took about 0.6 s and 80,000 about 4 s, growing with the square of
// the run. Tags are now cut by a walk that stops once no '>' is left; the words read as before. Did you mean (nearPages, by
// farness) tried every word of the address against every word of a page's name and title, editDistance each pair: 4,000
// words against 400 took about 4 s. Equal words now go through a Set and words one step apart by hashes; the whole name is
// measured only when its length is within the limit. The pages offered are the same.
import { editDistance, nearPages, pageWords, wordsOf } from '../../../app/src/missing-search.js';

// nearPages as it read before, for the fuzz below.
const nearBefore = (name, pages) => {
  const farness = (said, page) => {
    const names = [page.name, page.title].filter(Boolean).map((n) => wordsOf(n)).filter(Boolean);
    let best = Infinity;
    for (const n of names) {
      const d = editDistance(said, n);
      if (d <= Math.max(1, Math.floor(Math.max(said.length, n.length) / 3))) best = Math.min(best, d);
      for (const w of said.split(' ')) for (const p of n.split(' ')) {
        if (w.length >= 3 && (w === p || (Math.min(w.length, p.length) >= 5 && editDistance(w, p) === 1))) best = Math.min(best, 0.5);
      }
    }
    return best;
  };
  const said = wordsOf(name);
  if (!said) return [];
  return (pages || []).filter((p) => p?.name).map((p, k) => ({ name: p.name, k, d: farness(said, p) }))
    .filter((r) => r.d !== Infinity).sort((a, b) => a.d - b.d || a.k - b.k).slice(0, 3).map((r) => r.name);
};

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
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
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

  // Did you mean: many words in the address against many in a page's title, one pass over each.
  const word = (k) => { let w = ''; for (let j = 0; j < 6; j++) { w += String.fromCharCode(97 + (k % 26)); k = Math.floor(k / 26) + j * 7; } return w; };
  const many = Array.from({ length: 5000 }, (_, k) => word(k * 3 + 1)).join(' ');
  const title = Array.from({ length: 500 }, (_, k) => word(k * 5 + 900000)).join(' ');
  const near = (what, name, pages, want) => {
    const t = performance.now();
    const got = JSON.stringify(nearPages(name, pages));
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== JSON.stringify(want)) say(`${what}: got ${got}, want ${JSON.stringify(want)}`);
  };
  near('5,000 words against a title of 500', many, [{ name: 'a', title }], []);
  near('5,000 words, one a word of the title', `${many} ${word(900005)}`, [{ name: 'a', title }], ['a']);
  near('5,000 words, one a letter off a word of the title', `${many} x${word(900010).slice(1)}`, [{ name: 'a', title }, { name: 'b', title: 'none' }], ['a']);
  near('5,000 words, one two letters swapped', `${word(900015).replace(/^(.)(.)/, '$2$1')} ${many}`, [{ name: 'a', title }], ['a']);
  for (const [said, want] of [['abuot', ['about']], ['/servises', ['services']], ['contact-uss', ['contact']], ['zzz', []], ['about-servcies', ['about', 'services']]]) {
    const pages = [{ name: 'about', title: 'About us' }, { name: 'services', title: 'Services' }, { name: 'contact', title: 'Contact' }];
    near(JSON.stringify(said), said, pages, want);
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

  // Seeded fuzz: addresses and page names of words one or two steps apart (letters with marks written both ways, an emoji,
  // a swap) offer the pages they offered before.
  const letters = ['a', 'b', 'e', 'é', 'e\u0301', 'ö', '😀', 'ß'];
  const rw = (n) => { let w = ''; for (; n > 0; n--) w += letters[Math.floor(rand() * letters.length)]; return w; };
  const mut = (w) => {
    const c = [...w], i = Math.floor(rand() * c.length), k = rand();
    if (k < 0.25) c.splice(i, 1); else if (k < 0.5) c.splice(i, 0, letters[Math.floor(rand() * letters.length)]);
    else if (k < 0.75) c[i] = letters[Math.floor(rand() * letters.length)]; else if (i + 1 < c.length) [c[i], c[i + 1]] = [c[i + 1], c[i]];
    return c.join('');
  };
  for (let k = 0; k < 5000; k++) {
    const w = rw(3 + Math.floor(rand() * 5)), p = rand() < 0.4 ? mut(mut(w)) : mut(w);
    const said = rand() < 0.5 ? [rw(9), w, rw(9), rw(9)].join(' ') : w;
    const pages = [{ name: 'zz', title: [p, rw(4)].join(' ') }, { name: mut(w), title: rw(5) }];
    const got = JSON.stringify(nearPages(said, pages)), want = JSON.stringify(nearBefore(said, pages));
    if (got !== want) { say(`near fuzz ${JSON.stringify([said, pages])}: ${got}, want ${want}`); return; }
  }
  for (const odd of [null, undefined, Symbol('s'), new String('abuot'), { toString: () => 'servise' }, 5, {}]) {
    const pages = [{ name: 'about', title: 'About' }, { name: odd, title: odd }];
    const run = (f) => { try { return JSON.stringify(f(odd, pages)); } catch (e) { return `${e?.constructor?.name}: ${e?.message}`; } };
    if (run(nearPages) !== run(nearBefore)) say(`${typeof odd} as address: ${run(nearPages)}, want ${run(nearBefore)}`);
  }
};
