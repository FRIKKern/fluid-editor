// A Line block's Direction (ours, not on the oracle): Across, as before, or Upright, kept as b.lineDir 'upright'.
// Upright draws the rule from the block's top to its bottom, centred in its width (b.halign 'left' or 'right' puts it
// at that side), in the same thickness, ink, Style and Ends as Across (line-style.js). The block keeps its cells.
// On phones it follows its own phone size; a line one column wide that a phone stack sets full width (columns 2 to 10,
// phone-order.js) is drawn Across there, so it divides the stacked blocks.
import { lineStroke, lineRowHtml } from './line-style.js';

export const DIRECTIONS = [['across', 'Across'], ['upright', 'Upright']];

const cols = (a) => (Array.isArray(a) ? a[3] - a[1] : 0);

// Whether the line is drawn upright in the view bp ('desktop' or 'mobile').
export function upright(b, bp) {
  if (b?.lineDir !== 'upright') return false;
  if (bp !== 'mobile') return true;
  return !(cols(b.layout?.desktop?.area) === 1 && cols(b.layout?.mobile?.area) >= 8);
}

// The upright rule: an svg line down its content box, which site.css stretches to the block's height. Round ends pull it
// in half a thickness at the top and the bottom, so the line keeps its length, as Across does at its sides.
export function uprightHtml(b) {
  const s = lineStroke(b), t = s.thickness, inset = s.cap === 'round' ? t / 2 : 0;
  const side = b.halign === 'left' ? 'left:0' : b.halign === 'right' ? 'right:0' : `left:calc(50% - ${t / 2}px)`;
  return `<svg class="fe-line fe-line-upright" role="separator" aria-orientation="vertical" width="${t}" height="100%" style="position:absolute;display:block;overflow:visible;${side};top:${inset}px;height:calc(100% - ${2 * inset}px)"><line x1="${t / 2}" y1="0" x2="${t / 2}" y2="100%" stroke="currentColor" stroke-width="${t}" stroke-linecap="${s.cap}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/></svg>`;
}

// The rule of an upright line in both views: one drawing where they agree, else the desktop's and the phone's Across
// (across, the rule lineHtml draws) side by side, site.css showing one by the width.
export function uprightLineHtml(b, across) {
  if (upright(b, 'mobile')) return uprightHtml(b);
  return `<div class="fe-line-d">${uprightHtml(b)}</div><div class="fe-line-m">${across}</div>`;
}

// The Direction row of the Line's Design tab, above Style and Ends; a pick is one undo step (bindLineStyle).
export const directionRowHtml = (c) => lineRowHtml('Direction', 'lineDir', DIRECTIONS, c.lineDir || 'across');
