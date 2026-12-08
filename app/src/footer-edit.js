// The site footer on the canvas (ours; P7 read the footer's look, not editing it). The footer's sections (model.footer, one
// for the whole site) are drawn under the page's last section, as page.html draws them, behind a thin 'Site footer' rule with
// an Edit Footer button. While the page is edited the footer takes no press; Edit Footer turns that round: the footer's
// sections take hover, selection, drag, resize, the toolbar, Layers, Add Block and Edit Section, the page none, until
// Done Editing Footer. A footer section's chrome has no Duplicate, Save, Move, Remove, View Layouts nor Add Section: those act
// on the page's list of sections; the rule holds the footer's own (footer-sections.js). editor-frame.css holds the rule's look
// and which part takes presses.
import { footerBarHtml } from './footer-sections.js';
let on = false;
export const footerEditing = () => on;

// The section chrome's acts a footer section keeps; the others are not drawn for it and are refused if they come.
export const FOOTER_ACTS = new Set(['layers', 'add-block', 'edit']);
export const isFooterSection = (model, sid) => sid != null && Array.isArray(model?.footer) && model.footer.some((s) => s?.id === sid);
// A section the canvas edits now: the page's while the footer is not being edited, the footer's while it is.
export const sectionEditable = (model, sid) => isFooterSection(model, sid) === on;

const ruleHtml = (model) => `<div class="fe-footer-rule" data-footer-rule><span>Site footer</span>${footerBarHtml(model, on)}<button type="button" data-footer-edit aria-pressed="${on}">${on ? 'Done Editing Footer' : 'Edit Footer'}</button></div>`;

// Draws the rule and the footer after main#page, in place of the ones there. `html` is renderFooter's (render.js);
// a model without a footer draws neither and leaves the mode. A footer whose sections were all removed while it is edited
// keeps its rule until Done Editing Footer, so Add Section can give it one again.
export function drawFooter(doc, html, model) {
  const focused = doc.hasFocus() && doc.activeElement?.closest('[data-footer-rule] [data-footer-edit]');
  for (const el of doc.querySelectorAll('[data-footer-rule], #footer-sections')) el.remove();
  if (!html && !(on && Array.isArray(model?.footer))) on = false;
  else doc.getElementById('page').insertAdjacentHTML('afterend', ruleHtml(model) + (html || '<footer class="sections" id="footer-sections"></footer>'));
  doc.body.classList.toggle('fe-footer-on', on);
  if (focused) doc.querySelector('[data-footer-rule] [data-footer-edit]')?.focus({ preventScroll: true });
}

// Binds the Edit Footer button in the canvas: a press flips the mode and `changed` redraws the canvas.
export function bindFooterEdit(doc, changed) {
  doc.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-footer-edit]')) return;
    e.preventDefault();
    on = !on;
    changed(on);
  });
}
