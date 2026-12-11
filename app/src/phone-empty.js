// A section with nothing to show on a phone (ours, not read on the oracle): the Mobile view has no Add Block, and a block
// hidden on mobile leaves no trace, so such a section would be a blank band. In the Mobile view it gets a small note in its
// middle, drawn after EMPTY_PAGE_HTML's look (editor-frame.css):
//   no blocks                     'Blocks are added in Desktop view' and Switch to Desktop, which changes the view and
//                                 opens that section's Add Block
//   no blocks, Desktop View shut  the window is too narrow for Desktop View (view-fit.js), so no Switch to Desktop: 'Blocks
//                                 are added in Desktop view, which needs a wider window' and Pick a Layout, which works here
//                                 (Add a Section for the section's place, as blank-hint.js's); a section that cannot be
//                                 edited gets the words alone
//   every block hidden on mobile  'Every block here is hidden on mobile' and Show all, which shows them again on mobile as
//                                 one undo step
// The note lives in the editor's canvas only: the model never holds it, so a published page or an export never has it.

// What a section has to say on a phone, or null.
export function phoneEmptyKind(s) {
  if (!s) return null;
  if (!s.blocks.length) return 'add';
  return s.blocks.every((b) => b.layout?.mobile?.hidden) ? 'hidden' : null;
}

// desk: Desktop View can be shown now; editable: the section can take a layout in its place.
export function phoneEmptyHtml(kind, { desk = true, editable = true } = {}) {
  const [text, act, label] = kind === 'hidden' ? ['Every block here is hidden on mobile', 'show-all', 'Show all']
    : desk ? ['Blocks are added in Desktop view', 'desktop', 'Switch to Desktop']
    : ['Blocks are added in Desktop view, which needs a wider window', editable ? 'layout' : null, 'Pick a Layout'];
  const btn = act ? `<button type="button" class="fe-phone-empty-btn" data-phone-empty-act="${act}">${label}</button>` : '';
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

// One listener on the canvas for the buttons: act(sid, 'desktop' | 'layout' | 'show-all', button).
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
