// Export Site's search index (ours, not read on the oracle): a Search Field in the downloaded site also finds words on
// its other pages, as page.html does (search-pages.js). Export Site writes each page's visible words, text node by text
// node, into search-index.js beside site.css; it is a script, so it loads opened from disk too. Every page with a Search
// Field loads it and lists, under the box's status, 'Also on: About (5), Services (4)', each a link to that page's file
// with ?find=words. The list's pages sit in the page as a <template> of links, so Folders (export-folders.js) makes them
// relative as it does every other link. Every page then marks ?find= words and shows the first (search-find.js mark).
// Pages hidden from search engines and Page Not Found are left out; a site with no Search Field writes no index.
import { renderPage, escapeHtml } from './render.js';
import { visibleSections } from './section-hide.js';
import { bindSearchPages } from './search-pages.js';
import { searchStem } from './search-stem.js';

export const INDEX_FILE = 'search-index.js';
const SKIP_TAGS = new Set(['script', 'style', 'textarea', 'select', 'template', 'noscript']);
const RAW_TAGS = new Set(['script', 'style', 'textarea', 'noscript']);
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const TAG = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (all, dec, hex, name) => {
  if (dec || hex) { try { return String.fromCodePoint(dec ? Number(dec) : parseInt(hex, 16)); } catch { return all; } }
  return NAMED[name.toLowerCase()] ?? all;
});

// A tag's attributes by lower-case name (the first of a name wins, as in a browser), so a word inside a quoted value,
// title="Show hidden gems" or data-x="class=search-block", is never read as an attribute of its own.
const ATTR = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
function attrsOf(text) {
  const out = new Map();
  for (const m of text.matchAll(ATTR)) {
    const key = m[1].toLowerCase();
    if (!out.has(key)) out.set(key, m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

// The text nodes of html a visitor can read, as search-pages.js countOnPage walks them: scripts, styles, form lists,
// [hidden] parts and Search Fields left out. Plain string work, so it runs where Export Site runs and in Node.
export function pageWords(html) {
  const out = [], stack = [];
  let i = 0;
  const skipping = () => stack.some((t) => t.skip);
  while (i < html.length) {
    const lt = html.indexOf('<', i), text = html.slice(i, lt < 0 ? html.length : lt);
    if (text.trim() && !skipping()) out.push(decode(text));
    if (lt < 0) break;
    if (html.startsWith('<!--', lt)) { const end = html.indexOf('-->', lt + 4); i = end < 0 ? html.length : end + 3; continue; }
    TAG.lastIndex = lt;
    const m = TAG.exec(html);
    if (!m) { if (!skipping()) out.push('<'); i = lt + 1; continue; }
    i = TAG.lastIndex;
    const name = m[2].toLowerCase(), attrs = m[3];
    if (m[1]) { const at = stack.map((t) => t.name).lastIndexOf(name); if (at >= 0) stack.length = at; continue; }
    if (RAW_TAGS.has(name)) { const end = html.toLowerCase().indexOf(`</${name}`, i); i = end < 0 ? html.length : html.indexOf('>', end) + 1 || html.length; continue; }
    if (VOID_TAGS.has(name) || /\/\s*$/.test(attrs)) continue;
    const named = attrsOf(attrs);
    const skip = SKIP_TAGS.has(name) || named.has('hidden') || (named.get('class') || '').split(/\s+/).includes('search-block');
    stack.push({ name, skip });
  }
  return out;
}

const listed = (m, name) => !!m && !m.hideFromSearch && !m.noindex && name !== '404.html';

// { pages: { 'about.html': { label, words: [text, ...] } } } for every page a search may list (names[i] is models[i]'s file).
export function siteSearchIndex(models, names) {
  const pages = {};
  models.forEach((m, i) => {
    if (!listed(m, names[i])) return;
    pages[names[i]] = { label: m.title || names[i].replace(/\.html$/, ''), words: pageWords(renderPage(visibleSections(m))) };
  });
  return { pages };
}

// Runs in the exported page: the 'Also on' list reads the index; each page's link comes from the page's own template.
export const INDEX_SEARCH_SCRIPT = `(() => { const { hitsIn } = (${searchStem})();
const INDEX = (window.__searchIndex && window.__searchIndex.pages) || {};
const countOnPage = (words, needle, doc) => (words || []).reduce((n, t) => n + hitsIn(t, needle, doc.documentElement.lang).length, 0);
const links = [...(document.querySelector('template.search-index-pages')?.content.querySelectorAll('a[data-page]') || [])];
const pages = links.filter((a) => INDEX[a.dataset.page]).map((a) => ({ name: a.dataset.page, label: a.textContent }));
const hrefOf = (name, q) => { const h = links.find((a) => a.dataset.page === name).getAttribute('href'); return /^blob:/.test(h) ? h : h + '?find=' + encodeURIComponent(q); };
(${bindSearchPages})(document, { pages, modelOf: (name) => INDEX[name].words, hrefOf });
})();`;

// Runs in every exported page of a site with an index: opened from an 'Also on' link (?find=words), the page marks them.
export const FIND_MARK_SCRIPT = "(() => { let w = ''; try { w = (new URLSearchParams(location.search).get('find') || '').trim(); } catch {} if (w) window.__searchFind?.mark(w); })();";

const hasSearchField = (html) => /\sclass="search-block[\s"]/.test(html);

// Export Site's pages [{ name, text }] (shared files already split out) with the index: search-index.js after them, each
// page with a Search Field loading it with its links to the other listed pages, every page marking ?find=. As given when
// no page has a Search Field.
export function withSearchIndex(files, models, names) {
  const html = files.filter((f) => names.includes(f.name));
  if (!html.some((f) => hasSearchField(f.text))) return files;
  const index = siteSearchIndex(models, names), listedNames = Object.keys(index.pages);
  const before = (text, add) => { const at = text.lastIndexOf('</body>'); return at < 0 ? text + add : text.slice(0, at) + add + text.slice(at); };
  const out = files.map((f) => {
    if (!names.includes(f.name)) return f;
    let add = `<script>${FIND_MARK_SCRIPT}</script>\n`;
    if (hasSearchField(f.text)) {
      const links = listedNames.filter((n) => n !== f.name).map((n) => `<a href="${escapeHtml(n)}" data-page="${escapeHtml(n)}">${escapeHtml(index.pages[n].label)}</a>`).join('');
      add = `<template class="search-index-pages">${links}</template>\n<script src="${INDEX_FILE}"></script>\n${add}`;
    }
    return { ...f, text: before(f.text, add) };
  });
  const at = out.findIndex((f) => f.name === 'site.css');
  const file = { name: INDEX_FILE, text: `window.__searchIndex = ${JSON.stringify(index)};\n${INDEX_SEARCH_SCRIPT}\n` };
  if (at < 0) out.push(file); else out.splice(at + 1, 0, file);
  return out;
}
