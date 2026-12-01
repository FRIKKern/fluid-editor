// A published Search Field's word forms (ours, as site search does): a typed word also finds the page's words that share
// its stem in the page's language (html lang), so 'shoe' finds 'shoes' and 'booking' finds 'book' and 'booked'. English,
// Norwegian, Swedish, Danish and German fold their plurals and common endings; other languages match letter by letter only.
// Words under three letters are never stemmed, and a quoted word ("book") matches exactly only. search-find.js marks,
// counts and steps by hitsIn, Quick preview lists by it and search-pages.js counts other pages by it. searchStem has no
// outside names: SEARCH_STEM_SCRIPT carries its source into the published page as window.__searchStem.
export function searchStem() {
  // Endings by language, longest first; what is left keeps three letters at least.
  const ENDS = {
    en: ['ing', 'ed'],
    no: ['ene', 'ane', 'ens', 'ets', 'er', 'en', 'et', 'e', 's'],
    da: ['erne', 'ene', 'ens', 'ets', 'er', 'en', 'et', 'e', 's'],
    sv: ['arna', 'orna', 'erna', 'ar', 'or', 'er', 'en', 'et', 'na', 'a', 's'],
    de: ['ern', 'en', 'er', 'es', 'e', 'n', 's'],
  };
  const langOf = (lang) => { const l = String(lang || '').toLowerCase().split(/[-_]/)[0]; return l === 'nb' || l === 'nn' ? 'no' : l; };
  const cut = (w, end) => (w.endsWith(end) && w.length - end.length >= 3 ? w.slice(0, -end.length) : null);
  const stemOf = (word, lang) => {
    let w = String(word).toLowerCase();
    const l = langOf(lang), ends = ENDS[l];
    if (!ends || w.length < 3) return w;
    if (l !== 'en') { for (const e of ends) { const c = cut(w, e); if (c) return c; } return w; }
    // English: a plural first (cities, boxes, shoes, books), then -ing or -ed (bookings, booked), then a last e (shoe, make)
    // and a doubled last letter (running).
    if (/ie[sd]$/.test(w) && w.length > 4) w = `${w.slice(0, -3)}y`;
    else if (/(s|x|z|ch|sh|o)es$/.test(w) && cut(w, 'es')) w = w.slice(0, -2);
    else if (/[^siu]s$/.test(w) && cut(w, 's')) w = w.slice(0, -1);
    for (const e of ends) {
      const c = cut(w, e);
      if (c && /[aeiouy]/.test(c) && !(e === 'ed' && c.endsWith('e'))) { w = c; break; }
    }
    if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1);
    if (/([^aeiouslz])\1$/.test(w)) w = w.slice(0, -1);
    return w;
  };
  // typed and found are one word each: the same word, or the same stem when both have three letters or more.
  const formsMatch = (typed, found, lang) => {
    const a = String(typed).toLowerCase(), b = String(found).toLowerCase();
    if (a === b) return true;
    if (a.length < 3 || b.length < 3 || !ENDS[langOf(lang)]) return false;
    return stemOf(a, lang) === stemOf(b, lang);
  };
  // The query's quoted words (matched exactly only) and its other words, lower case.
  const quotedExact = (query) => {
    const exact = [];
    const rest = String(query).toLowerCase().replace(/["“”„]([^"“”„]*)["“”]/g, (_, w) => { if (w.trim()) exact.push(w.trim()); return ' '; });
    return { exact, loose: rest.replace(/["“”„]/g, ' ').split(/\s+/).filter(Boolean) };
  };
  // The query's matches in one text, [{ at, length, exact }]: the exact ones first (the whole query letter by letter, or
  // each word apart when some are quoted), then the other forms of its unquoted words, each the whole found word; each
  // group in text order. A letter-by-letter match inside a longer form of the word ('shoe' in 'shoes') counts as that form.
  const hitsIn = (text, query, lang) => {
    const low = String(text).toLowerCase(), q = quotedExact(query);
    const needles = q.exact.length ? [...q.exact, ...q.loose] : [String(query).toLowerCase()];
    const typed = q.loose.filter((w) => w.length >= 3 && ENDS[langOf(lang)]);
    const words = typed.length ? [...low.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => ({ at: m.index, word: m[0] })) : [];
    const isForm = (word) => !needles.includes(word) && typed.some((t) => formsMatch(t, word, lang));
    const exact = [], forms = [];
    const free = (at, length) => ![...exact, ...forms].some((h) => at < h.at + h.length && h.at < at + length);
    for (const n of needles) {
      if (!n) continue;
      for (let k = low.indexOf(n); k >= 0; k = low.indexOf(n, k + n.length)) {
        const inside = words.find((w) => w.at <= k && k + n.length <= w.at + w.word.length);
        if (inside && isForm(inside.word)) continue;
        if (free(k, n.length)) exact.push({ at: k, length: n.length, exact: true });
      }
    }
    for (const w of words) if (isForm(w.word) && free(w.at, w.word.length)) forms.push({ at: w.at, length: w.word.length, exact: false });
    return [...exact.sort((a, b) => a.at - b.at), ...forms];
  };
  return { stemOf, formsMatch, quotedExact, hitsIn };
}
export const { stemOf, formsMatch, quotedExact, hitsIn } = searchStem();
export const SEARCH_STEM_SCRIPT = `window.__searchStem ||= (${searchStem})();`;
