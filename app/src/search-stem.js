// A published Search Field finds a word's other forms (ours, as site search does): 'shoe' finds 'shoes', 'booking' finds
// 'book' and 'booked', 'city' finds 'cities', in the page's <html lang> for English, Norwegian, Swedish, Danish and German;
// other languages match letter by letter only. Words under three letters are never stemmed, and quoted words ("book") match
// letter by letter only. searchStem() holds every rule and reads nothing from outside, so search-find.js and the One file's
// Also on script write it into the page as text; the named exports below are its parts for the modules that import them.
export function searchStem() {
  const ENDS = {
    no: ['hetene', 'ingene', 'hetens', 'heten', 'ingen', 'inger', 'ende', 'enes', 'ene', 'ane', 'ers', 'ets', 'ens', 'het', 'ing', 'er', 'en', 'et', 'ar', 'as', 'es', 'a', 'e', 's'],
    da: ['ernes', 'erne', 'enes', 'ene', 'ers', 'ens', 'ets', 'hed', 'ing', 'er', 'en', 'et', 'es', 'e', 's'],
    sv: ['arnas', 'ernas', 'ornas', 'andet', 'arna', 'erna', 'orna', 'ande', 'ens', 'ets', 'are', 'ast', 'or', 'ar', 'er', 'en', 'et', 'na', 'as', 'es', 'a', 'e', 's'],
    de: ['ungen', 'ern', 'ung', 'em', 'en', 'er', 'es', 'e', 's', 'n'],
  };
  const VOWEL = /[aeiouyæøåäöü]/;
  const CLOSING = '.,!?;:…。！？、，；：';
  const fold = (s) => String(s ?? '').normalize().toLowerCase().normalize();
  const langOf = (lang) => {
    const l = String(lang || '').toLowerCase().split(/[-_]/)[0];
    return l === 'nb' || l === 'nn' ? 'no' : l === 'en' || Object.hasOwn(ENDS, l) ? l : '';
  };
  // English: plurals (-s, -es, -ies), -ing and -ed (a doubled last letter undone), then a last e, so bake, baked and baking meet.
  const english = (w) => {
    let s = w;
    if (s.length > 4 && /ie[sd]$/.test(s)) s = `${s.slice(0, -3)}y`;
    else if (/(s|x|z|ch|sh)es$/.test(s)) s = s.slice(0, -2);
    else if (/[^sui]s$/.test(s)) s = s.slice(0, -1);
    for (const end of ['ing', 'ed']) {
      if (!s.endsWith(end) || s.endsWith('eed')) continue;
      const r = s.slice(0, -end.length);
      if (r.length < 3 || !VOWEL.test(r)) continue;
      s = /([^aeioulsz])\1$/.test(r) ? r.slice(0, -1) : r;
      break;
    }
    return s.length > 3 && s.endsWith('e') ? s.slice(0, -1) : s;
  };
  // The others: the longest ending that leaves three letters and a vowel, once.
  const strip = (w, ends) => {
    for (const end of ends) if (w.endsWith(end) && w.length - end.length >= 3 && VOWEL.test(w.slice(0, -end.length))) return w.slice(0, -end.length);
    return w;
  };
  const stemOf = (word, lang) => {
    const w = fold(word), l = langOf(lang);
    if (w.length < 3 || !l) return w;
    return l === 'en' ? english(w) : strip(w, ENDS[l]);
  };
  // stemOf() with the language already read by langOf(), for a search that reads it once.
  const stemIn = (word, l) => {
    const w = fold(word);
    if (w.length < 3 || !l) return w;
    return l === 'en' ? english(w) : strip(w, ENDS[l]);
  };
  const formsMatch = (typed, found, lang) => {
    const t = fold(typed), f = fold(found);
    if (t.length < 3 || f.length < 3) return false;
    return t === f || (!!langOf(lang) && stemOf(t, lang) === stemOf(f, lang));
  };
  // '"book" hours' gives { exact: ['book'], loose: ['hours'] }: quoted words apart, the rest word by word, in lower case.
  const QUOTED = /["“”]([^"“”]*)["“”]/g;
  const quotedExact = (query) => ({
    exact: [...fold(query).matchAll(QUOTED)].map((m) => m[1].trim()).filter(Boolean),
    loose: fold(query).replace(QUOTED, ' ').split(/\s+/).filter(Boolean),
  });
  let graphemes;
  // A folded match can touch part of a grapheme or reorder its marks. Map it back to the whole original grapheme.
  function offsets(source) {
    graphemes ||= new Intl.Segmenter();
    const starts = [], ends = [];
    for (const { segment, index } of graphemes.segment(source)) {
      const length = fold(segment).length;
      for (let i = 0; i < length; i++) {
        starts.push(index);
        ends.push(index + segment.length);
      }
    }
    return { starts, ends };
  }
  // A typed word's opening ¿¡ and closing marks go by a walk from each end, not by /[.,!?…]+$/, which retries at every
  // mark of a long run that does not end the word.
  const bare = (t) => {
    let a = 0, b = t.length;
    while (a < b && (t[a] === '¿' || t[a] === '¡')) a++;
    while (b > a && CLOSING.includes(t[b - 1])) b--;
    return t.slice(a, b);
  };
  // Whether a found word is another form of a loose typed word, as formsMatch() reads each pair. A language given as a
  // string (or another plain value) is read once, by hitsIn(), and each loose word's folded form and stem once, when
  // the first word of the text is read: a found word is another form when it folds to one or stems to one. A language
  // given as an object is read pair by pair, as formsMatch() reads it, so its toString() runs as often and as late as
  // it did.
  const formTest = (loose, lang, l) => {
    const plain = lang === null || (typeof lang !== 'object' && typeof lang !== 'function');
    let same, stems;
    return (word) => {
      if (!plain) return loose.some((t) => formsMatch(t, word, lang));
      if (!same) {
        same = new Set();
        stems = new Set();
        for (const t of loose) {
          const f = fold(t);
          if (f.length < 3) continue;
          same.add(f);
          stems.add(stemIn(f, l));
        }
      }
      const f = fold(word);
      return f.length >= 3 && (same.has(f) || stems.has(stemIn(f, l)));
    };
  };
  // Where typed words with white space between (needle, one space each) lie in a folded text, as [at, length] in order:
  // the first ends a run of the text's non-space characters, the middle ones are whole runs, the last starts one, and no
  // end splits a surrogate pair, as /first\s+middle\s+last/u matches them. The runs are matched in one pass, the middle
  // words by KMP.
  const phraseIn = (low, needle) => {
    const typed = needle.split(' '), first = typed[0], last = typed[typed.length - 1], mid = typed.slice(1, -1);
    const from = [], to = [];
    for (const m of low.matchAll(/\S+/g)) { from.push(m.index); to.push(m.index + m[0].length); }
    const splits = (i) => i > 0 && i < low.length && /[\ud800-\udbff]/.test(low[i - 1]) && /[\udc00-\udfff]/.test(low[i]);
    // runAt[q]: the middle words are the runs from q on.
    const runAt = new Uint8Array(from.length + 1);
    if (!mid.length) runAt.fill(1);
    else {
      const ids = new Map();
      mid.forEach((w) => { if (!ids.has(w)) ids.set(w, ids.size); });
      const want = mid.map((w) => ids.get(w)), back = new Int32Array(want.length);
      for (let i = 1, k = 0; i < want.length; i++) {
        while (k && want[i] !== want[k]) k = back[k - 1];
        if (want[i] === want[k]) k++;
        back[i] = k;
      }
      for (let q = 0, k = 0; q < from.length; q++) {
        const id = ids.get(low.slice(from[q], to[q])) ?? -1;
        while (k && id !== want[k]) k = back[k - 1];
        if (id === want[k]) k++;
        if (k === want.length) { runAt[q - k + 1] = 1; k = back[k - 1]; }
      }
    }
    let after = 0;
    const found = [];
    for (let j = 0; j + typed.length - 1 < from.length; j++) {
      const at = to[j] - first.length, z = j + typed.length - 1, end = from[z] + last.length;
      if (!runAt[j + 1] || at < from[j] || at < after || end > to[z]) continue;
      if (!low.startsWith(first, at) || !low.startsWith(last, from[z]) || splits(at) || splits(end)) continue;
      found.push([at, end - at]);
      after = end;
    }
    return found;
  };
  // hitsIn()'s second part: each whole word of the folded text, not already inside an exact hit, that is another form of a
  // loose typed word, added to hits. Apart from hitsIn(), so a search's frame is no larger than it was, and the stack a
  // long search's expression is built on is the same.
  const formHits = (low, query, lang, hits, hitAt) => {
    const l = langOf(lang);
    if (!l) return hits;
    const loose = quotedExact(query).loose.map(bare).filter((t) => t.length >= 3);
    if (!loose.length) return hits;
    const isForm = formTest(loose, lang, l);
    // The exact hits are in order and never overlap, and the words come in order: one pointer walks past the exact hits
    // that end before a word, so each word reads the one exact hit it could overlap, not all of them.
    const exact = hits.slice();
    let stemEnd = 0, j = 0;
    for (const m of low.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)) {
      if (!isForm(m[0])) continue;
      const hit = hitAt(m.index, m[0].length, false), end = hit.at + hit.length;
      if (hit.at < stemEnd) continue;
      while (j < exact.length && exact[j].at + exact[j].length <= hit.at) j++;
      if (j < exact.length && exact[j].at < end && hit.at < exact[j].at + exact[j].length) continue;
      hits.push(hit);
      stemEnd = end;
    }
    return hits;
  };
  // Where a search finds itself in one text: the typed words letter by letter (quote marks dropped), as before, exact; then
  // each whole word, not already inside an exact one, that is another form of a loose typed word. [{ at, length, exact }].
  const hitsIn = (text, query, lang) => {
    const source = String(text ?? ''), needle = fold(query).replace(/["“”]/g, '').trim().replace(/\s+/g, ' '), hits = [];
    if (!source || !needle) return hits;
    const low = fold(source), needsOffsets = /[^\x20-\x7e]/.test(source);
    let map;
    const hitAt = (index, length, exact) => {
      if (!needsOffsets) return { at: index, length, exact };
      map ||= offsets(source);
      const at = map.starts[index];
      return { at, length: map.ends[index + length - 1] - at, exact };
    };
    const addExact = (at, length) => {
      const hit = hitAt(at, length, true), prev = hits.at(-1);
      if (!prev || prev.at + prev.length <= hit.at) hits.push(hit);
    };
    if (needle.includes(' ')) {
      // /first\s+middle\s+last/u tried each start against every typed word, so a long search on a long text took time
      // growing with their product; phraseIn() finds the same hits in one pass. The expression is still built and run
      // once, from the text's end and through matchAll() as before, so one V8 cannot build (a stack overflow on some
      // thousands of words) throws as it did.
      const literal = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
      low.matchAll(Object.assign(new RegExp(literal, 'gu'), { lastIndex: low.length })).next();
      for (const m of phraseIn(low, needle)) addExact(m[0], m[1]);
    } else {
      for (let k = low.indexOf(needle); k >= 0; k = low.indexOf(needle, k + needle.length)) addExact(k, needle.length);
    }
    return formHits(low, query, lang, hits, hitAt);
  };
  return { stemOf, formsMatch, quotedExact, hitsIn };
}
export const { stemOf, formsMatch, quotedExact, hitsIn } = searchStem();
