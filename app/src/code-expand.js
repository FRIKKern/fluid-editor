// Expand on a code box that is not a block's (ours): Code Injection's boxes and Site Styles' Custom CSS. A press opens the
// box's text in the Code Editor view, with its line numbers, status line, Wrap, Go to line, folds and find; each change there
// is written into the box it came from with an input event, so the box's problems, its undo step and Save go on as typed there.
import { lookBox } from './code-look.js';
import { codeStatusHtml } from './code-goto.js';
import { fullOf, dropFolds } from './code-fold.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const MODES = { css: 'CSS', html: 'HTML', javascript: 'JavaScript', markdown: 'Markdown', plain: 'Plain Text' };
const ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';

export const expandButtonHtml = (label) => `<button type="button" class="bp-code-expand is-top" data-code-expand-box aria-label="Open ${esc(label)} in the Code Editor" title="Expand">${ICON}</button>`;
// The view's markup, as a block's Code Editor view draws it, less its Mode row and file buttons (the box keeps its language).
export const modalFor = (lang, text, label = 'Code') => `<div id="code-modal" data-lang="${esc(lang)}"><div class="code-modal-scrim" data-code-modal="close"></div><div class="code-modal-box" role="dialog" aria-modal="true" aria-label="Code Editor"><div class="code-modal-head"><button type="button" class="code-modal-close" data-code-modal="close">Close</button><span>${esc(label)}</span></div>${lookBox('data-content="code"', text, lang, { label })}${codeStatusHtml(MODES[lang] ?? 'HTML')}</div></div>`;

// The view's holder, made on first use (the published page reads these modules too). First in the body, so the status line's
// lookup by id finds this view while it is open; empty otherwise, so the block's own view is found then. editor.js gives it
// the folds and scroll its own view has.
let root = null, open = null; // open: { src, paint }
function close() {
  if (!open) return;
  const { src, paint } = open;
  open = null;
  root.textContent = '';
  if (src.isConnected) { paint?.(src); src.focus(); } // back where it was; leaving the box ends its undo step, as typing there does
}
export function expandRoot() {
  if (root) return root;
  root = document.createElement('div');
  root.style.display = 'contents';
  document.body.prepend(root);
  for (const t of ['pointerdown', 'mousedown']) root.addEventListener(t, (e) => e.stopPropagation());
  root.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('[data-code-modal="close"]')) close(); });
  root.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the view's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab' || e.metaKey || e.ctrlKey || e.altKey) return;
    const all = [...root.querySelectorAll('.code-modal-box :is(button, input, textarea)')].filter((x) => !x.disabled && !x.closest('[hidden]')), at = all.indexOf(document.activeElement);
    if (all.length && (at < 0 || (e.shiftKey ? at === 0 : at === all.length - 1))) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
  });
  root.addEventListener('input', (e) => {
    const f = e.target.closest?.('.bp-code textarea');
    if (!open || !f) return;
    open.paint?.(f);
    const { src } = open, text = fullOf(f);
    if (!src.isConnected || fullOf(src) === text) return;
    dropFolds(src);
    src.value = text;
    src.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return root;
}

// host: the element holding the box; its Expand ([data-code-expand-box]) opens the view on that box's text. paint(field):
// the editor's code painter.
export function bindCodeExpand(host, { lang, paint } = {}) {
  host.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-code-expand-box]'), src = btn?.closest('.bp-code')?.querySelector('textarea');
    if (!src) return;
    close();
    open = { src, paint };
    expandRoot().innerHTML = modalFor(lang || src.closest('.bp-code').dataset.lang || 'html', fullOf(src), src.getAttribute('aria-label') || 'Code');
    const f = root.querySelector('.bp-code textarea');
    f.focus();
    paint?.(f);
  });
}
