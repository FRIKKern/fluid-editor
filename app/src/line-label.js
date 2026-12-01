// Ours: a Line block can carry words in its middle (b.lineLabel), such as OR or a section name, at b.lineLabelAt
// (center, the default; left or right). The line runs out to both sides of the words, or to one side, one em from them;
// the words are in the paragraph font at the line's colour, centred on it, and wrap when longer than the block while
// each piece of line keeps 24px. Dashed, Dotted and Round ends (line-style.js) draw each piece. Empty is the plain line.
import { lineStroke } from './line-style.js';

export const LABEL_AT = [['center', 'Center'], ['left', 'Left'], ['right', 'Right']];
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The block as a separator named by its words: <div role="separator" aria-label>, line pieces (fe-line-part) round the words.
export function labelLineHtml(b) {
  const s = lineStroke(b), t = s.thickness, inset = s.cap === 'round' ? t / 2 : 0, words = esc(b.lineLabel);
  const part = `<svg class="fe-line-part" aria-hidden="true" height="${t}" style="flex:1 0 24px;min-width:0;display:block;overflow:visible${inset ? `;margin:0 ${inset}px` : ''}"><line x1="0" y1="${t / 2}" x2="100%" y2="${t / 2}" stroke="currentColor" stroke-width="${t}" stroke-linecap="${s.cap}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/></svg>`;
  const at = b.lineLabelAt === 'left' || b.lineLabelAt === 'right' ? b.lineLabelAt : 'center';
  const label = `<span class="fe-line-label">${words}</span>`;
  const inner = at === 'left' ? label + part : at === 'right' ? part + label : part + label + part;
  return `<div class="fe-line fe-line-labeled" role="separator" aria-label="${words}" style="display:flex;align-items:center;gap:1em;text-align:center;font-size:1rem;line-height:var(--body-font-line-height);letter-spacing:var(--body-font-letter-spacing)">${inner}</div>`;
}

// The Label and Label Position rows of the Line's Design tab, under Style and Ends.
export function labelRowsHtml(c) {
  const at = c.lineLabelAt || 'center';
  const seg = ([v, l]) => `<button type="button" role="radio" class="sp-seg sp-txt${at === v ? ' is-on' : ''}" aria-checked="${at === v}" tabindex="${at === v ? 0 : -1}" data-line-set="lineLabelAt" data-v="${v}" aria-label="${l}">${l}</button>`;
  return `<div class="bp-field"><span class="bp-flabel">Label</span><input class="bp-text" type="text" aria-label="Label" placeholder="None" data-line-label value="${esc(c.lineLabel || '')}"></div>`
    + `<div class="sp-row"><span class="sp-label">Label Position</span><span class="sp-ctl" role="radiogroup" aria-label="Label Position">${LABEL_AT.map(seg).join('')}</span></div>`;
}

// A changed Label is one undo step through change(fn, label); an empty one deletes the key, so the plain line is back.
export function bindLineLabel(panel, change) {
  panel.addEventListener('change', (e) => {
    const input = e.target.closest?.('[data-line-label]');
    if (!input) return;
    const v = input.value.trim();
    change((b) => { if (v) b.lineLabel = v; else delete b.lineLabel; }, 'Line label changed');
  });
}
