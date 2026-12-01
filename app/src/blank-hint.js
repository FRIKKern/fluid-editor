// A section with no blocks on the desktop canvas (ours, not read on the oracle): a light panel in its middle reads
// 'This section is empty' with three buttons, drawn after the Mobile view's note (phone-empty.js):
//   Add Block      that section's Add Block, the focus in its Search
//   Add an Image   the file picker; the picture lands as a dropped one does (picture-drop.js)
//   Pick a Layout  Add a Section for the section's place, its pick replacing the section
// The panel goes once the section has a block. Preview hides it (editor-frame.css); the model never holds it, so a
// published page or an export never has it. A drag over it lights the section's whole grid.

import { pastePicture } from './picture-drop.js';

const ACTS = [['add-block', 'Add Block'], ['add-image', 'Add an Image'], ['layout', 'Pick a Layout']];

export const blankHintHtml = () => `<div class="blank-hint" role="group" aria-label="This section is empty"><p class="blank-hint-text">This section is empty</p><div class="blank-hint-acts">${ACTS.map(([act, label]) => `<button type="button" class="blank-hint-btn" data-blank-hint="${act}">${label}</button>`).join('')}</div></div>`;

// Draws or takes away the panel of one section. el is the section's element in the canvas; on: the desktop canvas, the
// section editable.
export function drawBlankHint(el, s, on) {
  if (!el) return;
  el.querySelector(':scope > .blank-hint')?.remove();
  el.classList.remove('is-blank-drop');
  if (!on || !s || s.blocks.length) return;
  el.insertAdjacentHTML('beforeend', blankHintHtml());
  const hint = el.lastElementChild;
  // A press on the panel is not a press on the section's grid: no box select, no double-click Add Block.
  for (const type of ['pointerdown', 'mousedown', 'dblclick']) hint.addEventListener(type, (e) => e.stopPropagation());
  // Enter and Space press the focused button, not the editor's keys.
  hint.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
  // A picture or a block dragged over the section lights its whole grid; the drop itself is picture-drop.js's.
  el.addEventListener('dragenter', () => { if (el.querySelector(':scope > .blank-hint')) el.classList.add('is-blank-drop'); });
  el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget)) el.classList.remove('is-blank-drop'); });
  el.addEventListener('drop', () => el.classList.remove('is-blank-drop'));
}

// One listener on the canvas for the three buttons: act(sid, 'add-block' | 'add-image' | 'layout', button).
export function bindBlankHint(doc, act) {
  doc.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-blank-hint]');
    if (!btn) return;
    const sid = btn.closest('section[data-section-id]')?.dataset.sectionId;
    if (!sid) return;
    e.preventDefault();
    e.stopPropagation();
    act(sid, btn.dataset.blankHint, btn);
  });
}

// The file picker for Add an Image: one picture, refused or added as a dropped one is, at the Image's own place.
// ed: picture-drop.js's.
export function pickPicture(doc, ed, sid) {
  const input = doc.createElement('input');
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/gif,image/webp';
  input.addEventListener('change', () => { const f = input.files?.[0]; if (f) pastePicture(ed, sid, f, () => {}); }, { once: true });
  input.click();
}
