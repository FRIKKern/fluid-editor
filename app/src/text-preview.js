// Text Style and Text Color preview while writing (ours; not read on the oracle), as the pack preview in Site Styles
// (pack-preview.js): pointing at a style of the Text Style menu, or focusing it, shows the selected lines in that style
// after a short pause; a swatch of the Text Color palette shows the selected words in its colour. The text's own HTML and
// selection are kept and put back on leave, a key, a close or a pick: nothing is written, the model and the undo stack
// stay as they are. One preview stands at a time.
import { PREVIEW_DELAY } from './pack-preview.js';
import { setRawHtml } from './raw-held.js';

const ROW = 'button[data-fmt="style"], input[data-fmt="color"]';
const rowOf = (t) => t?.closest?.('.tx-swatch')?.querySelector('input[data-fmt="color"]') || t?.closest?.(ROW) || null;

// bar: the text bar. getRoot: the text being written, or null. offsets/select: the selection as text offsets and back.
// apply(kind, v): writes the style ('style') or the colour ('color') on the root's selection.
export function textPreview({ bar, getRoot, offsets, select, apply }) {
  let timer = 0, key = null, shown = null; // shown: { root, html, offs }
  function draw(kind, v) {
    const root = getRoot();
    if (!root) return;
    clear();
    const offs = offsets(root);
    if (!offs) return;
    shown = { root, html: root.innerHTML, offs };
    root.addEventListener('keydown', end, true);
    apply(kind, v);
  }
  function clear() {
    if (!shown) return;
    const { root, html, offs } = shown;
    shown = null;
    root.removeEventListener('keydown', end, true);
    if (root.innerHTML !== html) setRawHtml(root, html); // nodes cleaned as the canvas draws them (raw-held.js)
    select(root, offs);
  }
  function hover(row) {
    const k = `${row.dataset.fmt}|${row.dataset.v}`;
    if (k === key) return;
    clearTimeout(timer);
    key = k;
    timer = setTimeout(() => draw(row.dataset.fmt, row.dataset.v), PREVIEW_DELAY);
  }
  // The pointer or the focus left the rows, a key, a pick, a close or the edit's end: the words as they were.
  function end() {
    clearTimeout(timer);
    key = null;
    clear();
  }
  const enter = (e) => { const row = rowOf(e.target); if (row) hover(row); };
  const leave = (e) => { if (rowOf(e.target) && !rowOf(e.relatedTarget)) end(); };
  bar.addEventListener('pointerover', enter);
  bar.addEventListener('focusin', enter);
  bar.addEventListener('pointerout', leave);
  bar.addEventListener('focusout', leave);
  document.addEventListener('keydown', end, true);
  // busy: a preview shown, or waiting out its pause.
  return { end, get active() { return !!shown; }, get busy() { return !!shown || key !== null; } };
}
