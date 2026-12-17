// Broken in-page links in the Markdown Code Editor view's Preview (ours, not read on the oracle). A link to #name whose
// name is neither a heading of this text nor a section Anchor Link, block id or id on the page is underlined red, with a
// tip. The view's head counts them; a press on the count lists them by line, and a press on a row puts the caret on that
// line, as the Outline does. Links to other pages and web addresses are not checked. Folded text counts: the check reads
// the whole text. Nothing in the text changes and nothing is published.
import { markdownHtml, markdownLineKinds } from './markdown.js';
import { headingSlug } from './heading-links.js';

// [words](#target) or [words](<#target> "title"): what follows the ] up to the target, and from the target's end.
const TO_TARGET = /\(\s*<?#/y, AFTER_TARGET = />?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/y;

// A line's in-page links, { words, target }, its brackets read as the Markdown reader reads them (labelCloses in
// markdown.js): a \ escapes the next character, so \[a](#x) is no link; a label keeps its own [ ] pairs, so
// [a [b] c](#x) is one, and a link in a label counts too. An image's ![…] is no link, nor is a target holding a (, as the
// reader draws neither. One pass pairs the brackets and one reads the links; a target's end and what follows it are read
// once each. One pattern tried from every [ scanned on to the line's end from each unclosed one, in time the square of
// the line: a line of 64,000 [ took seconds each time the Preview was drawn.
function inPageLinks(line) {
  const closes = new Map(), open = [], out = [];
  for (let j = 0; j < line.length; j++) {
    if (line[j] === '\\') j++;
    else if (line[j] === '[') open.push(j);
    else if (line[j] === ']' && open.length) closes.set(open.pop(), j);
  }
  if (!closes.size) return out;
  const ends = new Int32Array(line.length + 1).fill(line.length), after = new Map(), skip = new Map();
  for (let j = line.length - 1; j >= 0; j--) ends[j] = /[()\s>]/.test(line[j]) ? j : ends[j + 1];
  for (let j = 0, bang = -2; j < line.length; j++) {
    const c = line[j];
    if (skip.has(j)) { j = skip.get(j) - 1; continue; } // a link's ](#target), once its label is read
    if (c === '\\') { j++; continue; }
    if (c === '!') { bang = j; continue; }
    if (c !== '[' || !closes.has(j)) continue;
    const close = closes.get(j);
    TO_TARGET.lastIndex = close + 1;
    if (!TO_TARGET.test(line)) continue;
    const at = TO_TARGET.lastIndex, end = ends[at];
    if (!after.has(end)) { AFTER_TARGET.lastIndex = end; after.set(end, AFTER_TARGET.test(line) ? AFTER_TARGET.lastIndex : -1); }
    if (after.get(end) < 0) continue;
    if (bang === j - 1) { j = after.get(end) - 1; continue; }
    out.push({ words: line.slice(j + 1, close), target: line.slice(at, end) });
    skip.set(close, after.get(end));
  }
  return out;
}
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A heading's ids as the published page gives them (heading-links.js anchorHeadings, on this text alone): every id="" in
// the text's raw HTML is taken first, as the page takes every id it holds; then each H1 to H4 takes its older id in order,
// then every heading in order takes its id with its own older one set free, and keeps that one too. An id is headingSlug's,
// numbered on (#intro, #intro-2) past the ids taken; next holds where each base's count got to, so many repeated headings
// stay linear. Only a heading's own older id is ever free again, and it is checked first.
function headingIds(found, reserved) {
  const taken = new Set(reserved), next = new Map(), out = new Set();
  const take = (words, legacy, freed = null) => {
    const base = headingSlug(words, new Set(), legacy);
    let id = base;
    if (taken.has(base)) {
      const m = freed?.startsWith(`${base}-`) ? freed.slice(base.length + 1) : '';
      let n = next.get(base) ?? 2;
      if (/^[1-9]\d*$/.test(m) && +m >= 2 && +m < n && `${base}-${+m}` === freed) id = freed;
      else {
        while (taken.has(`${base}-${n}`)) n++;
        id = `${base}-${n}`;
        next.set(base, n + 1);
      }
    }
    taken.add(id);
    return id;
  };
  const legacy = found.map((h) => (h.level <= 4 ? take(h.words, true) : null));
  found.forEach((h, i) => {
    if (legacy[i]) taken.delete(legacy[i]);
    const id = take(h.words, false, legacy[i]);
    out.add(id);
    if (legacy[i] && legacy[i] !== id) { taken.add(legacy[i]); out.add(legacy[i]); }
  });
  return out;
}

// What a '#' in this text can land on: its headings' ids and any id="" in its raw HTML, as the reader draws them, then
// the page's own ids.
function knownOf(text, pageIds) {
  const html = markdownHtml(text), own = [...html.matchAll(/\sid="([^"]*)"/g)].map((m) => unescape(m[1]));
  const heads = headingIds([...html.matchAll(/<h([1-6])>([\s\S]*?)<\/h\1>/g)]
    .map((m) => ({ level: +m[1], words: unescape(m[2].replace(/<[^>]*>/g, '')) })), own);
  const ids = new Set([...pageIds, ...own]);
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
    for (const link of inPageLinks(plain)) {
      const target = decode(link.target);
      if (target && !known(target)) out.push({ line: i + 1, words: link.words.trim(), target });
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
