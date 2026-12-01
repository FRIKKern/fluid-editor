// Find on the canvas (ours, not read on the oracle): Cmd+F (Ctrl+F off a Mac) with no field focused and no text being
// written opens a bar at the top of the canvas. Typing looks through the page's blocks' words (Text, Button labels,
// Accordion titles, Quote, Markdown and Code text) and reads "1 of 3", the first match selected and its section
// scrolled into view. Enter or Cmd+G go to the next, Shift+Enter or Cmd+Shift+G to the previous, round the ends.
// Escape closes the bar and keeps the block selected. A Code or Markdown editor keeps its own Cmd+F (code-find.js).
// Its Replace toggle opens a second box: Replace (Enter there) swaps the words in the current match's block and steps on,
// Replace All (Cmd+Enter there) every match on the page, each one undo step. Text keeps its tags (bold, links) round the
// new words; Code, Markdown and Scrolling blocks are found but not replaced, and the bar says so. Its All pages switch
// lists the other pages holding the words (find-pages.js). Its Match Case and Whole Word switches (Alt+C, Alt+W, kept for
// the next bar) narrow every match, and Replace keeps to them (find-case.js); its Pattern switch (.*, Alt+R) reads the box
// as a regular expression and Replace fills $1, $2 and $& (find-pattern.js). Its Look in menu adds link addresses, alt
// text and button labels to the words (find-lookin.js).
import { quoteOf } from './render.js';
import { matchAt, spansAt, putFor, swapText as swap, caseHtml, loadCase, saveCase } from './find-case.js';
import { patternProblem } from './find-pattern.js';
import { drawMarks } from './find-marks.js';
import { findText, lookText, foundWhere, replaceInPlaces, loadLookIn, saveLookIn, lookInHtml } from './find-lookin.js';

export { findText };

// Every block holding q (any case unless how.caseOn, inside words unless how.wordOn; find-case.js), in page order:
// section by section, a stack's children after it. shown(sid, b) leaves out what cannot be reached now (a block hidden in
// this view, a section the footer mode closes); a stack it leaves out takes its children with it. places: the Look in pick.
export function findBlocks(model, q, words, shown = () => true, how = {}, places = ['words']) {
  const needle = q.trim(), out = [];
  if (!needle) return out;
  for (const s of model.sections || []) {
    for (const b of s.blocks || []) {
      if (!shown(s.id, b)) continue;
      for (const x of [b, ...(b.children || [])]) if ((x === b || shown(s.id, x)) && matchAt(lookText(x, words, places), needle, how).length) out.push({ sid: s.id, bid: x.id });
    }
  }
  return out;
}

// Swaps every match in text for put (find-case.js swapText, as the switches say); the same in HTML, through its text nodes so the tags stay: a match over two nodes leaves its new words in the first.
function swapHtml(html, needle, put, how) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const nodes = [], w = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) nodes.push(w.currentNode);
  const starts = [];
  let p = 0;
  for (const n of nodes) { starts.push(p); p += n.data.length; }
  const at = spansAt(nodes.map((n) => n.data).join(''), needle, how);
  if (!at.length) return [html, 0];
  for (const sp of [...at].reverse()) {
    const s = sp.at, e = s + sp.len, fill = putFor(put, sp, how);
    let first = true;
    nodes.forEach((n, k) => {
      const a = starts[k];
      if (a >= e || a + n.data.length <= s) return;
      n.data = n.data.slice(0, Math.max(s, a) - a) + (first ? fill : '') + n.data.slice(Math.min(e, a + n.data.length) - a);
      first = false;
    });
  }
  return [t.innerHTML, at.length];
}
// Swaps needle for put in block b's words; the count swapped, or -1 for a block Replace leaves as it is.
export function replaceIn(b, needle, put, how = {}) {
  if (!needle) return 0;
  if (b.type === 'text') { const [html, n] = swapHtml(b.html || '', needle, put, how); if (n) b.html = html; return n; }
  if (b.type === 'button') { const [label, n] = swap(b.label || '', needle, put, how); if (n) b.label = label; return n; }
  if (b.type === 'accordion') return (b.items || []).reduce((sum, it) => { const [title, n] = swap(it.title || '', needle, put, how); if (n) it.title = title; return sum + n; }, 0);
  if (b.standin === 'quote') {
    const q = quoteOf(b), [quote, n] = swap(q.quote, needle, put, how), [source, m] = swap(q.source || '', needle, put, how);
    if (n) b.quote = quote;
    if (m) b.source = source;
    return n + m;
  }
  return b.type === 'code' || b.type === 'markdown' || b.textHtml != null ? -1 : 0;
}
const blockOf = (model, h) => {
  for (const b of model.sections.find((s) => s.id === h.sid)?.blocks || []) for (const x of [b, ...(b.children || [])]) if (x.id === h.bid) return x;
  return null;
};

export const isFindKey = (e) => (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.code === 'KeyF';
const isNextKey = (e) => (e.metaKey || e.ctrlKey) && !e.altKey && e.code === 'KeyG';

// stage: the element the bar goes in; ed: { model(), words, shown(sid, b), select(sid, bid), reveal(sid), back(), change(fn),
// frame(), where(hit), site(bar, query, how) }, shown(sid, b) whether a match can be stepped to now (no b: the section alone),
// change running fn(model), which returns the step's name, as one undo step; frame() the canvas's box in the
// stage and its page's height, { left, top, width, height, page }; where(hit) the block's box in the canvas's view and its
// top on the page, { box, top }, or null for a block hidden in this view (find-marks.js draws them); site, optional, gives
// the All pages switch's list for a new bar (find-pages.js siteFind), how() the switches' { caseOn, wordOn, regexOn }.
export function blockFind(stage, ed) {
  let bar = null, layer = null, hits = [], at = 0, site = null, how = { caseOn: false, wordOn: false, regexOn: false }, places = ['words'];
  const box = () => bar.querySelector('.find-blocks-q');
  const count = () => bar.querySelector('.find-blocks-count');
  const SKIP = 'Code, Markdown and Scrolling blocks are not replaced';
  function show(said = '') {
    count().textContent = !box().value.trim() ? '' : hits.length ? `${at + 1} of ${hits.length}` : 'No results';
    if (!said && how.regexOn) said = patternProblem(box().value.trim());
    if (hits.length && !said) { const b = blockOf(ed.model(), hits[at]); said = b ? foundWhere(b, ed.words, places, box().value.trim(), how) : ''; }
    bar.querySelector('.find-blocks-note').textContent = said;
    if (hits.length) {
      const h = hits[at];
      ed.select(h.sid, h.bid);
      ed.reveal(h.sid);
    }
    refresh();
  }
  // Every match's ring and its mark on the edge strip, placed again after a scroll, a reflow or a view switch.
  function refresh() {
    if (!bar) return;
    if (!layer) { layer = document.createElement('div'); layer.className = 'find-marks'; layer.setAttribute('aria-label', 'Matches'); stage.append(layer); }
    const f = ed.frame();
    Object.assign(layer.style, { left: `${f.left}px`, top: `${f.top}px`, width: `${f.width}px`, height: `${f.height}px` });
    drawMarks(layer, hits.map((h, i) => { const w = ed.where(h); return w && { ...w, current: i === at }; }), { height: f.page }, (i) => { at = i; show(); box().focus({ preventScroll: true }); });
  }
  const reach = () => findBlocks(ed.model(), box().value, ed.words, ed.shown, how, places);
  function search() { hits = reach(); at = 0; show(); site?.search(); }
  // Match Case, Whole Word or Pattern flipped: kept for the next bar, and the matches found again.
  function flip(k) {
    how = { ...how, [k]: !how[k] };
    bar.querySelector(`[data-find-case="${k}"]`)?.setAttribute('aria-pressed', String(how[k]));
    saveCase(how);
    search();
  }
  // A Look in place flipped (the last one on stays): kept for the next bar, and the matches found again.
  function look(k) {
    const next = places.includes(k) ? places.filter((p) => p !== k) : [...places, k];
    if (!next.length) return;
    places = next;
    bar.querySelectorAll('[data-find-look]').forEach((el) => el.setAttribute('aria-checked', String(places.includes(el.dataset.findLook))));
    saveLookIn(places);
    search();
  }
  function step(by) {
    if (!hits.length) return;
    at = (at + by + hits.length) % hits.length;
    show();
  }
  // The current match's block, or every match's, with the Replace box's words; the bar steps on to the next block.
  function replace(all) {
    const needle = box().value.trim(), put = bar.querySelector('.find-blocks-with').value;
    if (!needle || !hits.length) return;
    // Replace All takes a block hidden in this view too, as its words show in the other one.
    const list = all ? findBlocks(ed.model(), needle, ed.words, (sid) => ed.shown(sid), how, places) : [hits[at]], was = hits[at];
    let done = 0, skipped = 0;
    ed.change((model) => {
      for (const h of list) {
        const b = blockOf(model, h);
        if (!b) continue;
        const w = places.includes('words') ? replaceIn(b, needle, put, how) : 0, n = replaceInPlaces(b, needle, put, places, how);
        if (w < 0 && !n) skipped++; else done += Math.max(w, 0) + n;
      }
      return `Replaced ${done} match${done === 1 ? '' : 'es'}`;
    });
    hits = reach();
    const k = hits.findIndex((h) => h.sid === was.sid && h.bid === was.bid);
    at = all || !hits.length ? 0 : k >= 0 ? (k + 1) % hits.length : Math.min(at, hits.length - 1);
    show(skipped ? SKIP : '');
  }
  function close() {
    if (!bar) return;
    bar.remove();
    layer?.remove();
    site?.close();
    bar = null; layer = null; hits = []; site = null;
    ed.back();
  }
  // q: words to look for at once (a page opened from All pages' list).
  function open(q) {
    if (!bar) {
      how = loadCase();
      places = loadLookIn();
      bar = document.createElement('div');
      bar.className = 'find-blocks';
      bar.setAttribute('role', 'search');
      bar.setAttribute('aria-label', 'Find blocks');
      bar.innerHTML = '<input type="text" class="find-blocks-q" aria-label="Find on page" placeholder="Find" spellcheck="false">' + caseHtml(how) + lookInHtml(places) + '<span class="find-blocks-count" role="status" aria-live="polite"></span>'
        + '<button type="button" class="find-blocks-toggle" aria-expanded="false" aria-controls="find-blocks-with">Replace</button>'
        + '<div class="find-blocks-row" id="find-blocks-with" hidden><input type="text" class="find-blocks-with" aria-label="Replace with" placeholder="Replace" spellcheck="false">'
        + '<button type="button" data-find-replace="one">Replace</button><button type="button" data-find-replace="all">Replace All</button></div><span class="find-blocks-note" aria-live="polite"></span>'
        + (ed.site ? '<span class="find-blocks-scope" role="group" aria-label="Look through"><button type="button" data-find-scope="page" aria-pressed="true">This page</button><button type="button" data-find-scope="all" aria-pressed="false">All pages</button></span>' : '');
      box().addEventListener('input', () => search());
      bar.addEventListener('click', (e) => {
        const t = e.target.closest('.find-blocks-toggle'), r = e.target.closest('[data-find-replace]'), c = e.target.closest('[data-find-case]');
        const lb = e.target.closest('.find-lookin-btn'), lk = e.target.closest('[data-find-look]'), menu = bar.querySelector('.find-lookin-menu');
        if (c) flip(c.dataset.findCase);
        if (lb) { menu.hidden = !menu.hidden; lb.setAttribute('aria-expanded', String(!menu.hidden)); }
        else if (!lk && !menu.hidden) { menu.hidden = true; bar.querySelector('.find-lookin-btn').setAttribute('aria-expanded', 'false'); }
        if (lk) look(lk.dataset.findLook);
        if (t) {
          const row = bar.querySelector('.find-blocks-row');
          row.hidden = !row.hidden;
          t.setAttribute('aria-expanded', String(!row.hidden));
          (row.hidden ? box() : bar.querySelector('.find-blocks-with')).focus();
        }
        if (r) replace(r.dataset.findReplace === 'all');
      });
      bar.addEventListener('keydown', (e) => {
        // The bar's keys are its own: none reaches the canvas's shortcuts.
        e.stopPropagation();
        const menu = bar.querySelector('.find-lookin-menu');
        if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); menu.hidden = true; bar.querySelector('.find-lookin-btn').setAttribute('aria-expanded', 'false'); bar.querySelector('.find-lookin-btn').focus(); return; }
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key === 'Enter' && e.target.matches('.find-blocks-with')) { e.preventDefault(); replace(e.metaKey || e.ctrlKey); return; }
        if (e.key === 'Enter' && e.target.matches('.find-blocks-q')) { e.preventDefault(); step(e.shiftKey ? -1 : 1); return; }
        if (e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && ['KeyC', 'KeyW', 'KeyR'].includes(e.code)) { e.preventDefault(); flip({ KeyC: 'caseOn', KeyW: 'wordOn', KeyR: 'regexOn' }[e.code]); return; }
        if (isNextKey(e)) { e.preventDefault(); step(e.shiftKey ? -1 : 1); return; }
        if (isFindKey(e)) { e.preventDefault(); box().select(); }
      });
      stage.append(bar);
      site = ed.site?.(bar, () => box().value, () => how) || null;
    }
    if (typeof q === 'string') { box().value = q; search(); }
    box().focus();
    box().select();
  }
  return { open, close, refresh, isOpen: () => !!bar };
}
