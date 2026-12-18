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
import { decodeExportText, encodeFilePath, exportAttributes, exportRawEnd, exportTags, isExportPath } from './export-folders.js';

export const INDEX_FILE = 'search-index.js';
const SKIP_TAGS = new Set(['script', 'style', 'textarea', 'select', 'template', 'noscript']);
const RAW_TAGS = new Set(['script', 'style', 'textarea', 'noscript']);
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const isLetter = (c) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
const isNameChar = (c) => isLetter(c) || (c >= 48 && c <= 57) || c === 95 || c === 45;

// Where each tag's attributes end, for every place in s: the '>' that ends them, quoted values ("..." or '...', which may
// hold a '>') skipped, or -1 when no '>' ends them. A tag is <, an optional /, a letter, letters, digits, _ or -, its
// attributes and its '>', as /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y read it; that regex scanned to the
// end of the text from every '<' with no '>' after it. One pass from the end reads every place at once.
function tagEnds(s) {
  const n = s.length, ends = new Int32Array(n + 1);
  ends[n] = -1;
  let dq = -1, sq = -1;
  for (let q = n - 1; q >= 0; q--) {
    const c = s.charCodeAt(q);
    if (c === 62) ends[q] = q;
    else if (c === 34) ends[q] = dq < 0 ? -1 : ends[dq + 1];
    else if (c === 39) ends[q] = sq < 0 ? -1 : ends[sq + 1];
    else ends[q] = ends[q + 1];
    if (c === 34) dq = q;
    else if (c === 39) sq = q;
  }
  return ends;
}
const classHasSearch = (attrs) => attrs.get('class')?.split(/[\t\n\f\r ]+/).includes('search-block');

// The text nodes of html a visitor can read, as search-pages.js countOnPage walks them: scripts, styles, form lists,
// [hidden] parts and Search Fields left out. Plain string work, so it runs where Export Site runs and in Node.
export function pageWords(html) {
  const out = [], stack = [];
  // Where each open tag's name sits in stack, and how many open tags skip their words, so a closer and a text read the
  // stack in constant time instead of walking all of it.
  const at = new Map();
  let i = 0, skips = 0, src, ends;
  const skipping = () => skips > 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i), text = html.slice(i, lt < 0 ? html.length : lt);
    if (text.trim() && !skipping()) out.push(decodeExportText(text));
    if (lt < 0) break;
    if (html.startsWith('<!--', lt)) { const end = html.indexOf('-->', lt + 4); i = end < 0 ? html.length : end + 3; continue; }
    if (src === undefined) { src = typeof html === 'string' ? html : `${html}`; ends = tagEnds(src); }
    let p = lt + 1;
    const close = src.charCodeAt(p) === 47;
    if (close) p++;
    const from = p;
    if (isLetter(src.charCodeAt(p))) while (isNameChar(src.charCodeAt(++p)));
    const end = p > from && p <= src.length ? ends[p] : -1;
    if (end < 0) { if (!skipping()) out.push('<'); i = lt + 1; continue; }
    i = end + 1;
    const name = src.slice(from, p).toLowerCase(), attrs = src.slice(p, end);
    if (close) {
      const open = at.get(name);
      if (open?.length) {
        for (let k = open[open.length - 1]; stack.length > k;) {
          const t = stack.pop();
          at.get(t.name).pop();
          if (t.skip) skips--;
        }
      }
      continue;
    }
    if (RAW_TAGS.has(name)) { i = exportRawEnd(html, name, i); continue; }
    const foreign = name === 'svg' || name === 'math' || stack.at(-1)?.foreign;
    if (VOID_TAGS.has(name) || (foreign && /\/\s*$/.test(attrs))) continue;
    // A tag's attributes by lower-case name (the first of a name wins, as in a browser), so a word inside a quoted value,
    // title="Show hidden gems" or data-x="class=search-block", is never read as an attribute of its own.
    const named = exportAttributes({ attrs });
    const skip = SKIP_TAGS.has(name) || named.has('hidden') || classHasSearch(named);
    (at.get(name) ?? at.set(name, []).get(name)).push(stack.length);
    if (skip) skips++;
    stack.push({ name, skip, foreign });
  }
  return out;
}

const listed = (m, name) => !!m && isExportPath(name) && name.endsWith('.html') && !m.hideFromSearch && !m.noindex && !/(^|\/)404\.html$/.test(name);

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

function hasSearchField(html) {
  if (typeof html !== 'string') return false;
  for (const tag of exportTags(html)) if (!tag.close && classHasSearch(exportAttributes(tag))) return true;
  return false;
}

function namesSet(names) {
  if (!Array.isArray(names) || names.includes !== Array.prototype.includes) return null;
  const set = new Set();
  for (let k = 0, n = names.length; k < n; k++) set.add(names[k]);
  return set;
}

// Export Site's pages [{ name, text }] (shared files already split out) with the index: search-index.js after them, each
// page with a Search Field loading it with its links to the other listed pages, every page marking ?find=. As given when
// no page has a Search Field.
export function withSearchIndex(files, models, names) {
  // names asked once per file: an array's names go into a Set once (SameValueZero, as includes, holes read as undefined).
  const named = namesSet(names), has = (name) => (named ? named.has(name) : names.includes(name));
  const searchPages = new Set(files.filter((f) => has(f.name) && hasSearchField(f.text)));
  if (!searchPages.size) return files;
  const index = siteSearchIndex(models, names), listedNames = Object.keys(index.pages);
  const before = (text, add) => { const at = text.lastIndexOf('</body>'); return at < 0 ? text + add : text.slice(0, at) + add + text.slice(at); };
  const out = files.map((f) => {
    if (!has(f.name) || typeof f.text !== 'string') return f;
    let add = `<script>${FIND_MARK_SCRIPT}</script>\n`;
    if (searchPages.has(f)) {
      const links = listedNames.filter((n) => n !== f.name).map((n) => `<a href="${escapeHtml(encodeFilePath(n))}" data-page="${escapeHtml(n)}">${escapeHtml(index.pages[n].label)}</a>`).join('');
      add = `<template class="search-index-pages">${links}</template>\n<script src="${INDEX_FILE}"></script>\n${add}`;
    }
    return { ...f, text: before(f.text, add) };
  });
  const at = out.findIndex((f) => f.name === 'site.css');
  const file = { name: INDEX_FILE, text: `window.__searchIndex = ${JSON.stringify(index)};\n${INDEX_SEARCH_SCRIPT}\n` };
  if (at < 0) out.push(file); else out.splice(at + 1, 0, file);
  return out;
}
