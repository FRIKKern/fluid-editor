// All pages in the canvas Find bar (ours, not read on the oracle): its This page / All pages switch. With All pages a
// list under the bar names each other page of the site holding the typed words (the demo, the site's pages and the pages
// made here, read as Add a Section's Other Pages reads them, page-sections.js), 'About: 3 matches', with the first
// match's words round it. A press, or Enter on a focused row, opens that page in the editor (the Exit question first when
// there are unsaved changes, as the Pages menu asks) with the Find bar open on the same words and the first match
// selected. The page being edited keeps its own '1 of 3'; Replace stays on this page only, and the list says so.
import { findBlocks, findText } from './find-blocks.js';
import { spansAt } from './find-case.js';
import { loadOtherPages } from './page-sections.js';
import { sitePages, madePages, pageHref } from './page-list.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const plain = (t) => String(t).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// The words round the first place needle stands in text (as the switches say): some before, more after, '…' where cut.
function snippet(text, needle, how) {
  const t = plain(text), m = spansAt(t, needle, how)[0], i = m?.at ?? -1;
  if (i < 0) return t.length > 60 ? `${t.slice(0, 60)}…` : t;
  const a = Math.max(0, i - 24), e = Math.min(t.length, i + m.len + 36);
  return `${a ? '…' : ''}${t.slice(a, e)}${e < t.length ? '…' : ''}`;
}

// pages: [{ name, title, sections }] (loadOtherPages; sections null for a page that could not be read). One row per page
// holding q (any case and inside words unless how, the bar's { caseOn, wordOn }, says not), in the pages' order: { name, title, count, snippet }, count its matching blocks as findBlocks
// counts them, snippet the first one's words round the match. An empty q gives no rows.
export function siteFindRows(pages, q, words, how = {}) {
  const needle = String(q || '').trim(), rows = [];
  if (!needle) return rows;
  for (const p of pages || []) {
    if (!Array.isArray(p?.sections)) continue;
    const hits = findBlocks({ sections: p.sections }, needle, words, undefined, how);
    if (!hits.length) continue;
    const s = p.sections.find((x) => x.id === hits[0].sid), b = (s?.blocks || []).flatMap((x) => [x, ...(x.children || [])]).find((x) => x.id === hits[0].bid);
    rows.push({ name: p.name ?? null, title: p.title, count: hits.length, snippet: b ? snippet(findText(b, words), needle, how) : '' });
  }
  return rows;
}

export function siteFindHtml(pages, q, words, how = {}) {
  const note = '<p class="find-pages-note">Replace changes this page only.</p>';
  if (!String(q || '').trim()) return note;
  if (!pages) return `${note}<p class="find-pages-note" role="status">Reading the other pages</p>`;
  const rows = siteFindRows(pages, q, words, how);
  if (!rows.length) return `${note}<p class="find-pages-note" role="status">No other page holds these words</p>`;
  return `${note}<ul class="find-pages-list" aria-label="Other pages">${rows.map((r) => `<li><button type="button" class="find-pages-row" data-find-page="${esc(r.name ?? '')}"><strong>${esc(r.title)}: ${r.count} match${r.count === 1 ? '' : 'es'}</strong><span class="find-pages-snip">${esc(r.snippet)}</span></button></li>`).join('')}</ul>`;
}

// The words handed to the page opened from a row, kept for this tab only; taken (and forgotten) as the editor opens.
const HAND_KEY = 'fluid-editor:find-pages:v1';
export function handFind(name, q, store = globalThis.sessionStorage) {
  try { store.setItem(HAND_KEY, JSON.stringify({ page: name ?? null, q })); } catch {}
}
export function takeFind(current, store = globalThis.sessionStorage) {
  let v = null;
  try { v = JSON.parse(store.getItem(HAND_KEY) || 'null'); store.removeItem(HAND_KEY); } catch {}
  return v && typeof v.q === 'string' && v.q.trim() && (v.page ?? null) === (current ?? null) ? v.q : null;
}

// ed: { current() the page being edited, start(name) a page's model as it opens, go(href) leaving as the Pages menu
// does, words }. Gives what blockFind calls with each new bar, its box's words and its switches: { search(), close() }.
export function siteFind({ current, start, go, words, store = globalThis.localStorage }) {
  return (bar, query, how = () => ({})) => {
    let all = false, pages = null, run = 0;
    const list = document.createElement('div');
    list.className = 'find-pages';
    list.hidden = true;
    bar.append(list);
    const draw = () => { list.hidden = !all; list.innerHTML = all ? siteFindHtml(pages, query(), words, how()) : ''; };
    function scope(on) {
      all = on;
      for (const b of bar.querySelectorAll('[data-find-scope]')) b.setAttribute('aria-pressed', String((b.dataset.findScope === 'all') === on));
      if (on && !pages) {
        const r = ++run;
        loadOtherPages(current(), start, store, [...sitePages(), ...madePages(store)]).then((p) => { if (r === run) { pages = p; draw(); } }, () => { if (r === run) { pages = []; draw(); } });
      }
      draw();
    }
    bar.addEventListener('click', (e) => {
      const s = e.target.closest('[data-find-scope]'), row = e.target.closest('[data-find-page]');
      if (s) scope(s.dataset.findScope === 'all');
      if (row && query().trim()) { const name = row.dataset.findPage || null; handFind(name, query().trim()); go(pageHref(name)); }
    });
    return { search: () => { if (all) draw(); }, close: () => { run++; } };
  };
}
