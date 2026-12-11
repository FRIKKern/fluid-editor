// The + on a new Image (render.js, MEDIAEMPTY.json) opens the file picker the Image panel's Add an Image opens: a press on it,
// or Enter or Space once Tab has reached it. The picker is the empty state's own input, as the panel's is an
// <input type="file" accept="image/*">; a picture taken there lands as the panel's does (editor.js's Add an Image change):
// over 20 MB or not readable as a picture, the same note and nothing changed; else the block's picture, its file name and
// main colour, one undo step "Image replaced", the block selected. The picker closed with nothing (Escape) gives the
// focus back to the +; a picture taken gives it to the block, as the + goes with the empty state.
// On the oracle a press on this + opens its image picker; that is an oracle note, not read into parity/findings.
// A press that became a drag moves the block and opens nothing (the press's click lands on the canvas, not the +).
// ed: picture-drop.js's { off(), read(file), refuse(text), replace(sid, bid, fill) }.
import { MAX_PICTURE } from './picture-drop.js';
import { keepTint } from './image-tint.js';

export const EMPTY_ADD = '.fluid-image-add[role="button"]';

export function bindEmptyImageAdd(doc, ed) {
  let pending = null; // the open picker's AbortController, one at a time
  const open = (plus) => {
    const block = plus.closest('.fe-block[data-block-id]'), sid = plus.closest('section[data-section-id]')?.dataset.sectionId;
    const input = plus.parentElement?.querySelector('input.fluid-image-input');
    if (!block || !sid || !input) return;
    const bid = block.dataset.blockId;
    pending?.abort();
    const done = pending = new AbortController();
    const back = () => { done.abort(); if (pending === done) pending = null; };
    // The + is drawn again with the block, so the focus goes to the one there now.
    const refocus = () => doc.querySelector(`.fe-block[data-block-id="${CSS.escape(bid)}"] ${EMPTY_ADD}`)?.focus({ preventScroll: true });
    input.addEventListener('cancel', () => { back(); refocus(); }, { signal: done.signal });
    input.addEventListener('change', async () => {
      back();
      const file = input.files?.[0];
      input.value = '';
      if (!file) { refocus(); return; }
      if (file.size > MAX_PICTURE) { ed.refuse('That picture is over 20 MB'); refocus(); return; }
      const pic = await ed.read(file);
      if (!pic) { ed.refuse('That file is not a picture'); refocus(); return; }
      ed.replace(sid, bid, (b) => { b.src = pic.src; b.aspect = pic.aspect; b.filename = file.name; keepTint(b, 'tint', pic.tint); delete b.empty; });
      doc.querySelector(`.fe-block[data-block-id="${CSS.escape(bid)}"]`)?.focus({ preventScroll: true });
    }, { signal: done.signal });
    input.value = '';
    input.click();
  };
  doc.addEventListener('click', (e) => {
    const plus = e.target.closest?.(EMPTY_ADD);
    if (!plus || ed.off()) return;
    e.preventDefault();
    open(plus);
  });
  // Enter and Space on the + are its press, before the canvas's keys take them (capture).
  doc.addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const plus = e.target.closest?.(EMPTY_ADD);
    if (!plus || ed.off()) return;
    e.preventDefault();
    e.stopPropagation();
    open(plus);
  }, true);
}
