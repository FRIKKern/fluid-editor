// Find on the canvas (ours, not read on the oracle): Cmd+F (Ctrl+F off a Mac) with no field focused and no text being
// written opens a bar at the top of the canvas. Typing looks through the page's blocks' words (Text, Button labels,
// Accordion titles, Quote, Markdown and Code text) and reads "1 of 3", the first match selected and its section
// scrolled into view. Enter or Cmd+G go to the next, Shift+Enter or Cmd+Shift+G to the previous, round the ends.
// Escape closes the bar and keeps the block selected. A Code or Markdown editor keeps its own Cmd+F (code-find.js).
// Its Replace toggle opens a second box: Replace (Enter there) swaps the words in the current match's block and steps on,
// Replace All (Cmd+Enter there) every match on the page, each one undo step. Text keeps its tags (bold, links) round the
// new words; Code, Markdown and Scrolling blocks are found but not replaced, and the bar says so. Its All pages switch
// lists the other pages holding the words (find-pages.js). Its Match Case, Whole Word and Pattern switches (Alt+C, Alt+W,
// Alt+R, kept for the next bar) narrow every match, and Replace keeps to them, Pattern filling $1 and $& (find-case.js). Its Look in menu adds link addresses, alt
// text and button labels to the words (find-lookin.js). ArrowUp and ArrowDown in its box step through the last ten
// searches, Alt+ArrowDown or its clock button lists them (find-recent.js).
import { quoteOf } from './render.js';
import { matchAt, spansAt, putFor, caseHtml, loadCase, saveCase } from './find-case.js';
import { patternProblem } from './find-pattern.js';
import { drawMarks } from './find-marks.js';
import { keepSearch, stepRecent, recentListHtml, recentHtml, readRecent, writeRecent } from './find-recent.js';
import { findText, lookText, foundWhere, replaceInPlaces, loadLookIn, saveLookIn, lookInHtml, lookInKey } from './find-lookin.js';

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

// Swaps every place needle starts in text (find-case.js matchAt, as the switches say) for put. A string text and needle
// are written in one walk from the front: cutting the whole text again round each match, last match first, made a label
// of 80,000 matches take about 3 s. The new words are still made last match first. Anything else (a number title, an
// object with its own slice, a needle whose words change as it is read, so its matches can overlap) takes the old walk,
// so it reads or throws as before.
// Whether spans are in order and apart, each a whole number of code units inside a text n long: what writing in one walk
// needs. A needle, or a how whose switches, change as they are read can give spans that overlap, which the old walk reads.
const apart = (at, n) => {
  let end = 0;
  for (const s of at) {
    if (!Number.isInteger(s.at) || !Number.isInteger(s.len) || s.len < 1 || s.at < end || s.at + s.len > n) return false;
    end = s.at + s.len;
  }
  return true;
};
function swap(text, needle, put, how) {
  const at = spansAt(text, needle, how);
  if (!at.length || typeof text !== 'string' || typeof needle !== 'string' || !apart(at, text.length)) {
    let out = text;
    for (const s of [...at].reverse()) out = out.slice(0, s.at) + putFor(put, s, how) + out.slice(s.at + s.len);
    return [out, at.length];
  }
  const puts = new Array(at.length);
  for (let i = at.length - 1; i >= 0; i--) puts[i] = '' + putFor(put, at[i], how);
  let out = '', from = 0;
  for (let i = 0; i < at.length; i++) {
    out += text.slice(from, at[i].at) + puts[i];
    from = at[i].at + at[i].len;
  }
  return [out + text.slice(from), at.length];
}
// The same in HTML, through its text nodes so the tags stay: a match over two nodes leaves its new words in the first.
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
  // A needle that is no string, or a how whose switches change as they are read, can give matches that overlap: the old
  // walk, as before.
  if (typeof needle !== 'string' || !apart(at, p)) {
    for (const m of [...at].reverse()) {
      const s = m.at, e = s + m.len, p = putFor(put, m, how);
      let first = true;
      nodes.forEach((n, k) => {
        const a = starts[k];
        if (a >= e || a + n.data.length <= s) return;
        n.data = n.data.slice(0, Math.max(s, a) - a) + (first ? p : '') + n.data.slice(Math.min(e, a + n.data.length) - a);
        first = false;
      });
    }
    return [t.innerHTML, at.length];
  }
  // Each node is rewritten once with every match over it, nodes and matches walked side by side: going through every node
  // for every match made a long Text quadratic. The new words are still made last match first, as before.
  const puts = new Array(at.length);
  for (let i = at.length - 1; i >= 0; i--) puts[i] = '' + putFor(put, at[i], how);
  let j = 0, given = 0;
  nodes.forEach((n, k) => {
    const a = starts[k], data = n.data, end = a + data.length;
    while (j < at.length && at[j].at + at[j].len <= a) j++;
    if (j === at.length || at[j].at >= end) return;
    let out = '', from = 0;
    for (let i = j; i < at.length && at[i].at < end; i++) {
      const s = at[i].at, e = s + at[i].len;
      out += data.slice(from, Math.max(s, a) - a);
      if (i >= given) { out += puts[i]; given = i + 1; }
      from = Math.min(e, end) - a;
    }
    n.data = out + data.slice(from);
  });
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
// Whether a page is plain data: objects (of Object.prototype or none) and arrays holding only values, no getters, setters
// or functions. Read with property descriptors, so no code of the page runs; a Proxy's traps still do.
const plainData = (root) => {
  const seen = new Set(), stack = [root];
  while (stack.length) {
    const v = stack.pop();
    if (typeof v === 'function') return false;
    if (v === null || typeof v !== 'object' || seen.has(v)) continue;
    seen.add(v);
    const proto = Object.getPrototypeOf(v);
    if (Array.isArray(v) ? proto !== Array.prototype : proto !== Object.prototype && proto !== null) return false;
    for (const k of Reflect.ownKeys(v)) {
      const d = Object.getOwnPropertyDescriptor(v, k);
      if (!('value' in d)) return false;
      stack.push(d.value);
    }
  }
  return true;
};
// blockOf for Replace All's matches in one model: the sections and each section's blocks are walked once, as far as a
// match needs, keeping the first of each id. blockOf per match walked the page again each time. It holds only while no
// id, section or block list changes between lookups: Replace writes words, labels, titles, quotes, links and alt text,
// never those, and on plain data no code of the page can run between them. A page that is not plain data, an id that is
// NaN (never equal to itself) and sections that are no list go to blockOf, so they read and throw as before.
const blockFinder = (model) => {
  if (!plainData(model)) return (h) => blockOf(model, h);
  const sections = new Map(), walks = new Map();
  const all = model?.sections;
  let i = 0;
  return (h) => {
    const sid = h.sid, bid = h.bid;
    if (!Array.isArray(all) || sid !== sid || bid !== bid) return blockOf(model, h);
    while (!sections.has(sid) && i < all.length) {
      const s = all[i++], id = s.id;
      if (!sections.has(id)) sections.set(id, s);
    }
    const sec = sections.get(sid);
    if (!sec) return null;
    let walk = walks.get(sec);
    if (!walk) walks.set(sec, walk = { ids: new Map(), blocks: (sec.blocks || [])[Symbol.iterator](), list: [], k: 0 });
    while (!walk.ids.has(bid)) {
      if (walk.k === walk.list.length) {
        const r = walk.blocks.next();
        if (r.done) break;
        walk.list = [r.value, ...(r.value.children || [])];
        walk.k = 0;
        continue;
      }
      const x = walk.list[walk.k++], id = x.id;
      if (!walk.ids.has(id)) walk.ids.set(id, x);
    }
    return walk.ids.has(bid) ? walk.ids.get(bid) : null;
  };
};

export const isFindKey = (e) => (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.code === 'KeyF';
const isNextKey = (e) => (e.metaKey || e.ctrlKey) && !e.altKey && e.code === 'KeyG';

// stage: the element the bar goes in; ed: { model(), words, shown(sid, b), select(sid, bid), reveal(sid), back(), change(fn),
// frame(), where(hit), site(bar, query, how) }, shown(sid, b) whether a match can be stepped to now (no b: the section alone),
// change running fn(model), which returns the step's name, as one undo step; frame() the canvas's box in the
// stage and its page's height, { left, top, width, height, page }; where(hit) the block's box in the canvas's view and its
// top on the page, { box, top }, or null for a block hidden in this view (find-marks.js draws them); site, optional, gives
// the All pages switch's list for a new bar (find-pages.js siteFind), how() the switches' { caseOn, wordOn }.
export function blockFind(stage, ed) {
  let bar = null, layer = null, hits = [], at = 0, site = null, how = { caseOn: false, wordOn: false, regexOn: false }, places = ['words'];
  let recentAt = -1, typed = '';
  const box = () => bar.querySelector('.find-blocks-q');
  const count = () => bar.querySelector('.find-blocks-count');
  const SKIP = 'Code, Markdown and Scrolling blocks are not replaced';
  function show(said = '') {
    if (!said && how.regexOn) said = patternProblem(box().value.trim());
    count().textContent = !box().value.trim() ? '' : hits.length ? `${at + 1} of ${hits.length}` : 'No results';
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
      const find = blockFinder(model);
      for (const h of list) {
        const b = find(h);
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
  // The box's words kept as the newest recent search (a blank box keeps nothing).
  function remember() { writeRecent(keepSearch(readRecent(), box().value)); recentAt = -1; }
  // ArrowUp (by 1) or ArrowDown (by -1) in the box: the older or newer kept search, found again; past the newest the typed words.
  function recall(by) {
    if (recentAt < 0) typed = box().value;
    const r = stepRecent(readRecent(), recentAt, by);
    recentAt = r.at;
    box().value = r.q ?? typed;
    search();
  }
  // The list of kept searches under the box, open or shut; open, its first row takes the focus when focus is asked.
  function showRecent(on, focus) {
    const rl = bar.querySelector('.find-recent-list');
    if (on) rl.innerHTML = recentListHtml(readRecent());
    rl.hidden = !on;
    bar.querySelector('.find-recent-btn').setAttribute('aria-expanded', String(on));
    if (on && focus) (rl.querySelector('[data-find-recent]') || box()).focus();
  }
  function pick(i) {
    const q = readRecent()[i];
    if (q == null) return;
    showRecent(false);
    box().value = q;
    search();
    remember();
    box().focus();
  }
  function forget(i) {
    const list = readRecent();
    list.splice(i, 1);
    writeRecent(list);
    showRecent(true);
    const rows = bar.querySelectorAll('[data-find-recent]');
    (rows[Math.min(i, rows.length - 1)] || box()).focus();
  }
  function close() {
    if (!bar) return;
    remember();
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
      bar.innerHTML = '<input type="text" class="find-blocks-q" aria-label="Find on page" placeholder="Find" spellcheck="false">' + recentHtml() + caseHtml(how) + lookInHtml(places) + '<span class="find-blocks-count" role="status" aria-live="polite"></span>'
        + '<button type="button" class="find-blocks-toggle" aria-expanded="false" aria-controls="find-blocks-with">Replace</button>'
        + '<div class="find-blocks-row" id="find-blocks-with" hidden><input type="text" class="find-blocks-with" aria-label="Replace with" placeholder="Replace" spellcheck="false">'
        + '<button type="button" data-find-replace="one">Replace</button><button type="button" data-find-replace="all">Replace All</button></div><span class="find-blocks-note" aria-live="polite"></span>'
        + (ed.site ? '<span class="find-blocks-scope" role="group" aria-label="Look through"><button type="button" data-find-scope="page" aria-pressed="true">This page</button><button type="button" data-find-scope="all" aria-pressed="false">All pages</button></span>' : '');
      box().addEventListener('input', () => { recentAt = -1; search(); });
      bar.addEventListener('click', (e) => {
        const t = e.target.closest('.find-blocks-toggle'), r = e.target.closest('[data-find-replace]'), c = e.target.closest('[data-find-case]');
        const lb = e.target.closest('.find-lookin-btn'), lk = e.target.closest('[data-find-look]'), menu = bar.querySelector('.find-lookin-menu');
        const rb = e.target.closest('.find-recent-btn'), rr = e.target.closest('[data-find-recent]');
        if (rr) pick(+rr.dataset.findRecent);
        else if (rb) showRecent(bar.querySelector('.find-recent-list').hidden, true);
        else showRecent(false);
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
        if (lookInKey(e, menu, bar.querySelector('.find-lookin-btn'))) return;
        const rl = bar.querySelector('.find-recent-list'), row = e.target.closest('[data-find-recent]');
        if (e.key === 'Escape' && !rl.hidden) { e.preventDefault(); showRecent(false); box().focus(); return; }
        if (row && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); forget(+row.dataset.findRecent); return; }
        if (row && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); (e.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling)?.focus(); return; }
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key === 'Enter' && e.target.matches('.find-blocks-with')) { e.preventDefault(); replace(e.metaKey || e.ctrlKey); return; }
        if (e.key === 'Enter' && e.target.matches('.find-blocks-q')) { e.preventDefault(); remember(); step(e.shiftKey ? -1 : 1); return; }
        if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && e.target.matches('.find-blocks-q') && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
          e.preventDefault();
          if (e.altKey) { if (e.key === 'ArrowDown') showRecent(rl.hidden, true); } else recall(e.key === 'ArrowUp' ? 1 : -1);
          return;
        }
        if (e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && (e.code === 'KeyC' || e.code === 'KeyW' || e.code === 'KeyR')) { e.preventDefault(); flip({ KeyC: 'caseOn', KeyW: 'wordOn', KeyR: 'regexOn' }[e.code]); return; }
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
