// scripts/cases/chrome/outline-filter-linear.mjs: the Sections list's Filter box (outline-filter.js) reads long texts in
// linear time. A block's tags went with /<[^>]+>/g, which V8 retries at every < of a run with no > after it: 80,000 < took
// about 4 s. A row name's bold places went with one indexOf walk per typed word and per match, so a name of 80,000 q
// against 300 words of q repeated took seconds. The tags now go in one pass and the words are read as one machine; the
// rows and the bold read as before, checked against the old code on seeded texts. The accents fold read a long run of
// combining marks of two classes with normalize('NFD'), which reorders them one mark at a time: 40,000 U+0F72 then 40,000
// U+0F71 took about 4 s. Each code point is now decomposed alone and a run is put in class order by buckets.
import { sectionMatches, markHtml, nextByLetter } from '../../../app/src/outline-filter.js';
import { filterWords } from '../../../app/src/layers-filter.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`outline filter linear: ${what}`);
  const fast = (what, f, want) => {
    const t = performance.now();
    const got = f();
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${JSON.stringify(String(got).slice(0, 200))}, want ${JSON.stringify(String(want).slice(0, 200))}`);
  };
  const one = (w) => ({ name: 'S', blocks: [{ w }] }), read = (b) => b.w;

  // Long runs of < with no > after them, and many tags: one pass each.
  const lt = '<'.repeat(80000);
  fast('80,000 < then a word', () => sectionMatches(one(`${lt}word`), read, 'word'), true);
  fast('80,000 < then a missing word', () => sectionMatches(one(lt), read, 'zz'), false);
  fast('80,000 < then a tag', () => sectionMatches(one(`${lt}b>x`), read, 'x'), true);
  fast('40,000 tags', () => sectionMatches(one('<b>a</b>'.repeat(20000)), read, 'aa'), false);
  // Many words, some long, against a long text: one read for all of them.
  const qs = Array.from({ length: 300 }, (_, i) => 'q'.repeat(i + 1)).join(' ');
  fast('a name of 80,000 q against 300 words', () => markHtml('q'.repeat(80000), qs), `<b>${'q'.repeat(80000)}</b>`);
  fast('a name of 80,000 a against a word of 40,000 a', () => markHtml('a'.repeat(80000), 'a'.repeat(40000)), `<b>${'a'.repeat(80000)}</b>`);
  fast('a text of 200,000 q against 300 words', () => sectionMatches(one(`${'q '.repeat(100000)}${'q'.repeat(300)}`), read, qs), true);
  fast('a text of 200,000 q without the longest word', () => sectionMatches(one('q '.repeat(100000) + 'q'.repeat(299)), read, qs), false);

  // Long runs of combining marks in two classes, out of order: normalize('NFD') put them in order one mark at a time.
  for (const [what, run] of [['U+0301 and U+0323', '\u0301'.repeat(40000) + '\u0323'.repeat(40000)], ['U+0F72 and U+0F71', '\u0f72'.repeat(40000) + '\u0f71'.repeat(40000)]]) {
    fast(`a name of 40,000 ${what} each`, () => sectionMatches({ name: `x${run}`, blocks: [] }, read, 'x'), true);
    fast(`a block of 40,000 ${what} each`, () => sectionMatches(one(`y${run}`), read, 'zz'), false);
    fast(`a row of 40,000 ${what} each by letter`, () => nextByLetter(['a', `b${run}`], 0, 'b'), 1);
  }
  if (nextByLetter(['a', '\u0f72\u0f71q'], 0, '\u0f71\u0f72') !== 1) say('nextByLetter lost the marks\' class order');

  // Known rows.
  for (const [f, want] of [
    [() => markHtml('Café crème', 'cafe'), '<b>Café</b> crème'],
    [() => markHtml('aXa', 'a'), '<b>a</b>X<b>a</b>'],
    [() => markHtml('abab', 'bab ab'), '<b>abab</b>'],
    [() => markHtml('<Tom & "Jo">', 'jo'), '&lt;Tom &amp; &quot;<b>Jo</b>&quot;&gt;'],
    [() => markHtml('x', ''), 'x'],
    [() => sectionMatches(one('a<b>c'), read, 'ac'), false],
    [() => sectionMatches(one('a<>c'), read, 'a<>c'), true],
    [() => sectionMatches(one('a&amp;b<br>c'), read, 'a&b c'), true],
    [() => sectionMatches({ name: '', blocks: [] }, read, 'blank'), true],
  ]) { const got = f(); if (got !== want) say(`${f}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }

  // The old code, for parity on seeded texts.
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
  const plain = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m, e) => ENT[e]);
  const oldMatches = (s, words, query) => {
    const want = filterWords(query);
    if (!want.length) return true;
    const text = (s.blocks || []).flatMap((b) => [b, ...(b.children || [])]).map((b) => plain(words(b))).join(' ').trim();
    const hay = fold(`${s.name || ''} ${text || (s.name ? '' : 'Blank section')}`);
    return want.every((w) => hay.includes(w));
  };
  const oldMark = (name, query) => {
    const want = filterWords(query), chars = [...String(name)];
    if (!want.length) return esc(name);
    let flat = '';
    const of = [];
    chars.forEach((c, i) => { const f = fold(c); flat += f; for (let k = 0; k < f.length; k++) of.push(i); });
    const on = chars.map(() => false);
    for (const w of want) for (let i = flat.indexOf(w); i >= 0; i = flat.indexOf(w, i + 1)) for (let k = i; k < i + w.length; k++) on[of[k]] = true;
    let out = '', bold = false;
    chars.forEach((c, i) => { if (on[i] !== bold) { out += on[i] ? '<b>' : '</b>'; bold = on[i]; } out += esc(c); });
    return bold ? `${out}</b>` : out;
  };
  const run = (f) => { try { return JSON.stringify(['ok', f()]); } catch (e) { return JSON.stringify(['throws', e?.constructor?.name]); } };

  // Seeded mulberry32 texts of tags, entities, accents, letters that fold longer (İ) and lone surrogates; odd values too.
  let seed = 83;
  const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const P = ['<', '>', '<b>', '</i>', '&amp;', '&lt;', '&#39;', '&nbsp;', 'a', 'A', 'b', 'ab', 'é', 'e\u0301', 'İ', 'ß', '😀', '\ud800', ' ', '\n', '\t', 'aa', '<a href="x">', '\u0f72', '\u0f71', '\u0323', '\u0344', '\u0f73', '\u05b0', '\u0334', '가'];
  const odd = [null, undefined, 0, 1, '', new String('a<b>c'), { toString: () => 'a<x>b' }, Symbol('s'), ['a', 'b'], true];
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const str = (n) => Array.from({ length: Math.floor(rand() * n) }, () => pick(P)).join('');
  let differ = 0, hits = 0;
  const same = (what, a, b) => { if (a !== b && differ++ < 3) say(`${what}: got ${a}, old code ${b}`); };
  for (let i = 0; i < 6000; i++) {
    const name = rand() < 0.05 ? pick(odd) : str(14), q = rand() < 0.05 ? pick(odd) : str(6);
    const blocks = Array.from({ length: Math.floor(rand() * 3) }, () => ({ w: rand() < 0.05 ? pick(odd) : str(16), children: rand() < 0.2 ? [{ w: str(8) }] : undefined }));
    const s = { name: rand() < 0.3 ? '' : name, blocks: rand() < 0.05 ? undefined : blocks };
    const m = run(() => markHtml(name, q));
    if (m.includes('<b>')) hits++;
    same(`markHtml(${run(() => name)}, ${run(() => q)})`, m, run(() => oldMark(name, q)));
    same(`sectionMatches(${run(() => s)}, ${run(() => q)})`, run(() => sectionMatches(s, read, q)), run(() => oldMatches(s, read, q)));
  }
  for (const v of odd) for (const w of odd) {
    same(`markHtml of odd values`, run(() => markHtml(v, w)), run(() => oldMark(v, w)));
    same(`sectionMatches of odd values`, run(() => sectionMatches({ name: v, blocks: [{ w }] }, read, 'a')), run(() => oldMatches({ name: v, blocks: [{ w }] }, read, 'a')));
  }
  if (hits < 500) say(`only ${hits} seeded names had a bold place`);
  if (nextByLetter(['b', 'Ápple', 'c'], 0, 'a') !== 1) say('nextByLetter lost its accents fold');
};
