// Preview in the Markdown Code Editor view (ours, not read on the oracle): a switch in the view's head splits it, and the
// right half shows the Markdown as the page draws it, through the page's own reader, again on every edit. Off gives the
// one column back. The switch lives in the view only; the block never holds it.
import { markdownParts } from './markdown.js';
import { fullOf, realOf, lineOf } from './code-fold.js';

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
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('#code-modal .code-modal-preview a[href]');
    if (a && !WEB.test(a.getAttribute('href').trim())) e.preventDefault();
  });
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
