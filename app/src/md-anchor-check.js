// Broken in-page links in the Markdown Code Editor view's Preview (ours, not read on the oracle). A link to #name whose
// name is neither a heading of this text nor a section Anchor Link, block id or id on the page is underlined red, with a
// tip. The view's head counts them; a press on the count lists them by line, and a press on a row puts the caret on that
// line, as the Outline does. Links to other pages and web addresses are not checked. Folded text counts: the check reads
// the whole text. Nothing in the text changes and nothing is published.
import { markdownHtml, markdownLineKinds } from './markdown.js';

// [words](#target) or [words](<#target> "title"); an image's ![…] is no link.
const LINK = /(!?)\[((?:\\.|[^\]\\])*)\]\(\s*<?#([^)\s>]*)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A heading's id, as most Markdown sites make it: lower case, marks dropped, spaces as '-'. 'Our Team!' is #our-team.
export const slug = (t) => t.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-');

// What a '#' in this text can land on: its headings' ids and any id="" in its raw HTML, as the reader draws them, then
// the page's own ids.
function knownOf(text, pageIds) {
  const html = markdownHtml(text), heads = new Set(), ids = new Set(pageIds);
  for (const m of html.matchAll(/<h[1-6]>([\s\S]*?)<\/h[1-6]>/g)) heads.add(slug(unescape(m[1].replace(/<[^>]*>/g, ''))));
  for (const m of html.matchAll(/\sid="([^"]*)"/g)) ids.add(unescape(m[1]));
  return (t) => ids.has(t) || heads.has(t.toLowerCase());
}

// The in-page links of a Markdown text whose target is on neither it nor the page, in order: { line (1-based), words,
// target }. Lines on or in a code fence and code spans are skipped; a bare '#' (the page's top) is fine.
export function mdBrokenAnchors(text, pageIds = []) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n'), kinds = markdownLineKinds(lines.map((l) => l.replace(/\t/g, '    ')));
  const known = knownOf(text, pageIds), out = [];
  lines.forEach((l, i) => {
    if (kinds[i]) return;
    const plain = l.replace(/(`+)[\s\S]*?\1/g, (m) => ' '.repeat(m.length));
    for (const m of plain.matchAll(LINK)) {
      const target = decode(m[3]);
      if (!m[1] && target && !known(target)) out.push({ line: i + 1, words: m[2].trim(), target });
    }
  });
  return out;
}

export const mdAnchorTip = (target) => `No heading or section named #${target}`;
export const mdAnchorCount = (n) => `${n} broken link${n === 1 ? '' : 's'}`;
export const mdAnchorRowsHtml = (bad) => bad.map((b) => `<button type="button" role="menuitem" class="md-anchors-row" data-md-anchor-line="${b.line}"><span class="md-anchors-at">Line ${b.line}</span> ${esc(b.words || '(no words)')} <span class="md-anchors-to">#${esc(b.target)}</span></button>`).join('');
const WRAP = '<div class="md-anchors-wrap"><button type="button" class="md-anchors-btn" aria-haspopup="true" aria-expanded="false" data-md-anchors hidden></button><div class="md-anchors" role="menu" aria-label="Broken links" hidden></div></div>';

// The page's names: section Anchor Links, block ids (and their block-<id>), and any id inside a section.
function pageIds() {
  const d = document.getElementById('site-frame')?.contentDocument, out = [];
  if (!d) return out;
  for (const e of d.querySelectorAll('section[data-section-id][id], section[data-section-id] [id]')) out.push(e.id);
  for (const e of d.querySelectorAll('[data-block-id]')) out.push(e.dataset.blockId);
  return out;
}

// Run each time the Preview is drawn: marks its broken links and sets the head's count and list.
export function markAnchors(box, text) {
  const pane = box.querySelector('.code-modal-preview'), head = box.querySelector('.code-modal-head');
  if (!pane || !head) return;
  const ids = pageIds(), known = knownOf(text, ids), bad = mdBrokenAnchors(text, ids);
  for (const a of pane.querySelectorAll('a[href^="#"]')) {
    const t = decode(a.getAttribute('href').slice(1));
    if (t && !known(t)) { a.classList.add('md-anchor-bad'); a.title = mdAnchorTip(t); }
  }
  if (!head.querySelector('.md-anchors-wrap')) head.insertAdjacentHTML('beforeend', WRAP);
  const btn = head.querySelector('[data-md-anchors]'), list = head.querySelector('.md-anchors');
  btn.hidden = !bad.length;
  btn.textContent = mdAnchorCount(bad.length);
  list.innerHTML = mdAnchorRowsHtml(bad);
  if (!bad.length) show(box, false);
}

function show(box, on) {
  const btn = box.querySelector('[data-md-anchors]'), list = box.querySelector('.md-anchors');
  if (!btn || !list) return;
  list.hidden = !on;
  btn.setAttribute('aria-expanded', String(on));
  if (on) list.querySelector('button')?.focus();
}
// A row's line, 1-based, to the caret: Go to line's own path (md-preview.js), loaded when first pressed.
const jump = (box, line) => import('./md-preview.js').then((m) => m.goTo(box, line - 1));

if (typeof document !== 'undefined') {
  // The view stops presses before they reach the document, so they are heard on the way down.
  document.addEventListener('pointerdown', (e) => {
    const box = document.querySelector('#code-modal .code-modal-box.is-md');
    if (box && !e.target.closest?.('.md-anchors-wrap')) show(box, false);
  }, true);
  document.addEventListener('click', (e) => {
    const box = e.target.closest?.('#code-modal .code-modal-box.is-md');
    if (!box) return;
    if (e.target.closest('[data-md-anchors]')) { show(box, box.querySelector('.md-anchors').hidden); return; }
    const row = e.target.closest('[data-md-anchor-line]');
    if (row) { show(box, false); jump(box, Number(row.dataset.mdAnchorLine)); }
  }, true);
  document.addEventListener('keydown', (e) => {
    const box = document.querySelector('#code-modal .code-modal-box.is-md'), list = box?.querySelector('.md-anchors');
    if (!list || list.hidden || !list.contains(e.target)) return;
    const rows = [...list.querySelectorAll('button')], n = rows.indexOf(e.target);
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === 'Escape') { stop(); show(box, false); box.querySelector('[data-md-anchors]').focus(); }
    else if (e.key === 'Enter' && n >= 0) { stop(); show(box, false); jump(box, Number(rows[n].dataset.mdAnchorLine)); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); rows[(n + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length]?.focus(); }
    else if (e.key === 'Tab') show(box, false);
  }, true);
}
