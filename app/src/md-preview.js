// Preview in the Markdown Code Editor view (ours, not read on the oracle): a switch in the view's head splits it, and the
// right half shows the Markdown as the page draws it, through the page's own reader, again on every edit. Off gives the
// one column back. The switch lives in the view only; the block never holds it.
import { markdownParts } from './markdown.js';
import { fullOf, realOf, lineOf, showRange } from './code-fold.js';
import { offsetOf } from './code-goto.js';
import { mdTaskToggle } from './markdown-edit.js';
import { write } from './code-keys.js';
import { markAnchors } from './md-anchor-check.js';
import './md-emoji.js'; // :name in the field offers emoji (md-emoji.js)

const SWITCH = 'input[data-md-preview]';
export const mdPreviewSwitchHtml = () => '<label class="code-modal-preview-switch"><span>Preview</span><span class="sp-switch"><input type="checkbox" aria-label="Preview" data-md-preview><span aria-hidden="true"></span></span></label>';

// A full web address in the Preview opens in a new tab; any other link (#section, site page) goes nowhere, so a press
// never takes the editor off its page.
const WEB = /^https?:\/\//i;
// The reader keeps ids from raw HTML; here they would share the editor's own page, so they go.
function paint(box) {
  const pane = box.querySelector('.code-modal-preview'), f = box.querySelector('.bp-code textarea[data-content="markdown"]');
  if (!pane || !f) return;
  // The page's own drawing, with a mark before each top-level block so a source line can find its block.
  pane.innerHTML = markdownParts(fullOf(f)).map((p, i) => `<!--${i}-->${p.replace(/\n$/, '')}`).join('');
  for (const e of pane.querySelectorAll('[id]')) e.removeAttribute('id');
  for (const a of pane.querySelectorAll('a[href]')) {
    if (WEB.test(a.getAttribute('href').trim())) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    else a.removeAttribute('target');
  }
  // The reader draws each task item's box disabled, as the page shows it; here, in the Preview only, a box can be pressed.
  for (const b of pane.querySelectorAll(TASK_BOX)) { b.disabled = false; b.dataset.mdTask = ''; }
  markAnchors(box, fullOf(f)); // a #link to no heading or section goes red, and the head counts them
}
// A task item's box: the reader puts it first in its item, or first in the item's paragraph.
const TASK_BOX = 'li > input[type="checkbox"]:first-child, li > p:first-child > input[type="checkbox"]:first-child';
// A press on box k writes [x] or [ ] into the k-th task line of the source, as one edit of the field, so one undo takes
// it back; the caret stays where it was, and the field's input event draws the Preview again.
function tick(box, input) {
  const pane = box.querySelector('.code-modal-preview'), f = box.querySelector('.bp-code textarea[data-content="markdown"]');
  if (!pane || !f) return;
  const k = [...pane.querySelectorAll('input[data-md-task]')].indexOf(input), full = fullOf(f), value = mdTaskToggle(full, k);
  if (k < 0 || value === full) return;
  const start = realOf(f, f.selectionStart), end = realOf(f, f.selectionEnd), dir = f.selectionDirection;
  f.focus({ preventScroll: true });
  write(f, { value, start, end }, dir);
}
// The block a source line belongs to: the last one the reader makes of the text up to and with that line.
function blockOf(full, line) {
  const lines = full.replace(/\r\n?/g, '\n').split('\n');
  return Math.max(0, markdownParts(lines.slice(0, line + 1).join('\n')).length - 1);
}
// The topmost source line in sight: the drawn rows know how tall each wrapped line is; folds are counted back in.
function topLine(f) {
  const rows = f.closest('.bp-code')?.querySelectorAll('.bp-code-hl > .bp-code-l') ?? [], pad = parseFloat(getComputedStyle(f).paddingTop) || 0;
  let n = 0;
  while (n < rows.length - 1 && rows[n].offsetTop + rows[n].offsetHeight <= f.scrollTop + pad) n++;
  if (!rows.length) n = Math.floor(f.scrollTop / (parseFloat(getComputedStyle(f).lineHeight) || 22));
  const vis = f.value.split('\n'), at = vis.slice(0, Math.min(n, vis.length - 1)).reduce((a, l) => a + l.length + 1, 0);
  return lineOf(fullOf(f), realOf(f, at));
}
// The pane's top, in its own content, of block i: the first thing drawn after its mark.
function topOf(pane, i) {
  const walk = document.createTreeWalker(pane, NodeFilter.SHOW_COMMENT);
  let mark = walk.nextNode();
  while (mark && mark.data !== String(i)) mark = walk.nextNode();
  if (!mark) return null;
  let n = mark.nextSibling;
  while (n && !(n.nodeType === 1 || (n.nodeType === 3 && n.data.trim()))) n = n.nextSibling;
  if (!n) return null;
  const r = n.nodeType === 1 ? n.getBoundingClientRect() : (() => { const q = document.createRange(); q.selectNodeContents(n); return q.getBoundingClientRect(); })();
  return r.top - pane.getBoundingClientRect().top - pane.clientTop + pane.scrollTop - (parseFloat(getComputedStyle(pane).paddingTop) || 0);
}
// The source leads: the block of its topmost line goes to the Preview's top. The Preview's own scroll moves nothing.
function follow(box, line) {
  const pane = box.querySelector('.code-modal-preview'), f = box.querySelector('.bp-code textarea[data-content="markdown"]');
  if (!pane || !f) return;
  const y = topOf(pane, blockOf(fullOf(f), line ?? topLine(f)));
  if (y != null) pane.scrollTop = y;
}
// After an edit the Preview stays on the source's top, unless that leaves the caret's block out of sight.
function followEdit(box) {
  const pane = box.querySelector('.code-modal-preview'), f = box.querySelector('.bp-code textarea[data-content="markdown"]');
  if (!pane || !f) return;
  follow(box);
  const full = fullOf(f), y = topOf(pane, blockOf(full, lineOf(full, realOf(f, f.selectionEnd))));
  if (y != null && (y < pane.scrollTop || y > pane.scrollTop + pane.clientHeight - 24)) pane.scrollTop = y;
}
// The first source line of block i: the first line whose text up to and with it makes i + 1 blocks.
function startOf(full, i) {
  const lines = full.replace(/\r\n?/g, '\n').split('\n');
  let lo = 0, hi = lines.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (markdownParts(lines.slice(0, mid + 1).join('\n')).length > i) hi = mid; else lo = mid + 1; }
  return lo;
}
// The source line a press in the Preview came from: the drawn block's first line, or a list item's own line.
function lineFrom(pane, el, full) {
  let top = el;
  while (top && top.parentNode !== pane) top = top.parentNode;
  if (!top) return null;
  let mark = top;
  while (mark && mark.nodeType !== 8) mark = mark.previousSibling;
  if (!mark || !/^\d+$/.test(mark.data)) return null;
  const first = startOf(full, Number(mark.data)), li = el.closest('li');
  if (!li || !top.contains(li)) return first;
  // Items in the drawing's order are the item marks in the source's order, from the block's first line on.
  const k = [...top.querySelectorAll('li')].indexOf(li), lines = full.replace(/\r\n?/g, '\n').split('\n');
  let seen = -1;
  for (let n = first; n < lines.length; n++) if (/^(?:\s*>)*\s*(?:[-*+]|\d+[.)])(?:\s|$)/.test(lines[n]) && ++seen === k) return n;
  return first;
}
// The caret at the start of that line, a fold over the line opened, the line in sight and the focus on the source; its
// band flashes once.
export function goTo(box, line) {
  const f = box.querySelector('.bp-code textarea'), full = fullOf(f), at = offsetOf(full, line + 1);
  f.focus();
  showRange(f, at, full.indexOf('\n', at) < 0 ? full.length : full.indexOf('\n', at));
  showRange(f, at, at);
  f.dispatchEvent(new Event('input', { bubbles: true }));
  document.dispatchEvent(new Event('selectionchange')); // editor.js paints the band on the caret's line now
  const band = f.closest('.bp-code').querySelector('.bp-code-band');
  if (!band || band.hidden) return;
  const top = parseFloat(band.style.top), h = parseFloat(band.style.height) || 22;
  if (top < f.scrollTop || top + h > f.scrollTop + f.clientHeight) f.scrollTop = Math.max(0, top - f.clientHeight / 3);
  band.classList.remove('is-flash');
  void band.offsetWidth;
  band.classList.add('is-flash');
  band.addEventListener('animationend', () => band.classList.remove('is-flash'), { once: true });
}
const waiting = new WeakSet();
function toggle(box, on) {
  box.classList.toggle('is-preview', on);
  box.querySelector('.code-modal-preview')?.remove();
  if (on) {
    const pane = document.createElement('div');
    pane.className = 'code-modal-preview sqs-html-content';
    pane.setAttribute('aria-label', 'Preview');
    pane.setAttribute('role', 'region');
    box.append(pane);
    paint(box);
    follow(box);
  }
  // The field is narrower or wider now: its own input event has the view draw its lines again.
  box.querySelector('.bp-code textarea')?.dispatchEvent(new Event('input', { bubbles: true }));
}

if (typeof document !== 'undefined') {
  document.addEventListener('change', (e) => {
    if (!e.target.matches?.(`#code-modal ${SWITCH}`)) return;
    toggle(e.target.closest('.code-modal-box'), e.target.checked);
  });
  // On the way down: the code modal stops its clicks on the way up (editor.js), and a site link let through would leave the page.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('#code-modal .code-modal-preview a[href]');
    if (a && !WEB.test(a.getAttribute('href').trim())) e.preventDefault();
  }, true);
  // A press on a drawn block puts the source's caret on its line; a link keeps its own press, a task box ticks its line,
  // and a selection made to copy words moves nothing.
  document.addEventListener('click', (e) => {
    const pane = e.target.closest?.('#code-modal .code-modal-box.is-preview .code-modal-preview');
    if (!pane || e.target.closest('a[href]') || e.button) return;
    // A task box flips its own line and leaves the caret alone.
    if (e.target.matches('input[data-md-task]')) { e.preventDefault(); tick(pane.closest('.code-modal-box'), e.target); return; }
    const sel = getSelection();
    if (sel && !sel.isCollapsed && pane.contains(sel.anchorNode)) return;
    const box = pane.closest('.code-modal-box'), f = box.querySelector('.bp-code textarea[data-content="markdown"]');
    const line = f && lineFrom(pane, e.target, fullOf(f));
    if (line != null) goTo(box, line);
  }, true);
  // Typing, toolbar presses and folds all reach the field as input events.
  document.addEventListener('input', (e) => {
    const box = e.target.closest?.('#code-modal .code-modal-box.is-preview');
    if (box && e.target.matches('textarea')) { paint(box); followEdit(box); }
  });
  // A field's scroll does not bubble: caught on the way down, and drawn once a frame.
  document.addEventListener('scroll', (e) => {
    if (!e.target.matches?.('#code-modal .code-modal-box.is-preview .bp-code textarea[data-content="markdown"]')) return;
    const box = e.target.closest('.code-modal-box');
    if (waiting.has(box)) return;
    waiting.add(box);
    requestAnimationFrame(() => { waiting.delete(box); follow(box); });
  }, true);
}
