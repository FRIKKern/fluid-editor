// A published Search Field's 'Did you mean shoes?' (ours: the oracle's search opens a results page, out of scope). When a
// search finds No results (search-find.js tells of it with an fe-search-none event), a line under the status offers the
// closest word the page's own text holds as a button: a press (or Enter on it) fills the box and searches it as Enter does
// (win.__searchFind.go), the matches marked and the status reading '1 of 4'. Closest is by letters typed wrong, missing,
// extra or swapped (editDistance): one edit up to five letters, two for longer, the most used word winning a tie. Nothing is
// offered for one or two letters, for numbers or when no word is that close; a number in a longer query is kept as typed
// ('size 10 shoos' offers 'size 10 shoes'). Scripts, styles and the search block are not
// read; a closed accordion item's text is.

// Letters typed wrong, missing, extra or two swapped, each one step (optimal string alignment). Page Not Found's 'Did you
// mean' (missing-search.js) uses it too. The full (a + 1) by (b + 1) grid was held in memory, so comparing a word of 40,000
// code points against another of 40,000 held 1.6 billion cells; three rolling rows of the shorter side ((min + 1) each) hold
// what the Damerau transposition needs (the row two back, one back and this one), so the memory is linear in the shorter
// side while the cells are read in the same order and give the same answer.
export function editDistance(a, b) {
  a = [...String(a ?? '').normalize()]; b = [...String(b ?? '').normalize()];
  // The grid was read as d[i][j], i over a and j over b; the transposition peeks at d[i - 2][j - 2]. Swapping so b is the
  // shorter side keeps the row width at min(a, b) + 1, as editDistance(a, b) === editDistance(b, a) for Damerau too
  // (insertion and deletion swap, substitution and transposition are both symmetric).
  if (a.length < b.length) { const t = a; a = b; b = t; }
  const n = a.length, m = b.length;
  let prev2 = new Array(m + 1).fill(0), prev1 = new Array(m + 1), row = new Array(m + 1).fill(0);
  for (let j = 0; j <= m; j++) prev1[j] = j;
  for (let i = 1; i <= n; i++) {
    row[0] = i;
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev1[j] + 1, row[j - 1] + 1, prev1[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      row[j] = v;
    }
    const t = prev2; prev2 = prev1; prev1 = row; row = t;
  }
  return prev1[m];
}

// The page's words, lowercased, each with how often it is used: { shoes: 4 }.
export function pageWords(doc) {
  const win = doc.defaultView, root = doc.getElementById('page') || doc.body, counts = Object.create(null);
  const walker = doc.createTreeWalker(root, win.NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('script, style, noscript, template, textarea, select, .search-block') ? win.NodeFilter.FILTER_REJECT : win.NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const tokens = n.nodeValue.normalize().toLowerCase().normalize().match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) || [];
    for (const w of tokens) if (!/\p{N}/u.test(w)) counts[w] = (counts[w] || 0) + 1;
  }
  return counts;
}

// The page word closest to word, or null: one edit up to five letters, two for longer; fewest edits, then most used.
export function closestWord(word, counts, editDistance) {
  const typed = String(word ?? '').normalize().toLowerCase().normalize();
  const letters = /^\p{L}[\p{L}\p{M}]*$/u, size = typed.match(/\p{L}/gu)?.length ?? 0;
  if (size < 3 || !letters.test(typed)) return null;
  const most = size <= 5 ? 1 : 2;
  let best = null, bestD = Infinity, bestN = 0;
  for (const [key, n] of Object.entries(counts || {})) {
    if (!Number.isFinite(n) || n <= 0) continue;
    const k = key.normalize().toLowerCase().normalize();
    if (k === typed || !letters.test(k)) continue;
    const length = k.match(/\p{L}/gu).length;
    if (length < 3 || Math.abs(length - size) > most) continue;
    const d = editDistance(typed, k);
    if (d <= most && (d < bestD || (d === bestD && n > bestN))) { best = k; bestD = d; bestN = n; }
  }
  return best;
}

// The query with each letter word the page lacks put right; null when one cannot be or none needed it. A word that is not
// letters only (10, 4.5, A-1) is kept as typed: pageWords counts letter words alone, so it is never among them.
export function suggestFor(query, counts, closestWord, editDistance) {
  const out = [], words = Object.create(null);
  for (const [key, n] of Object.entries(counts ?? {})) {
    const w = key.normalize().toLowerCase().normalize();
    if (Number.isFinite(n) && n > 0) words[w] = (words[w] || 0) + n;
  }
  let changed = false;
  for (const token of String(query ?? '').split(/\s+/).filter(Boolean)) {
    const w = token.normalize().toLowerCase().normalize();
    if (words[w] || !/^\p{L}[\p{L}\p{M}]*$/u.test(w)) { out.push(token); continue; }
    const near = closestWord(w, words, editDistance);
    if (!near) return null;
    out.push(near);
    changed = true;
  }
  return changed ? out.join(' ') : null;
}

// Its helpers come in as arguments: the page script is this function's text (SEARCH_FIND_SCRIPT).
export function bindSearchSuggest(doc, editDistance, pageWords, closestWord, suggestFor) {
  const win = doc.defaultView;
  if (win.__searchSuggest) return;
  win.__searchSuggest = true;
  const drop = (block) => block?.querySelector('.search-suggest')?.remove();
  doc.addEventListener('fe-search-none', (e) => {
    const input = e.detail?.input, block = input?.closest('.search-block');
    if (!block) return;
    drop(block);
    const said = suggestFor(String(e.detail.query || ''), pageWords(doc), closestWord, editDistance);
    if (!said) return;
    const line = doc.createElement('div'), b = doc.createElement('button');
    line.className = 'search-suggest';
    b.type = 'button';
    b.className = 'search-suggest-word';
    b.textContent = said;
    b.addEventListener('click', () => {
      drop(block);
      block.querySelector('.search-pages')?.remove(); // the 'Also on' list was for the word typed
      input.value = said;
      input.focus();
      win.__searchFind?.go(input, 0);
    });
    line.append('Did you mean ', b, '?');
    (block.querySelector('.search-status') || input).after(line);
  });
  // Any new search, Escape or a change to the box takes the offer away.
  doc.addEventListener('keydown', (e) => {
    if (e.target?.matches?.('.search-block .search-input') && (e.key === 'Enter' || e.key === 'Escape' || e.key === 'F3')) drop(e.target.closest('.search-block'));
  }, true);
  doc.addEventListener('input', (e) => { if (e.target?.matches?.('.search-block .search-input')) drop(e.target.closest('.search-block')); });
}
export const SEARCH_SUGGEST_SCRIPT = `(${bindSearchSuggest})(document, ${editDistance}, ${pageWords}, ${closestWord}, ${suggestFor});`;
