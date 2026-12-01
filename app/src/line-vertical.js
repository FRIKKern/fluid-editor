// Ours: an upright Line (b.lineDir 'upright'), a divider between columns. It draws from the block's top to its bottom, in the
// middle of its width or at b.lineAlign's side, with the Line's thickness, ink (currentColor), Style and Ends (lineStroke).
// The block keeps its cells when the Direction changes. On phones it follows its own phone size, but a line one column wide on
// desktop that the phone stack lays across the full width is drawn Across there, so it still divides the stacked blocks.
import { lineStroke } from './line-style.js';
import { drawAttr } from './line-draw.js';

export const DIRECTIONS = [['across', 'Across'], ['upright', 'Upright']];
export const LINE_ALIGNS = [['left', 'Left'], ['center', 'Center'], ['right', 'Right']];
const JUSTIFY = { left: 'flex-start', center: 'center', right: 'flex-end' };
const cssId = (id) => String(id ?? '').replace(/[^\w-]/g, '');

// Is the line drawn upright in this view (desktop or mobile)?
export function upright(b, bp = 'desktop') {
  if (b?.lineDir !== 'upright') return false;
  if (bp !== 'mobile') return true;
  const d = b.layout?.desktop?.area, m = b.layout?.mobile?.area;
  return !(d && m && d[3] - d[1] === 1 && m[3] - m[1] >= 8);
}

// The upright rule: its own CSS lets the content box fill the block's height (no 8px padding); deskOnly keeps that to
// desktop widths, for a published line that its phone stack draws Across.
export function uprightHtml(b, deskOnly = false, draw = '') {
  const s = lineStroke(b), t = s.thickness, inset = s.cap === 'round' ? t / 2 : 0, id = `#block-${cssId(b.id)}`;
  const fill = `${id}>.sqs-block-content{flex:1 1 auto;padding:0;display:flex;flex-direction:column}${id}>.sqs-block-content>div{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}`;
  const css = deskOnly ? `@media (min-width:768px){${fill}${id} .fe-line-phone{display:none}}@media (max-width:767px){${id} .fe-line-upright{display:none}}` : fill;
  return `<style>${css}</style><div class="fe-line-upright" style="flex:1 1 auto;display:flex;justify-content:${JUSTIFY[b.lineAlign] || 'center'};min-height:${t}px"><svg class="fe-line" role="separator" aria-orientation="vertical"${drawAttr(draw)} width="${t}" height="100%" style="display:block;overflow:visible;height:auto;${inset ? `margin:${inset}px 0` : ''}"><line x1="${t / 2}" y1="0" x2="${t / 2}" y2="100%" stroke="currentColor" stroke-width="${t}" stroke-linecap="${s.cap}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/></svg></div>`;
}

// An upright line in a view: the editor's canvas names its view; published (no view) both, swapped at the phone width when needed.
// draw marks the published upright svg for Draw in (line-draw.js).
export function directedHtml(b, bp, across, draw = '') {
  if (bp === 'desktop') return uprightHtml(b);
  const phone = upright(b, 'mobile');
  if (phone || bp === 'mobile') return phone ? uprightHtml(b, false, draw) : across;
  return `${uprightHtml(b, true, draw)}<div class="fe-line-phone">${across}</div>`;
}

// The Direction row of the Line's Design tab, above Style and Ends; upright, its Alignment row too.
export function directionRowHtml(c) {
  const seg = (key, v, label, on) => `<button type="button" role="radio" class="sp-seg sp-txt${on ? ' is-on' : ''}" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-line-set="${key}" data-v="${v}" aria-label="${label}">${label}</button>`;
  const row = (label, key, opts, cur) => `<div class="sp-row"><span class="sp-label">${label}</span><span class="sp-ctl" role="radiogroup" aria-label="${label}">${opts.map(([v, l]) => seg(key, v, l, cur === v)).join('')}</span></div>`;
  return row('Direction', 'lineDir', DIRECTIONS, c.lineDir || 'across') + (c.lineDir === 'upright' ? row('Alignment', 'lineAlign', LINE_ALIGNS, c.lineAlign || 'center') : '');
}
