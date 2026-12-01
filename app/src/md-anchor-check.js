// Broken in-page links in the Markdown Code Editor view's Preview (ours, not read on the oracle): a link to #name whose
// name is no heading of this text, no id="" in its HTML and no section Anchor Link or block id on the page is
// underlined red in the Preview, with a tip. The view's head counts them; a press lists them by line, and a press on a
// row puts the caret on that line, as the Outline does. Links to other pages and web addresses are not checked. The
// text is not changed and the published page is as before.
import { markdownLineKinds } from './markdown.js';
import { headingsOf } from './md-outline.js';
import { goTo } from './md-preview.js';

// A heading's id: its words, lower case, marks and punctuation dropped, spaces as hyphens ('Our Team!' is 'our-team').
export const headingId = (text) => String(text).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]*>/g, '')
  .toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');
const LINK = /(!?)\[((?:\\.|[^\]\\])*)\]\(\s*<?(#[^\s)>]*)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
const ID_ATTR = /\sid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi;
const name = (hash) => { try { return decodeURIComponent(hash.slice(1)); } catch { return hash.slice(1); } };

// The in-page links of a Markdown text whose target is nowhere: [{ line (1-based), words, target }], in order. Lines on
// or in a code fence and inline code are skipped; pageIds are the page's section anchors and block ids.
export function mdBrokenAnchors(text, pageIds = []) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n'), kinds = markdownLineKinds(lines.map((l) => l.replace(/\t/g, '    ')));
  const known = new Set([...pageIds].map(String));
  for (const h of headingsOf(text)) known.add(headingId(h.text));
  lines.forEach((l, i) => { if (kinds[i] !== 'code') for (const m of l.matchAll(ID_ATTR)) known.add(m[1] ?? m[2] ?? m[3]); });
  const out = [];
  lines.forEach((l, i) => {
    if (kinds[i] === 'code') return;
    const bare = l.replace(/(`+)[^`]*?\1/g, (s) => ' '.repeat(s.length));
    for (const m of bare.matchAll(LINK)) {
      const target = name(m[3]);
      if (m[1] || !target || known.has(target)) continue;
      out.push({ line: i + 1, words: m[2].replace(/\\(.)/g, '$1'), target });
    }
  });
  return out;
}

// The page's own targets: section Anchor Links and block ids, read off the canvas.
function pageIds() {
  const d = document.getElementById('site-frame')?.contentDocument, ids = [];
  if (!d) return ids;
  for (const s of d.querySelectorAll('section[id]')) ids.push(s.id);
  for (const b of d.querySelectorAll('[data-block-id]')) ids.push(b.dataset.blockId, `block-${b.dataset.blockId}`);
  return ids;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tip = (t) => `No heading or section named #${t}`;
export const mdAnchorsListHtml = (broken) => broken.map((b) => `<button type="button" role="menuitem" class="md-anchors-row" data-md-anchor-line="${b.line - 1}"><span>Line ${b.line}</span> ${esc(b.words || `#${b.target}`)} <span>#${esc(b.target)}</span></button>`).join('');
export const mdAnchorsCount = (n) => `${n} broken link${n === 1 ? '' : 's'}`;

// Drawn again with the Preview: red marks on its links, and the count in the view's head (none when nothing is broken).
export function mdAnchorPaint(box, pane, full) {
  const broken = mdBrokenAnchors(full, pageIds()), bad = new Set(broken.map((b) => b.target));
  for (const a of pane.querySelectorAll('a[href^="#"]')) {
    const t = name(a.getAttribute('href'));
    if (t && bad.has(t)) { a.classList.add('md-anchor-broken'); a.title = tip(t); }
  }
  const head = box.querySelector('.code-modal-head');
  let wrap = head?.querySelector('.md-anchors-wrap');
  if (!head) return;
  if (!wrap) {
    head.insertAdjacentHTML('beforeend', '<div class="md-anchors-wrap"><button type="button" class="md-anchors-btn" aria-haspopup="true" aria-expanded="false" data-md-anchors></button><div class="md-anchors" role="menu" aria-label="Broken links" hidden></div></div>');
    wrap = head.querySelector('.md-anchors-wrap');
  }
  wrap.hidden = !broken.length;
  wrap.querySelector('[data-md-anchors]').textContent = mdAnchorsCount(broken.length);
  wrap.querySelector('.md-anchors').innerHTML = mdAnchorsListHtml(broken);
  if (!broken.length) show(wrap, false);
}
function show(wrap, on) {
  wrap.querySelector('.md-anchors').hidden = !on;
  wrap.querySelector('[data-md-anchors]').setAttribute('aria-expanded', String(on));
  if (on) wrap.querySelector('.md-anchors-row')?.focus();
}

if (typeof document !== 'undefined') {
  // The view stops presses before they reach the document, so they are heard on the way down.
  document.addEventListener('pointerdown', (e) => {
    const wrap = document.querySelector('#code-modal .md-anchors-wrap');
    if (wrap && !wrap.contains(e.target)) show(wrap, false);
  }, true);
  document.addEventListener('click', (e) => {
    const wrap = e.target.closest?.('#code-modal .md-anchors-wrap');
    if (!wrap) return;
    if (e.target.closest('[data-md-anchors]')) { show(wrap, wrap.querySelector('.md-anchors').hidden); return; }
    const row = e.target.closest('[data-md-anchor-line]');
    if (row) { show(wrap, false); goTo(wrap.closest('.code-modal-box'), Number(row.dataset.mdAnchorLine)); }
  }, true);
  document.addEventListener('keydown', (e) => {
    const wrap = e.target.closest?.('#code-modal .md-anchors-wrap');
    if (wrap && e.key === 'Escape' && !wrap.querySelector('.md-anchors').hidden) { e.preventDefault(); e.stopImmediatePropagation(); show(wrap, false); wrap.querySelector('[data-md-anchors]').focus(); }
  }, true);
}
