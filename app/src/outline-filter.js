// The Sections list's Filter box and type-ahead (section-outline.js; ours, not read on the oracle). The box narrows the
// rows to the sections whose name, first words or any block's words hold every typed word, case and accents ignored, as
// Layers' Filter box does (layers-filter.js); the typed words show bold in a row's name. With the focus on a row, a
// typed letter goes to the next row whose name starts with it, as a file list does.
import { filterWords } from './layers-filter.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A text as normalize('NFD') writes it, in linear time. V8's normalize reorders a run of combining marks one mark at a
// time, so a long run took time with its square: 40,000 U+0F72 then 40,000 U+0F71 took about 2 s. NFD is each code point
// decomposed, then each run of marks (combining class not 0) put in class order, marks of one class keeping theirs. A
// code point's decomposition and whether it is a mark are asked of normalize alone; the classes are ordered by asking
// normalize about pairs.
const cache = new Map();
const decomposed = (c) => { let d = cache.get(c); if (d === undefined) cache.set(c, d = c.normalize('NFD')); return d; };
// A mark: a class above 1 goes after U+0334 (class 1), class 1 before U+0301 (class 230). A lone surrogate is no mark.
const marks = new Map();
const isMark = (c) => {
  let k = marks.get(c);
  if (k === undefined) marks.set(c, k = `${c}\u0334`.normalize('NFD') !== `${c}\u0334` || `\u0301${c}`.normalize('NFD') !== `\u0301${c}`);
  return k;
};
// 1 when mark a's class is above b's, -1 when below, 0 when they are one class.
const above = new Map();
const order = (a, b) => {
  const key = `${a}\u0000${b}`;
  let o = above.get(key);
  if (o === undefined) above.set(key, o = (a + b).normalize('NFD') !== a + b ? 1 : (b + a).normalize('NFD') !== b + a ? -1 : 0);
  return o;
};
function nfd(s) {
  let out = '', run = [];
  const flush = () => {
    if (run.length > 1) {
      // The run's marks in class order, each with its class's place; then the run by buckets, one per class.
      const kinds = [...new Set(run)].sort(order), rank = new Map([[kinds[0], 0]]);
      for (let i = 1; i < kinds.length; i++) rank.set(kinds[i], rank.get(kinds[i - 1]) + (order(kinds[i - 1], kinds[i]) ? 1 : 0));
      const buckets = [];
      for (const m of run) (buckets[rank.get(m)] ??= []).push(m);
      for (const b of buckets) if (b) out += b.join('');
    } else if (run.length) out += run[0];
    run = [];
  };
  for (const c of s) {
    for (const d of decomposed(c)) {
      if (isMark(d)) run.push(d);
      else { flush(); out += d; }
    }
  }
  flush();
  return out;
}
// Text with no code point past U+02FF holds no combining mark, so its runs of marks (from decomposed letters) stay short
// and normalize reads it in one pass.
const fold = (s) => { const t = String(s || ''); return (/[^\u0000-\u02ff]/.test(t) ? nfd(t) : t.normalize('NFD')).replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
// A block's words without their tags, each tag one space, as /<[^>]+>/g cut them, in one pass: that pattern tried every
// < against the rest of the text, so a long run of < with no > took time with its square (40,000 took about 0.6 s).
function dropTags(s) {
  let out = '', from = 0;
  for (let i = s.indexOf('<'); i >= 0 && i + 1 < s.length; i = s.indexOf('<', i + 1)) {
    if (s[i + 1] === '>') continue;
    const j = s.indexOf('>', i + 2);
    if (j < 0) break; // no > after this <, so none after a later one either
    out += `${s.slice(from, i)} `;
    from = j + 1;
    i = j;
  }
  return out + s.slice(from);
}
const plain = (html) => dropTags(String(html || '')).replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m, e) => ENT[e]);

// The typed words as one machine (Aho-Corasick over UTF-16 units, as includes and indexOf read them), so a text is read
// once for all of them: each word's own indexOf walk took the text's length times the words' (a row name of 100,000
// letters against 300 words of one letter repeated took about 6 s). ends[k] is word k's state; best[s] the longest
// word that ends a text read up to state s; order the states shallow first.
function machine(words) {
  const next = [new Map()], fail = [0], depth = [0], word = [false];
  const ends = words.map((w) => {
    let s = 0;
    for (let i = 0; i < w.length; i++) {
      const c = w.charCodeAt(i);
      let t = next[s].get(c);
      if (t === undefined) { t = next.length; next.push(new Map()); fail.push(0); depth.push(depth[s] + 1); word.push(false); next[s].set(c, t); }
      s = t;
    }
    word[s] = true;
    return s;
  });
  const best = new Array(next.length).fill(0), order = [0];
  for (let q = 0; q < order.length; q++) {
    const s = order[q];
    best[s] = word[s] ? depth[s] : best[fail[s]];
    for (const [c, t] of next[s]) {
      if (s) {
        let f = fail[s];
        while (f && !next[f].has(c)) f = fail[f];
        fail[t] = next[f].get(c) ?? 0;
      }
      order.push(t);
    }
  }
  const step = (s, c) => {
    while (s && !next[s].has(c)) s = fail[s];
    return next[s].get(c) ?? 0;
  };
  return { ends, best, fail, order, step };
}

// words reads a block's words (section-layouts.js); a stack's blocks count too. A section with no words and no name of
// its own is listed as Blank section, so those words find it.
export function sectionMatches(s, words, query) {
  const want = filterWords(query);
  if (!want.length) return true;
  const text = (s.blocks || []).flatMap((b) => [b, ...(b.children || [])]).map((b) => plain(words(b))).join(' ').trim();
  const hay = fold(`${s.name || ''} ${text || (s.name ? '' : 'Blank section')}`);
  // A word is in hay when its state is reached, or one whose fail links lead to it.
  const m = machine(want), seen = new Uint8Array(m.order.length);
  for (let i = 0, st = 0; i < hay.length; i++) seen[st = m.step(st, hay.charCodeAt(i))] = 1;
  for (let q = m.order.length - 1; q > 0; q--) if (seen[m.order[q]]) seen[m.fail[m.order[q]]] = 1;
  return m.ends.every((e) => seen[e] === 1);
}

// A row's name as HTML, each place a typed word matches wrapped in <b>; folded one character at a time, so a match
// maps back to the characters as written.
export function markHtml(name, query) {
  const want = filterWords(query), chars = [...String(name)];
  if (!want.length) return esc(name);
  let flat = '';
  const of = [];
  chars.forEach((c, i) => { const f = fold(c); flat += f; for (let k = 0; k < f.length; k++) of.push(i); });
  const on = chars.map(() => false);
  // Every place a word matches lies inside the longest match that ends where it ends; read back from the end, a unit is
  // bold when a match ending at or after it starts at or before it.
  const m = machine(want), longest = new Array(flat.length);
  for (let i = 0, st = 0; i < flat.length; i++) longest[i] = m.best[st = m.step(st, flat.charCodeAt(i))];
  for (let k = flat.length - 1, lo = Infinity; k >= 0; k--) {
    if (longest[k]) lo = Math.min(lo, k - longest[k] + 1);
    if (lo <= k) on[of[k]] = true;
  }
  let out = '', bold = false;
  chars.forEach((c, i) => { if (on[i] !== bold) { out += on[i] ? '<b>' : '</b>'; bold = on[i]; } out += esc(c); });
  return bold ? `${out}</b>` : out;
}

// The box, first in the list, and the line shown in the rows' place when none match.
export const outlineFilterHtml = (query) => '<li class="so-filter" role="none"><input type="search" class="so-filter-box" placeholder="Filter"'
  + ` aria-label="Filter sections" autocomplete="off" spellcheck="false" value="${esc(query)}"></li>`
  + '<li class="so-none" role="none" hidden><span>No sections match</span><button type="button" class="so-clear">Clear</button></li>';

// The index of the next name after from (going round to the top) that starts with letter, else -1.
export function nextByLetter(names, from, letter) {
  const l = fold(letter), n = names.length;
  if (!l) return -1;
  for (let k = 1; k <= n; k++) {
    const i = (((from + k) % n) + n) % n;
    if (fold(names[i]).trimStart().startsWith(l)) return i;
  }
  return -1;
}
