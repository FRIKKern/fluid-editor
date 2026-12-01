// Preview in the Markdown Code Editor view (ours, not read on the oracle): a switch in the view's head splits it, and the
// right half shows the Markdown as the page draws it, through the page's own reader, again on every edit. Off gives the
// one column back. The switch lives in the view only; the block never holds it.
import { markdownHtml } from './markdown.js';
import { fullOf } from './code-fold.js';

const SWITCH = 'input[data-md-preview]';
export const mdPreviewSwitchHtml = () => '<label class="code-modal-preview-switch"><span>Preview</span><span class="sp-switch"><input type="checkbox" aria-label="Preview" data-md-preview><span aria-hidden="true"></span></span></label>';

// A full web address in the Preview opens in a new tab; any other link (#section, site page) goes nowhere, so a press
// never takes the editor off its page.
const WEB = /^https?:\/\//i;
// The reader keeps ids from raw HTML; here they would share the editor's own page, so they go.
function paint(box) {
  const pane = box.querySelector('.code-modal-preview'), f = box.querySelector('.bp-code textarea[data-content="markdown"]');
  if (!pane || !f) return;
  pane.innerHTML = markdownHtml(fullOf(f));
  for (const e of pane.querySelectorAll('[id]')) e.removeAttribute('id');
  for (const a of pane.querySelectorAll('a[href]')) {
    if (WEB.test(a.getAttribute('href').trim())) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    else a.removeAttribute('target');
  }
}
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
    if (box && e.target.matches('textarea')) paint(box);
  });
}
