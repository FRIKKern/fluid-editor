// Ours: a Line block with words in its middle (b.lineLabel), such as OR or a section name, at b.lineLabelAt (Center, Left, Right).
// The line runs out on both sides of the words, or one side for Left and Right, one em off them; the words wrap when long, and
// each piece keeps 24px at least. Dashed, Dotted and Round ends draw on every piece (lineStroke). It still reads as a separator.
import { lineStroke } from './line-style.js';
import { drawAttr } from './line-draw.js';

export const LABEL_AT = [['center', 'Center'], ['left', 'Left'], ['right', 'Right']];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// One piece of the line: an svg stroke in the block's ink (currentColor), pulled in half a thickness at each round end.
function partHtml(s, draw = '') {
  const t = s.thickness, inset = s.cap === 'round' ? t / 2 : 0;
  return `<span class="fe-line-part" aria-hidden="true" style="flex:1 1 0;min-width:24px;display:block${inset ? `;padding:0 ${inset}px` : ''}"><svg${drawAttr(draw)} width="100%" height="${t}" style="display:block;overflow:visible"><line x1="0" y1="${t / 2}" x2="100%" y2="${t / 2}" stroke="currentColor" stroke-width="${t}" stroke-linecap="${s.cap}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/></svg></span>`;
}

// The labelled line: a separator named by its words, the words in the paragraph font (inherited) at the block's colour
// (.fe-line takes the Line Color, block-colors.js). draw (line-draw.js) marks each piece to grow outward from the words.
export function labelLineHtml(b, draw = '') {
  const words = String(b.lineLabel ?? '').trim(), s = lineStroke(b), at = b.lineLabelAt || 'center';
  const part = partHtml(s, draw), label = `<span class="fe-line-label">${esc(words)}</span>`;
  const inner = at === 'left' ? label + part : at === 'right' ? part + label : part + label + part;
  return `<div class="fe-line fe-line-labelled" role="separator" aria-label="${esc(words)}" style="display:flex;align-items:center;gap:1em;text-align:center;overflow-wrap:anywhere;line-height:var(--body-font-line-height, 1.5em)">${inner}</div>`;
}

// The Label and Label Position rows of the Line's Design tab, under Style and Ends.
export function lineLabelRowsHtml(c) {
  const cur = c.lineLabelAt || 'center';
  const seg = ([v, l]) => `<button type="button" role="radio" class="sp-seg sp-txt${cur === v ? ' is-on' : ''}" aria-checked="${cur === v}" tabindex="${cur === v ? 0 : -1}" data-line-set="lineLabelAt" data-v="${v}" aria-label="${l}">${l}</button>`;
  return `<div class="bp-field"><span class="bp-flabel">Label</span><input class="bp-text" type="text" aria-label="Label" placeholder="OR" data-line-label value="${esc(c.lineLabel || '')}"></div>`
    + `<div class="sp-row"><span class="sp-label">Label Position</span><span class="sp-ctl" role="radiogroup" aria-label="Label Position">${LABEL_AT.map(seg).join('')}</span></div>`;
}

// A changed Label is one undo step through change(fn, label); empty takes the words away and draws the plain line again.
export function bindLineLabel(panel, change) {
  panel.addEventListener('change', (e) => {
    const f = e.target.closest('[data-line-label]');
    if (!f) return;
    const v = f.value.trim();
    change((b) => { if (v) b.lineLabel = v; else delete b.lineLabel; }, 'Line label changed');
  });
}
