// Ours, not read on the oracle: Alt+Enter while writing splits a Text at the caret, and Alt+J joins the selected Texts.
// splitHtml(html, at): at is the count of letters before the caret, as a Range from the text's start reads it. Returns
// [head, tail], each with its paragraphs' styles and marks; a side with no words is ''. A paragraph cut in two keeps its
// tag and marks on both sides; one the caret starts goes whole to the tail, with no empty copy left behind.
// joinHtml(list): the texts one after another, empty ones left out.
import { rawFragment } from './raw-held.js';

// The text node and offset at letter at: a caret at a node's end is taken as the next node's start.
function pointAt(root, at, d) {
  const walk = d.createTreeWalker(root, 4);
  let left = at;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (left < n.length) return [n, left];
    left -= n.length;
  }
  return null;
}

const blank = (n) => (n.nodeType === 3 ? !n.data.trim() : n.nodeType !== 1 || (!n.textContent.trim() && !n.querySelector('img, iframe, video, hr')));
// Takes the empty nodes off one edge, all the way down: an emptied paragraph, the list item it was in.
function trim(node, end) {
  for (;;) {
    const c = end ? node.lastChild : node.firstChild;
    if (!c) return;
    if (blank(c)) { c.remove(); continue; }
    if (c.nodeType === 1) trim(c, end);
    return;
  }
}
const htmlOf = (root) => (blank(root) ? '' : root.innerHTML);

export function splitHtml(html, at, d = globalThis.document) {
  const head = d.createElement('div');
  head.append(rawFragment(d, html)); // parsed inert and cleaned: d is the canvas, where a loose img would load (raw-held.js)
  const point = pointAt(head, at, d);
  if (!point) return [htmlOf(head), ''];
  const r = d.createRange();
  r.setStart(point[0], point[1]);
  r.setEnd(head, head.childNodes.length);
  const tail = d.createElement('div');
  tail.append(r.extractContents());
  trim(head, true);
  trim(tail, false);
  return [htmlOf(head), htmlOf(tail)];
}

export const joinHtml = (list) => list.map((h) => (h || '').trim()).filter(Boolean).join('');

// Alt+J, no Cmd, Ctrl or Shift. e.code: Option changes e.key on macOS.
export const isJoinKey = (e) => e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.code === 'KeyJ';
export const isSplitKey = (e) => e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.key === 'Enter';
