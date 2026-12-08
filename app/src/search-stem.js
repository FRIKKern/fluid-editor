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
  // Map folded offsets back to the original text when case or normalization changes a character's width.
  function offsets(source) {
    graphemes ||= new Intl.Segmenter();
    const starts = [], ends = [];
    for (const { segment, index } of graphemes.segment(source)) {
      const length = fold(segment).length;
      for (let i = 0; i < length; i++) {
        starts.push(index + (length === segment.length ? i : 0));
        ends.push(index + (length === segment.length ? i + 1 : segment.length));
      }
    }
    return { starts, ends };
  }
  // Where a search finds itself in one text: the typed words letter by letter (quote marks dropped), as before, exact; then
  // each whole word, not already inside an exact one, that is another form of a loose typed word. [{ at, length, exact }].
  const hitsIn = (text, query, lang) => {
    const source = String(text ?? ''), needle = fold(query).replace(/["“”]/g, '').trim().replace(/\s+/g, ' '), hits = [];
    if (!source || !needle) return hits;
    const nfc = source.normalize(), lower = nfc.toLowerCase(), low = lower.normalize();
    const map = source !== nfc || lower.length !== nfc.length || lower !== low ? offsets(source) : null;
    const hitAt = (index, length, exact) => {
      const at = map ? map.starts[index] : index;
      const end = map ? map.ends[index + length - 1] : index + length;
      return { at, length: end - at, exact };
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
    const loose = quotedExact(query).loose.map((t) => t.replace(/^[¿¡]+|[.,!?;:…。！？、，；：]+$/g, '')).filter((t) => t.length >= 3);
    if (!loose.length) return hits;
    const exact = hits.slice();
    for (const m of low.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)) {
      const hit = hitAt(m.index, m[0].length, false), { at, length } = hit;
      const end = at + length;
      if (exact.some((h) => h.at < end && at < h.at + h.length)) continue;
      if (loose.some((t) => formsMatch(t, m[0], lang))) hits.push(hit);
    }
    return hits;
  };
  return { stemOf, formsMatch, quotedExact, hitsIn };
}
export const { stemOf, formsMatch, quotedExact, hitsIn } = searchStem();
