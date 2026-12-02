// Add Block's search through a typo (ours, not read on the oracle). When a query has no hit, a block type whose name or
// search words are one or two letter edits away (a swapped pair counts as one) is shown, nearest first, under a line
// reading Showing results for Image. A single word of four or five letters may be one edit off, six or more two; under
// four letters, or with a space in it, a query is never fuzzed. Exact and part hits are menus.js's own and always win.

// Damerau (optimal string alignment) distance between a and b, or cap + 1 once it is sure to be over cap.
export function editDistance(a, b, cap = 2) {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev2 = [], prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      row.push(d);
      if (d < low) low = d;
    }
    if (low > cap) return cap + 1;
    prev2 = prev; prev = row;
  }
  return Math.min(prev[b.length], cap + 1);
}

// The words a type answers to: its name, each search word, and each part of a search word of several.
const wordsOf = (name, words) => [...new Set([name.toLowerCase(), ...(words[name] || []).flatMap((w) => [w, ...w.split(' ')])])];

// [{ name, word, d }] for the types near the query, nearest first, then a type near by its own name, then menu order;
// none for a short query.
function near(query, names, words) {
  const q = query.trim().toLowerCase();
  if (q.length < 4 || /\s/.test(q)) return [];
  const cap = q.length >= 6 ? 2 : 1;
  const found = [];
  names.forEach((name, at) => {
    let best = null;
    for (const w of wordsOf(name, words)) {
      const d = editDistance(q, w, cap);
      if (d <= cap && (!best || d < best.d)) best = { name, word: w, d, at };
    }
    if (best) found.push(best);
  });
  const named = (n) => (n.word === n.name.toLowerCase() ? 0 : 1);
  return found.sort((x, y) => x.d - y.d || named(x) - named(y) || x.at - y.at);
}

export function nearTypes(query, names, words) {
  return near(query, names, words).map((n) => n.name);
}

// The near tiles under their Showing results for line, or '' when nothing is near, so No Results shows as before.
export function nearHtml(query, names, words, grid) {
  const list = near(query, names, words);
  if (!list.length) return '';
  const w = list[0].word.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<p class="am-near">Showing results for <b>${w.charAt(0).toUpperCase()}${w.slice(1)}</b></p>${grid(list.map((n) => n.name))}`;
}
