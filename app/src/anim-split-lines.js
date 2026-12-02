// Split Lines (ours, not read on the oracle): an On Appear row on a Text block can play line by line, each line of the
// words as the block lays them out at the visitor's width, the next after the row's Stagger. Every word gets its own
// span as Words does, and words on one line share a step (at) and turn about their line's middle, so a line plays as
// one; links, bold and the rest of the markup stay where they were, and undo puts the very same text nodes back.
// Lines are measured when the fonts have loaded and again when the width changes, until the animation plays.
// Self-contained: the published page and the export run it as text (animations.js MOTION_SCRIPT).

// lineGroups: the indices of word boxes ({ top, left }, in reading order) grouped by line. A word more than 2 px
// below the line's first word starts the next line.
export function lineGroups(rects) {
  const out = [];
  let top = null;
  rects.forEach((r, i) => {
    if (top === null || r.top - top > 2) { out.push([]); top = r.top; }
    out[out.length - 1].push(i);
  });
  return out;
}
export function splitLines(el) {
  const doc = el.ownerDocument, win = doc.defaultView, walk = doc.createTreeWalker(el, 4), texts = [], made = [], parts = [], at = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.data.trim() && !n.parentElement.closest('style, script, svg')) texts.push(n);
  for (const t of texts) {
    const out = [];
    for (const w of t.data.split(/(\s+)/)) {
      if (!w) continue;
      if (!w.trim()) { out.push(doc.createTextNode(w)); continue; }
      const word = doc.createElement('span');
      word.style.cssText = 'display: inline-block; white-space: nowrap;';
      word.textContent = w;
      word.setAttribute('data-split', '');
      parts.push(word);
      out.push(word);
    }
    t.replaceWith(...out);
    made.push([t, out]);
  }
  // offsetTop and offsetLeft, not the drawn box: a word already in its Start pose is measured where it rests.
  let width = -1;
  const measure = () => {
    if (!made.length) return;
    width = el.clientWidth;
    const rects = parts.map((p) => ({ top: p.offsetTop, left: p.offsetLeft, w: p.offsetWidth, h: p.offsetHeight }));
    lineGroups(rects).forEach((line, n) => {
      const b = line.map((i) => rects[i]), x0 = Math.min(...b.map((r) => r.left)), x1 = Math.max(...b.map((r) => r.left + r.w));
      const y0 = Math.min(...b.map((r) => r.top)), y1 = Math.max(...b.map((r) => r.top + r.h));
      for (const i of line) { at[i] = n; parts[i].style.transformOrigin = `${(x0 + x1) / 2 - rects[i].left}px ${(y0 + y1) / 2 - rects[i].top}px`; }
    });
  };
  let watching = true;
  const ro = win.ResizeObserver ? new win.ResizeObserver(() => { if (watching && el.clientWidth !== width) measure(); }) : null;
  const stopWatching = () => { watching = false; ro?.disconnect(); };
  measure();
  ro?.observe(el);
  doc.fonts?.ready?.then(() => { if (watching) measure(); });
  // play: measured once more, then the lines hold until the block is put back.
  const play = () => { measure(); stopWatching(); };
  return { parts, at, play, undo: () => { stopWatching(); for (const [t, out] of made) { out[0].before(t); for (const n of out) n.remove(); } made.length = 0; } };
}
