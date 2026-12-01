// A Line block's Style (Solid, Dashed, Dotted) and Ends (Square, Round), kept as b.lineStyle and b.lineEnds; inferred, not read on the oracle.
// Dashed: dashes three thicknesses long, gaps of two. Dotted: dots one thickness wide, one thickness apart, round with Round ends.
// Round ends round off the line's two ends and each dash; the visible lengths stay, so a round dash gives a thickness back to its gap.
import { labelLineHtml, lineLabelRowsHtml, bindLineLabel } from './line-label.js';
import { LINE_MARKS, markSvg } from './line-arrows.js';

export const LINE_STYLES = [['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted']];
export const LINE_ENDS = [['square', 'Square'], ['round', 'Round']];

export function lineStroke(b) {
  const t = Math.max(1, Number(b.thickness) || 1), style = b.lineStyle || 'solid', round = b.lineEnds === 'round';
  const dash = style === 'dashed' ? (round ? [2 * t, 3 * t] : [3 * t, 2 * t]) : style === 'dotted' ? (round ? [0, 2 * t] : [t, t]) : null;
  return { thickness: t, dash: dash ? dash.join(' ') : '', cap: round ? 'round' : 'butt', plain: !dash && !round && t === 1 };
}

// The rule inside the Line's content box: the plain 1px <hr> as before, else an svg line in the same ink (currentColor),
// pulled in half a thickness at each round end so the line keeps its length. With words in it, the labelled line (line-label.js).
export function lineHtml(b) {
  if (String(b.lineLabel ?? '').trim()) return labelLineHtml(b);
  const s = lineStroke(b), a = markSvg(b.lineStart, 'start', s), z = markSvg(b.lineEnd, 'end', s);
  if (s.plain && !a && !z) return '<hr>';
  const t = s.thickness, inset = s.cap === 'round' ? t / 2 : 0;
  // With an end mark: the separator holds the marks (line-arrows.js) and the line between them, a round end inset only where no mark is.
  if (a || z) return `<div class="fe-line" role="separator" style="display:flex;align-items:center;height:${t}px">${a}<svg width="100%" height="${t}" aria-hidden="true" style="display:block;flex:1 1 0;min-width:0;overflow:visible${inset && !a ? `;margin-left:${inset}px` : ''}${inset && !z ? `;margin-right:${inset}px` : ''}"><line x1="0" y1="${t / 2}" x2="100%" y2="${t / 2}" stroke="currentColor" stroke-width="${t}" stroke-linecap="${s.cap}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/></svg>${z}</div>`;
  return `<svg class="fe-line" role="separator" width="100%" height="${t}" style="display:block;overflow:visible;${inset ? `width:calc(100% - ${t}px);margin-left:${inset}px` : ''}"><line x1="0" y1="${t / 2}" x2="100%" y2="${t / 2}" stroke="currentColor" stroke-width="${t}" stroke-linecap="${s.cap}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/></svg>`;
}

// The Style, Ends, Start, End, Label and Label Position rows of the Line's Design tab, over its transforms; a pick is one undo step (editor.js).
export function lineRowsHtml(c) {
  const seg = (key, v, label, on) => `<button type="button" role="radio" class="sp-seg sp-txt${on ? ' is-on' : ''}" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-line-set="${key}" data-v="${v}" aria-label="${label}">${label}</button>`;
  const row = (label, key, opts, cur) => `<div class="sp-row"><span class="sp-label">${label}</span><span class="sp-ctl" role="radiogroup" aria-label="${label}">${opts.map(([v, l]) => seg(key, v, l, cur === v)).join('')}</span></div>`;
  return '<div class="bp-thead"><span>Line</span></div>'
    + row('Style', 'lineStyle', LINE_STYLES, c.lineStyle || 'solid')
    + row('Ends', 'lineEnds', LINE_ENDS, c.lineEnds || 'square')
    + row('Start', 'lineStart', LINE_MARKS, c.lineStart || 'none') + row('End', 'lineEnd', LINE_MARKS, c.lineEnd || 'none')
    + lineLabelRowsHtml(c);
}

// A Style, Ends, Start, End or Label Position pick sets the block's value (the default is no value) through change(fn, label), which commits one step.
export function bindLineStyle(panel, change) {
  panel.addEventListener('click', (e) => {
    const s = e.target.closest('[data-line-set]');
    if (!s) return;
    const key = s.dataset.lineSet, v = s.dataset.v, def = { lineStyle: 'solid', lineEnds: 'square', lineStart: 'none', lineEnd: 'none', lineLabelAt: 'center' }[key];
    change((b) => { if (v === def) delete b[key]; else b[key] = v; }, `${{ lineStyle: 'Line style', lineEnds: 'Line ends', lineStart: 'Line start', lineEnd: 'Line end', lineLabelAt: 'Line label position' }[key]} changed`);
  });
  bindLineLabel(panel, change);
}
