// Page Not Found's help (ours, as helpful not-found pages do): 'Did you mean About?' links the one to three site pages
// whose names are closest to the missing address, by letters typed wrong, swapped or missing (editDistance) and by words
// in common (nearPages); a name too far from every page shows none. Under it a Search the site box looks through the
// site's pages' words (the index rides on the form as data-pages: [name, title, href, words]) as the Search Field's page
// list counts them (search-pages.js), listing the pages that hold them, most first, each with its first matching words;
// Enter opens the first. The missing address's words prefill the box. Export Site's 404.html does not know the address it
// stands in for: its form carries data-address and the script reads the address from the browser, then adds the same
// 'Did you mean'. No imports: render.js and page.html both take MISSING_SEARCH_SCRIPT, which carries these functions.

// Letters typed wrong, missing, extra, or two side by side swapped: each counts one.
export function editDistance(a, b) {
  a = String(a); b = String(b);
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// The words an address names: its last part, without .html, split at anything not a letter or digit; parts with no
// letter left out. '/opening-hours' → 'opening hours'; '/404.html' → ''.
export function wordsOf(address) {
  let last = String(address ?? '').split(/[?#]/)[0].replace(/\/+$/, '').split('/').pop() || '';
  try { last = decodeURIComponent(last); } catch {}
  return last.replace(/\.html?$/i, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => /\p{L}/u.test(w)).join(' ');
}

// pages: [{ name, title }]. The names of up to three pages closest to the address, nearest first.
export function nearPages(name, pages) {
  const key = wordsOf(name);
  if (!key) return [];
  const allow = (a, b) => { const n = Math.max(a.length, b.length); return n <= 2 ? 0 : n <= 5 ? 1 : n <= 8 ? 2 : 3; };
  const split = (s) => String(s ?? '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const mine = split(key).filter((w) => w.length >= 3);
  const scored = [];
  for (const p of pages || []) {
    let best = Infinity;
    for (const whole of [split(p.name).join(' '), split(p.title).join(' ')]) {
      const d = whole ? editDistance(key, whole) : Infinity;
      if (d <= allow(key, whole)) best = Math.min(best, d);
    }
    for (const w of mine) {
      for (const theirs of [...split(p.name), ...split(p.title)].filter((t) => t.length >= 3)) {
        const d = editDistance(w, theirs);
        if (d <= allow(w, theirs)) best = Math.min(best, d + 0.5);
      }
    }
    if (best < Infinity) scored.push({ name: p.name, title: String(p.title ?? ''), best });
  }
  return scored.sort((a, b) => a.best - b.best || a.title.localeCompare(b.title)).slice(0, 3).map((p) => p.name);
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nearHtml = (links) => `<p class="missing-near" style="white-space:pre-wrap;">Did you mean ${links.map((l, k) => `${k ? (k === links.length - 1 ? ' or ' : ', ') : ''}<a class="missing-near-link" href="${esc(l.href)}">${esc(l.title)}</a>`).join('')}?</p>`;

// pages: [{ name, title, href, words, link }] (link: where a link written on the page goes; href: where a result goes).
// files: Export Site's 404.html, which reads the address from the browser (data-address).
export function missingSearchHtml(name, pages, files = false) {
  const near = nearPages(name, pages).map((n) => pages.find((p) => p.name === n)).map((p) => ({ title: p.title, href: p.link ?? p.href }));
  const index = JSON.stringify(pages.map((p) => [p.name ?? '', p.title, p.href, p.words || '']));
  return (near.length ? nearHtml(near) : '')
    + `<form class="missing-search" role="search" data-pages="${esc(index)}"${files ? ' data-address=""' : ''}>`
    + `<label class="missing-search-label">Search the site <input type="search" class="missing-search-input" name="q" value="${esc(wordsOf(name))}" autocomplete="off"></label>`
    + '<ul class="missing-search-results" aria-live="polite"></ul></form>';
}

// The box's list as the visitor types; Enter opens the first page listed. Bound once on the document, so a redraw keeps it.
export function bindMissingSearch(doc, nearPages, wordsOf) {
  const win = doc.defaultView;
  if (win.__missingSearch) return;
  win.__missingSearch = true;
  const pagesOf = (form) => { try { return JSON.parse(form.dataset.pages || '[]'); } catch { return []; } };
  const show = (form) => {
    const input = form.querySelector('.missing-search-input'), list = form.querySelector('.missing-search-results');
    const q = input.value.trim().toLowerCase();
    list.textContent = '';
    if (!q) return;
    const found = [];
    for (const [, title, href, words] of pagesOf(form)) {
      const hay = `${title} ${words}`, low = hay.toLowerCase();
      let n = 0;
      for (let k = low.indexOf(q); k >= 0; k = low.indexOf(q, k + q.length)) n++;
      if (!n) continue;
      const at = low.indexOf(q), from = Math.max(0, at - 30), to = Math.min(hay.length, at + q.length + 30);
      found.push({ title, href, n, words: `${from ? '…' : ''}${hay.slice(from, to).trim()}${to < hay.length ? '…' : ''}` });
    }
    found.sort((a, b) => b.n - a.n);
    for (const p of found) {
      const li = doc.createElement('li'), a = doc.createElement('a'), span = doc.createElement('span');
      a.href = p.href; a.textContent = p.title;
      span.className = 'missing-search-words'; span.textContent = p.words;
      li.append(a, ' ', span);
      list.append(li);
    }
    if (!found.length) { const li = doc.createElement('li'); li.textContent = 'No page holds these words.'; list.append(li); }
  };
  const setUp = (form) => {
    if (form.dataset.bound) return;
    form.dataset.bound = '1';
    if (form.hasAttribute('data-address')) {
      const input = form.querySelector('.missing-search-input'), here = wordsOf(win.location.pathname), pages = pagesOf(form);
      if (!input.value) input.value = here;
      const near = form.parentElement.querySelector('.missing-near') ? [] : nearPages(here, pages.map(([name, title]) => ({ name, title })));
      if (near.length) {
        const p = doc.createElement('p');
        p.className = 'missing-near';
        p.append('Did you mean ');
        near.forEach((n, k) => {
          const [, title, href] = pages.find((x) => x[0] === n);
          if (k) p.append(k === near.length - 1 ? ' or ' : ', ');
          const a = doc.createElement('a');
          a.className = 'missing-near-link'; a.href = href; a.textContent = title;
          p.append(a);
        });
        p.append('?');
        form.before(p);
      }
    }
    show(form);
  };
  doc.querySelectorAll('.missing-search').forEach(setUp);
  new win.MutationObserver(() => doc.querySelectorAll('.missing-search:not([data-bound])').forEach(setUp)).observe(doc.body, { childList: true, subtree: true });
  doc.addEventListener('input', (e) => { const form = e.target.closest?.('.missing-search'); if (form && e.target.matches('.missing-search-input')) show(form); });
  doc.addEventListener('submit', (e) => {
    const form = e.target.closest?.('.missing-search');
    if (!form) return;
    e.preventDefault();
    show(form);
    const first = form.querySelector('.missing-search-results a');
    if (first) win.location.href = first.href;
  });
}

export const MISSING_SEARCH_SCRIPT = `(() => { const editDistance = ${editDistance}; const wordsOf = ${wordsOf}; const nearPages = ${nearPages}; (${bindMissingSearch})(document, nearPages, wordsOf); })();`;
