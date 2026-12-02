// A Line block's Style (Solid, Dashed, Dotted) and Ends (Square, Round), kept as b.lineStyle and b.lineEnds; inferred, not read on the oracle.
// Dashed: dashes three thicknesses long, gaps of two. Dotted: dots one thickness wide, one thickness apart, round with Round ends.
// Round ends round off the line's two ends and each dash; the visible lengths stay, so a round dash gives a thickness back to its gap.
import { labelLineHtml, lineLabelRowsHtml, bindLineLabel } from './line-label.js';
import { directedHtml, directionRowHtml } from './line-vertical.js';
import { LINE_MARKS, markLen, markSvg } from './line-arrows.js';
import { drawFrom, drawAttr, drawRowHtml } from './line-draw.js';

export const LINE_STYLES = [['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted']];
export const LINE_ENDS = [['square', 'Square'], ['round', 'Round']];

export function lineStroke(b) {
  const t = Math.max(1, Number(b.thickness) || 1), style = b.lineStyle || 'solid', round = b.lineEnds === 'round';
  const dash = style === 'dashed' ? (round ? [2 * t, 3 * t] : [3 * t, 2 * t]) : style === 'dotted' ? (round ? [0, 2 * t] : [t, t]) : null;
  return { thickness: t, dash: dash ? dash.join(' ') : '', cap: round ? 'round' : 'butt', plain: !dash && !round && t === 1 };
}

// The rule inside the Line's content box: the plain 1px <hr> as before, else an svg line in the same ink (currentColor),
// pulled in half a thickness at each round end so the line keeps its length, or by a mark's length at an end with a mark
// (line-arrows.js), the mark drawn in the space left. With words in it, the labelled line (line-label.js).
// Upright (line-vertical.js) in bp, the canvas's view; published (no bp) as each width draws it. Published with Draw in on, the
// svg carries data-draw (line-draw.js), and a plain 1px line is drawn as an svg so it can grow.
export function lineHtml(b, bp = null) {
  const labelled = !!String(b.lineLabel ?? '').trim(), kind = bp ? '' : b.lineDraw;
  if (b.lineDir === 'upright') return directedHtml(b, bp, acrossHtml(b, drawFrom(kind, labelled)), drawFrom(kind, false));
  return acrossHtml(b, drawFrom(kind, labelled));
}
function acrossHtml(b, draw = '') {
  if (String(b.lineLabel ?? '').trim()) return labelLineHtml(b, draw);
  const s = lineStroke(b), from = b.lineStart || 'none', to = b.lineEnd || 'none';
  if (s.plain && !markLen(from, 1) && !markLen(to, 1) && !draw) return '<hr>';
  const t = s.thickness, round = s.cap === 'round', l = markLen(from, t, round) || (round ? t / 2 : 0), r = markLen(to, t, round) || (round ? t / 2 : 0);
  return `<svg class="fe-line" role="separator"${drawAttr(draw)} width="100%" height="${t}" style="display:block;overflow:visible;${l || r ? `width:calc(100% - ${+(l + r).toFixed(2)}px);margin-left:${l}px` : ''}"><line x1="0" y1="${t / 2}" x2="100%" y2="${t / 2}" stroke="currentColor" stroke-width="${t}" stroke-linecap="${s.cap}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>${markSvg(from, 'start', s)}${markSvg(to, 'end', s)}</svg>`;
}

// The Direction (and Alignment when upright, line-vertical.js), Style, Ends, Start and End (across only), Label, Label Position and Draw in (line-draw.js) rows of the Line's Design tab, over its transforms; a pick is one undo step (editor.js).
export function lineRowsHtml(c) {
  const seg = (key, v, label, on) => `<button type="button" role="radio" class="sp-seg sp-txt${on ? ' is-on' : ''}" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-line-set="${key}" data-v="${v}" aria-label="${label}">${label}</button>`;
  const row = (label, key, opts, cur) => `<div class="sp-row"><span class="sp-label">${label}</span><span class="sp-ctl" role="radiogroup" aria-label="${label}">${opts.map(([v, l]) => seg(key, v, l, cur === v)).join('')}</span></div>`;
  return '<div class="bp-thead"><span>Line</span></div>' + directionRowHtml(c)
    + row('Style', 'lineStyle', LINE_STYLES, c.lineStyle || 'solid')
    + row('Ends', 'lineEnds', LINE_ENDS, c.lineEnds || 'square')
    + (c.lineDir === 'upright' ? '' : row('Start', 'lineStart', LINE_MARKS, c.lineStart || 'none') + row('End', 'lineEnd', LINE_MARKS, c.lineEnd || 'none'))
    + lineLabelRowsHtml(c) + drawRowHtml(c);
}

// A Direction, Alignment, Style, Ends, Start, End, Label Position or Draw in pick sets the block's value (the default is no value) through change(fn, label), which commits one step.
export function bindLineStyle(panel, change) {
  panel.addEventListener('click', (e) => {
    const s = e.target.closest('[data-line-set]');
    if (!s) return;
    const key = s.dataset.lineSet, v = s.dataset.v, def = { lineDir: 'across', lineAlign: 'center', lineStyle: 'solid', lineEnds: 'square', lineStart: 'none', lineEnd: 'none', lineLabelAt: 'center', lineDraw: 'off' }[key];
    change((b) => { if (v === def) delete b[key]; else b[key] = v; }, `${{ lineDir: 'Line direction', lineAlign: 'Line alignment', lineStyle: 'Line style', lineEnds: 'Line ends', lineStart: 'Line start', lineEnd: 'Line end', lineLabelAt: 'Line label position', lineDraw: 'Line draw in' }[key]} changed`);
  });
  bindLineLabel(panel, change);
}
