// A Line block's Label (b.lineLabel) and Label Position (b.lineLabelAt: center, left, right); ours, not on the oracle.
// With words in it the line runs out to both sides of them (one side for Left and Right), a gap of one em between,
// the words in the paragraph font at the block's ink, centred on the line (site.css .fe-line-labelled).
// Each piece keeps the Line's Style and Ends (lineStroke); a long label wraps and the pieces shrink to 24px each.
import { lineStroke } from './line-style.js';

export const LINE_LABEL_AT = [['center', 'Center'], ['left', 'Left'], ['right', 'Right']];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The words, trimmed; '' for no label, which draws the plain line.
export const lineLabelOf = (b) => String(b?.lineLabel ?? '').trim();

export function labelLineHtml(b) {
  const s = lineStroke(b), t = s.thickness, inset = s.cap === 'round' ? t / 2 : 0, at = b.lineLabelAt === 'left' || b.lineLabelAt === 'right' ? b.lineLabelAt : 'center', words = esc(lineLabelOf(b));
  const part = `<svg class="fe-line-part" height="${t}" aria-hidden="true"${inset ? ` style="margin:0 ${inset}px"` : ''}><line x1="0" y1="${t / 2}" x2="100%" y2="${t / 2}" stroke="currentColor" stroke-width="${t}" stroke-linecap="${s.cap}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/></svg>`;
  const label = `<span class="fe-line-label">${words}</span>`;
  return `<div class="fe-line fe-line-labelled" role="separator" aria-label="${words}" data-label-at="${at}">${at === 'left' ? '' : part}${label}${at === 'right' ? '' : part}</div>`;
}

// The Label and Label Position rows of the Line's Design tab, under Style and Ends.
export function lineLabelRowsHtml(c) {
  const at = c.lineLabelAt || 'center';
  const seg = ([v, l]) => `<button type="button" role="radio" class="sp-seg sp-txt${at === v ? ' is-on' : ''}" aria-checked="${at === v}" tabindex="${at === v ? 0 : -1}" data-line-label-at="${v}" aria-label="${l}">${l}</button>`;
  return `<div class="sp-row"><span class="sp-label">Label</span><span class="sp-ctl"><label class="bp-vfield"><input type="text" aria-label="Label" data-line-label value="${esc(c.lineLabel ?? '')}" placeholder="None"></label></span></div>`
    + `<div class="sp-row"><span class="sp-label">Label Position</span><span class="sp-ctl" role="radiogroup" aria-label="Label Position">${LINE_LABEL_AT.map(seg).join('')}</span></div>`;
}

// A typed label (on change, so one step per edit) or a Position pick goes through change(fn, label), which commits one step.
export function bindLineLabel(panel, change) {
  panel.addEventListener('change', (e) => {
    const input = e.target.closest('[data-line-label]');
    if (!input) return;
    const v = input.value.trim();
    change((b) => { if (v) b.lineLabel = v; else delete b.lineLabel; }, 'Line label changed');
  });
  panel.addEventListener('click', (e) => {
    const s = e.target.closest('[data-line-label-at]');
    if (!s) return;
    const v = s.dataset.lineLabelAt;
    change((b) => { if (v === 'center') delete b.lineLabelAt; else b.lineLabelAt = v; }, 'Line label position changed');
  });
}
