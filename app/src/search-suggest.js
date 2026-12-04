// A published Search Field's 'Did you mean shoes?' (ours: the oracle's search opens a results page, out of scope). When a
// search finds No results (search-find.js tells of it with an fe-search-none event), a line under the status offers the
// closest word the page's own text holds as a button: a press (or Enter on it) fills the box and searches it as Enter does
// (win.__searchFind.go), the matches marked and the status reading '1 of 4'. Closest is by letters typed wrong, missing,
// extra or swapped (editDistance): one edit up to five letters, two for longer, the most used word winning a tie. Nothing is
// offered for one or two letters or when no word is that close; a number or other non-letter word is kept as typed
// (suggestFor). Scripts, styles and the search block are not read; a closed accordion item's text is.

// Letters typed wrong, missing, extra or two swapped, each one step (optimal string alignment). Page Not Found's 'Did you
// mean' (missing-search.js) uses it too.
export function editDistance(a, b) {
  a = String(a); b = String(b);
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// The page's words, lowercased, each with how often it is used: { shoes: 4 }.
export function pageWords(doc) {
  const win = doc.defaultView, root = doc.getElementById('page') || doc.body, counts = {};
  const walker = doc.createTreeWalker(root, win.NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('script, style, noscript, template, textarea, select, .search-block') ? win.NodeFilter.FILTER_REJECT : win.NodeFilter.FILTER_ACCEPT),
  });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    for (const w of n.nodeValue.toLowerCase().match(/[\p{L}\p{M}]+/gu) || []) counts[w] = (counts[w] || 0) + 1;
  }
  return counts;
}

// The page word closest to word, or null: one edit up to five letters, two for longer; fewest edits, then most used.
export function closestWord(word, counts, editDistance) {
  const w = String(word ?? '').toLowerCase();
  if (w.length < 3 || /\P{L}/u.test(w.replace(/\p{M}/gu, ''))) return null;
  const most = w.length <= 5 ? 1 : 2;
  let best = null, bestD = Infinity, bestN = 0;
  for (const [k, n] of Object.entries(counts || {})) {
    if (k === w || k.length < 3 || Math.abs(k.length - w.length) > most) continue;
    const d = editDistance(w, k);
    if (d <= most && (d < bestD || (d === bestD && n > bestN))) { best = k; bestD = d; bestN = n; }
  }
  return best;
}

// The query with each letter word the page lacks put right; null when one cannot be or none needed it. A word that is
// not letters only (10, 4.5, t-shirt) stays as typed: pageWords holds letter words only, so it is never there to match.
// The page script passes its helpers in (near, dist): there the defaults' names are not in scope.
export function suggestFor(query, counts, near = closestWord, dist = editDistance) {
  const out = [];
  let changed = false;
  for (const typed of String(query ?? '').split(/\s+/).filter(Boolean)) {
    const w = typed.toLowerCase();
    if (/\P{L}/u.test(w.replace(/\p{M}/gu, ''))) { out.push(typed); continue; }
    if (counts?.[w]) { out.push(w); continue; }
    const best = near(w, counts, dist);
    if (!best) return null;
    out.push(best);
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
