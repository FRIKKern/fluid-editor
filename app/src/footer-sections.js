// The footer's own sections, while Edit Footer is on (footer-edit.js; ours, not read on the oracle). The 'Site footer'
// rule gets Add Section (a blank one at the footer's end) and Add from List (Add a Section's panel, its pick at the
// footer's end), and for the footer section last hovered or focused, 'Footer section 2 of 3' with Duplicate, Move Up,
// Move Down and Remove. Each act is one undo step; Save keeps the changed footer for every page (site-footer.js).
import { escapeHtml } from './render.js';

let marked = null; // the footer section the bar acts on
const sectionsOf = (model) => Array.isArray(model.footer) ? model.footer : [];
const markedIndex = (list) => marked === null ? -1 : list.findIndex((s) => s?.id === marked);

// The list with its item k moved to place `to` (held inside the list); the same list when nothing moves.
export function footerMove(list, k, to) {
  const t = Math.max(0, Math.min(list.length - 1, to));
  if (k < 0 || k >= list.length || t === k) return list;
  const out = list.slice();
  out.splice(t, 0, ...out.splice(k, 1));
  return out;
}

const btn = (act, words, off = false) => `<button type="button" data-footer-sec="${act}"${off ? ' disabled' : ''}>${words}</button>`;

// The rule's buttons for the footer sections; none while the footer is not being edited.
export function footerBarHtml(model, on) {
  if (!on) return '';
  const list = sectionsOf(model), k = markedIndex(list);
  if (k < 0) marked = null;
  const sec = k < 0 ? '' : `<span class="fe-footer-sec" data-footer-sec-of="${escapeHtml(marked)}"><span>Footer section ${k + 1} of ${list.length}</span>${btn('duplicate', 'Duplicate')}${btn('up', 'Move Up', k === 0)}${btn('down', 'Move Down', k === list.length - 1)}${btn('remove', 'Remove')}</span>`;
  const links = `<button type="button" role="switch" aria-checked="${!!model.pageLinks}" data-footer-sec="page-links" title="Previous and Next page links above the footer, in the header's order">Page Links</button>`; // page-pager.js
  return `<span class="fe-footer-acts">${sec}${btn('add', 'Add Section')}${btn('add-list', 'Add from List')}${links}</span>`;
}

// Does one act on model.footer; gives the undo step's words, or null when nothing changed. `ask(words)` confirms
// removing the footer's last section while it has blocks.
export function footerSectionAct(model, act, { newId, blank, copy, ask }) {
  if (act === 'page-links') { model.pageLinks = !model.pageLinks; return model.pageLinks ? 'Turned Page Links on' : 'Turned Page Links off'; }
  const list = sectionsOf(model);
  if (act === 'add') { list.push(blank(newId())); model.footer = list; return 'Added a footer section'; }
  const k = markedIndex(list);
  if (k < 0) return null;
  if (act === 'duplicate') { list.splice(k + 1, 0, copy(JSON.parse(JSON.stringify(list[k])), list, newId)); return 'Duplicated a footer section'; }
  if (act === 'up' || act === 'down') {
    const to = footerMove(list, k, act === 'up' ? k - 1 : k + 1);
    if (to === list) return null;
    model.footer = to;
    return act === 'up' ? 'Moved a footer section up' : 'Moved a footer section down';
  }
  if (act === 'remove') {
    if (list.length === 1 && list[0].blocks?.length && !ask('Remove the footer\'s last section and its blocks? Every page shows no footer after the next Save.')) return null;
    list.splice(k, 1);
    marked = null;
    return 'Removed a footer section';
  }
  return null;
}

// A hover or focus on a footer section marks it for the rule's buttons; a press on one calls `act(name, sid, button)`.
export function bindFooterSections(doc, { on, model, act }) {
  const mark = (e) => {
    const s = on() && e.target.closest?.('#footer-sections section[data-section-id]');
    if (!s || s.dataset.sectionId === marked) return;
    marked = s.dataset.sectionId;
    const bar = doc.querySelector('[data-footer-rule] .fe-footer-acts');
    if (bar) bar.outerHTML = footerBarHtml(model(), true);
  };
  doc.addEventListener('mouseover', mark);
  doc.addEventListener('focusin', mark);
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-footer-sec]');
    if (!b || b.disabled || !on()) return;
    e.preventDefault();
    act(b.dataset.footerSec, marked, b);
  });
}
