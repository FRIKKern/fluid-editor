// A video uploaded in the Block Editor is kept as a blob: address of the editor's tab (editor.js, setVideo): the browser's
// storage holds a few MB, so the clip itself is not saved. After a reload the address leads nowhere, and the block was a
// black box with no words (scout 7 slice 3; ours, not read on the oracle). Now the block and the Block Editor say so, in
// plain words, with Add a Video. Keeping the clips is a later step; this only says it.
// A clip counts as lost when its address is a blob: one this tab did not make: the tab's own uploads are listed here as
// they are made, so nothing has to load or fail first.
const made = new Set();
export const keepClip = (src) => { made.add(src); return src; };
export const clipLost = (src) => typeof src === 'string' && src.startsWith('blob:') && !made.has(src);
export const LOST_WORDS = 'This video was not kept after the page was reloaded. Add it again.';
export const lostWords = (n) => (n > 1 ? `${n} videos were not kept after the page was reloaded. Add them again.` : LOST_WORDS);

// The block on the canvas: the empty Video's grey (editor-frame.css) with the words on it, in place of the black player, as
// tall as the block's cells. el: the block's element in the canvas.
export function drawLostVideo(el) {
  const box = el?.querySelector('.sqs-block-video .sqs-block-content');
  if (!box || box.querySelector('.fe-video-lost')) return;
  const d = el.ownerDocument, wrap = d.createElement('div'), note = d.createElement('p');
  wrap.className = 'fe-video-lost-box';
  note.className = 'fe-video-lost';
  note.textContent = LOST_WORDS;
  wrap.append(note);
  box.replaceChildren(wrap);
}
