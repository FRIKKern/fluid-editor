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
      const literal = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
      for (const m of low.matchAll(new RegExp(literal, 'gu'))) addExact(m.index, m[0].length);
    } else {
      for (let k = low.indexOf(needle); k >= 0; k = low.indexOf(needle, k + needle.length)) addExact(k, needle.length);
    }
    if (!langOf(lang)) return hits;
    // A typed word's opening ¿¡ and closing marks go by a walk from each end, not by /[.,!?…]+$/, which retries at every
    // mark of a long run that does not end the word.
    const bare = (t) => {
      let a = 0, b = t.length;
      while (a < b && (t[a] === '¿' || t[a] === '¡')) a++;
      while (b > a && CLOSING.includes(t[b - 1])) b--;
      return t.slice(a, b);
    };
    const loose = quotedExact(query).loose.map(bare).filter((t) => t.length >= 3);
    if (!loose.length) return hits;
    // Each loose word's folded form and stem, once: a found word is another form when it folds to one or stems to one,
    // as formsMatch() reads each pair.
    const same = new Set(), stems = new Set();
    for (const t of loose) {
      const f = fold(t);
      if (f.length < 3) continue;
      same.add(f);
      stems.add(stemOf(f, lang));
    }
    const isForm = (word) => {
      const f = fold(word);
      return f.length >= 3 && (same.has(f) || stems.has(stemOf(f, lang)));
    };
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
  return { stemOf, formsMatch, quotedExact, hitsIn };
}
export const { stemOf, formsMatch, quotedExact, hitsIn } = searchStem();
