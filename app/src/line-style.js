// A Line block's Style (Solid, Dashed, Dotted) and Ends (Square, Round), kept as b.lineStyle and b.lineEnds; inferred, not read on the oracle.
// Dashed: dashes three thicknesses long, gaps of two. Dotted: dots one thickness wide, one thickness apart, round with Round ends.
// Round ends round off the line's two ends and each dash; the visible lengths stay, so a round dash gives a thickness back to its gap.
// Direction (Across, Upright) is line-vertical.js; its rule and row are handed over from here.
import { uprightLineHtml, directionRowHtml } from './line-vertical.js';

export const LINE_STYLES = [['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted']];
export const LINE_ENDS = [['square', 'Square'], ['round', 'Round']];

export function lineStroke(b) {
  const t = Math.max(1, Number(b.thickness) || 1), style = b.lineStyle || 'solid', round = b.lineEnds === 'round';
  const dash = style === 'dashed' ? (round ? [2 * t, 3 * t] : [3 * t, 2 * t]) : style === 'dotted' ? (round ? [0, 2 * t] : [t, t]) : null;
  return { thickness: t, dash: dash ? dash.join(' ') : '', cap: round ? 'round' : 'butt', plain: !dash && !round && t === 1 };
}

// The rule inside the Line's content box: the plain 1px <hr> as before, else an svg line in the same ink (currentColor),
// pulled in half a thickness at each round end so the line keeps its length.
export function lineHtml(b) {
  if (b.lineDir === 'upright') return uprightLineHtml(b, lineHtml({ ...b, lineDir: undefined }));
  const s = lineStroke(b);
  if (s.plain) return '<hr>';
  const t = s.thickness, inset = s.cap === 'round' ? t / 2 : 0;
  return `<svg class="fe-line" role="separator" width="100%" height="${t}" style="display:block;overflow:visible;${inset ? `width:calc(100% - ${t}px);margin-left:${inset}px` : ''}"><line x1="0" y1="${t / 2}" x2="100%" y2="${t / 2}" stroke="currentColor" stroke-width="${t}" stroke-linecap="${s.cap}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/></svg>`;
}

// One row of the Line's Design tab: its label and a segment per option, the current one on.
export function lineRowHtml(label, key, opts, cur) {
  const seg = (v, l, on) => `<button type="button" role="radio" class="sp-seg sp-txt${on ? ' is-on' : ''}" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-line-set="${key}" data-v="${v}" aria-label="${l}">${l}</button>`;
  return `<div class="sp-row"><span class="sp-label">${label}</span><span class="sp-ctl" role="radiogroup" aria-label="${label}">${opts.map(([v, l]) => seg(v, l, cur === v)).join('')}</span></div>`;
}

// The Direction, Style and Ends rows of the Line's Design tab, over its transforms; a pick is one undo step (editor.js).
export function lineRowsHtml(c) {
  return '<div class="bp-thead"><span>Line</span></div>'
    + directionRowHtml(c)
    + lineRowHtml('Style', 'lineStyle', LINE_STYLES, c.lineStyle || 'solid')
    + lineRowHtml('Ends', 'lineEnds', LINE_ENDS, c.lineEnds || 'square');
}

// A Direction, Style or Ends pick sets the block's value (the default is no value) through change(fn, label), which
// commits one step. The block keeps its cells.
const LINE_PICKS = { lineDir: ['across', 'Line direction'], lineStyle: ['solid', 'Line style'], lineEnds: ['square', 'Line ends'] };
export function bindLineStyle(panel, change) {
  panel.addEventListener('click', (e) => {
    const s = e.target.closest('[data-line-set]');
    if (!s || !LINE_PICKS[s.dataset.lineSet]) return;
    const key = s.dataset.lineSet, v = s.dataset.v, [def, name] = LINE_PICKS[key];
    change((b) => { if (v === def) delete b[key]; else b[key] = v; }, `${name} changed`);
  });
}
