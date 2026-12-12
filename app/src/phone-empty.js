// A section with nothing to show on a phone (ours, not read on the oracle): the Mobile view has no Add Block (the oracle's
// phone view has none, CAP-T14PLACE.json), and a block hidden on mobile leaves no trace, so such a section would be a blank
// band. In the Mobile view it gets a small note in its middle, drawn after EMPTY_PAGE_HTML's look (editor-frame.css):
//   no blocks                     'Blocks are added in Desktop view' and Switch to Desktop View to add blocks, which changes
//                                 the view and opens that section's Add Block
//   no blocks, Desktop View shut  the window is too narrow for Desktop View (view-fit.js; a 1440 window at 200 % zoom is 720
//                                 wide): the words say how to get it, and the same button, pressed, keeps the view and says
//                                 it again in the note strip, so a blank page is never a dead end (scout 11, slice 9)
//   every block hidden on mobile  'Every block here is hidden on mobile' and Show all, which shows them again on mobile as
//                                 one undo step
// The note lives in the editor's canvas only: the model never holds it, so a published page or an export never has it.
export const DESK_LABEL = 'Switch to Desktop View to add blocks';
// How to get Desktop View when the window is too narrow for it; need: the window width it needs, in px (view-fit.js).
export const deskHow = (need) => `To add blocks, zoom out or widen the window to at least ${need} px.`;

// What a section has to say on a phone, or null.
export function phoneEmptyKind(s) {
  if (!s) return null;
  if (!s.blocks.length) return 'add';
  return s.blocks.every((b) => b.layout?.mobile?.hidden) ? 'hidden' : null;
}

// desk: Desktop View can be shown now; need: the window width it needs, for the words when it can't; editable: the section
// can take blocks now (footer-edit.js: not a page section while the footer is edited), else the words come alone.
export function phoneEmptyHtml(kind, { desk = true, need = 768, editable = true } = {}) {
  const [text, act, label] = kind === 'hidden' ? ['Every block here is hidden on mobile', 'show-all', 'Show all']
    : desk ? ['Blocks are added in Desktop view', 'desktop', DESK_LABEL]
    : [`Blocks are added in Desktop view. ${deskHow(need)}`, 'desktop', DESK_LABEL];
  const btn = kind === 'hidden' || editable ? `<button type="button" class="fe-phone-empty-btn" data-phone-empty-act="${act}">${label}</button>` : '';
  return `<div class="fe-phone-empty" data-phone-empty="${kind}" role="note"><p class="fe-phone-empty-text">${text}</p>${btn}</div>`;
}

// Draws or takes away the note of one section. el is the section's element in the canvas; opts: phoneEmptyHtml's.
export function drawPhoneEmpty(el, s, mobile, opts) {
  if (!el) return;
  el.querySelector(':scope > .fe-phone-empty')?.remove();
  const kind = mobile ? phoneEmptyKind(s) : null;
  if (!kind) return;
  el.insertAdjacentHTML('beforeend', phoneEmptyHtml(kind, opts));
  const note = el.lastElementChild;
  // A press on the note is not a press on the section's grid: no box select, no double-click Add Block.
  for (const type of ['pointerdown', 'mousedown', 'dblclick']) note.addEventListener(type, (e) => e.stopPropagation());
  // Enter and Space press the focused button, not the editor's keys.
  note.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
}

// Show all: every block of the section, and every child, visible on mobile again. Returns whether anything changed.
export function showAllOnMobile(s) {
  let changed = false;
  for (const b of s.blocks.flatMap((o) => [o, ...(o.children || [])])) {
    if (b.layout?.mobile?.hidden) { b.layout.mobile.hidden = false; changed = true; }
  }
  return changed;
}

// One listener on the canvas for the buttons: act(sid, 'desktop' | 'show-all', button).
export function bindPhoneEmpty(doc, act) {
  doc.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-phone-empty-act]');
    if (!btn) return;
    const sid = btn.closest('section[data-section-id]')?.dataset.sectionId;
    if (!sid) return;
    e.preventDefault();
    e.stopPropagation();
    act(sid, btn.dataset.phoneEmptyAct, btn);
  });
}
