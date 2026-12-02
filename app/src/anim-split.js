// Split (ours, not read on the oracle): an On Appear row on a Text block can play word by word or letter by letter.
// splitText wraps each word ('Words') or each letter ('Letters') of el's text in its own span, in reading order, and
// leaves spaces, links and the rest of the markup where they were; undo puts the very same text nodes back, so the
// block's HTML is what it was. A letter's word is kept whole on its line. Self-contained: the published page and the
// export run it as text (animations.js MOTION_SCRIPT). 'Lines' is anim-split-lines.js.
import { splitLines } from './anim-split-lines.js';
export function splitText(el, by) {
  if (by === 'Lines') return splitLines(el);
  const doc = el.ownerDocument, walk = doc.createTreeWalker(el, 4), texts = [], made = [], parts = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.data.trim() && !n.parentElement.closest('style, script, svg')) texts.push(n);
  const span = (css, text) => { const s = doc.createElement('span'); s.style.cssText = css; if (text != null) s.textContent = text; return s; };
  for (const t of texts) {
    const out = [];
    for (const w of t.data.split(/(\s+)/)) {
      if (!w) continue;
      if (!w.trim()) { out.push(doc.createTextNode(w)); continue; }
      const word = span('display: inline-block; white-space: nowrap;', by === 'Letters' ? null : w);
      word.setAttribute('data-split', '');
      if (by === 'Letters') for (const ch of Array.from(w)) { const l = span('display: inline-block;', ch); word.append(l); parts.push(l); }
      else parts.push(word);
      out.push(word);
    }
    t.replaceWith(...out);
    made.push([t, out]);
  }
  return { parts, undo: () => { for (const [t, out] of made) { out[0].before(t); for (const n of out) n.remove(); } made.length = 0; } };
}
