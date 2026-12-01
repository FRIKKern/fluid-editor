// A published Search Field also looks through the site's other pages (ours: the oracle's search opens a results page,
// out of scope). Enter on a new search reads each other page's model (modelOf: its last Save in this browser when the page
// was opened with ?saved, else the page itself), renders it into a detached document and counts the words as search-find.js
// counts them on its own page. Under the status a list reads 'Also on: About (5), Services (4)', most first, each a link to
// that page with find=words (hrefOf), where the words are marked. Escape, emptying the box or a search found on no other
// page takes the list away. Only page.html binds this: an exported file has no other pages to read.
import { renderPage } from './render.js';
import { visibleSections } from './section-hide.js';
import { shownNow } from './block-schedule.js';

const SKIP = 'script, style, textarea, select, template, noscript, [hidden], .search-block';

// How many times the needle shows in a page's sections, text node by text node, as find() marks them.
export function countOnPage(model, needle, doc = document) {
  const out = doc.implementation.createHTMLDocument('');
  out.body.innerHTML = renderPage(shownNow(visibleSections(model))); // a block scheduled out now is not counted (block-schedule.js)
  const walker = out.createTreeWalker(out.body, 4 /* SHOW_TEXT */);
  let n = 0;
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (t.parentElement?.closest(SKIP)) continue;
    const text = t.nodeValue.toLowerCase();
    for (let k = text.indexOf(needle); k >= 0; k = text.indexOf(needle, k + needle.length)) n++;
  }
  return n;
}

// pages: [{ name, label }] other than the one shown; modelOf(name) resolves its model; hrefOf(name, query) its link.
export function bindSearchPages(doc, { pages, modelOf, hrefOf }) {
  let asked = 0; // a newer search wins over a slower read of an older one
  const blockOf = (input) => input.closest('.search-block');
  const drop = (input) => blockOf(input)?.querySelector('.search-pages')?.remove();
  const isBox = (t) => t && t.matches?.('.search-block .search-input') && !t.readOnly;
  doc.addEventListener('keydown', async (e) => {
    const input = e.target;
    if (!isBox(input)) return;
    if (e.key === 'Escape') { asked++; drop(input); return; }
    if (e.key !== 'Enter' || e.shiftKey) return;
    const query = input.value.trim(), needle = query.toLowerCase(), block = blockOf(input);
    if (!needle) { asked++; drop(input); return; }
    if (block.querySelector('.search-pages')?.dataset.query === needle) return; // stepping through the same search
    const mine = ++asked;
    drop(input);
    const found = [];
    for (const p of pages) {
      let n = 0;
      try { n = countOnPage(await modelOf(p.name), needle, doc); } catch {}
      if (n) found.push({ ...p, n });
    }
    if (mine !== asked || input.value.trim().toLowerCase() !== needle || !found.length) return;
    found.sort((a, b) => b.n - a.n);
    const list = doc.createElement('p');
    list.className = 'search-pages';
    list.dataset.query = needle;
    list.append('Also on: ');
    found.forEach((p, k) => {
      if (k) list.append(', ');
      const a = doc.createElement('a');
      a.href = hrefOf(p.name, query);
      a.dataset.count = p.n;
      a.textContent = `${p.label} (${p.n})`;
      list.append(a);
    });
    block.append(list);
  });
  doc.addEventListener('input', (e) => { if (isBox(e.target) && e.target.value.trim().toLowerCase() !== blockOf(e.target)?.querySelector('.search-pages')?.dataset.query) { asked++; drop(e.target); } });
}
