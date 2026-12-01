// Too small to tap (ours, not read on the oracle): Check Page's Phones rows for a Button, a Social Links icon row or a
// linked Image whose phone place is under 44 by 44 px at the picked phone width ('Too small to tap on phones (32 x 24 px)'),
// and for one closer than 8 px to another such block ('Too close to Button 2 to tap', on the later one, as Overlaps).
// The place is the Mobile view's grid (sectionGridCss in render.js): a gutter track of 6vw less the gap at each side, 8
// columns sharing the rest, the gap between every two tracks, and rows at their least height. A Fit button is its own
// height, centred in its area, when that is smaller. A block hidden on phones is skipped. Pure: no DOM is read.
import { PHONE_WIDTHS, WIDTH_KEY } from './phone-width.js';

export const TAP_MIN = 44, TAP_GAP = 8;
const PHONE_ROW = 24; // a phone row's least height, as render.js draws the grid (editor.js keeps the same number)
const FIT_BUTTON = 62; // a Fit button's own height: 20.8 px padding above and below its 16 px line (site.css)
const NO_PICK = 375;

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
// A block as a person names it: its own name, else its type and its number among that type in the section ('Image 2').
export const nameOf = (s, b) => b.name || `${kind(b)} ${(s.blocks || []).filter((o) => o.type === b.type).indexOf(b) + 1}`;
const isTap = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());

// The phone width picked on the Mobile view's chip this session (phone-width.js), else 375.
export function pickedPhoneWidth() {
  try { const w = Number(sessionStorage.getItem(WIDTH_KEY)); return PHONE_WIDTHS.includes(w) ? w : NO_PICK; } catch { return NO_PICK; }
}

// A block's phone place in px at this width: { w, h, box: [left, top, right, bottom] }, or null with no phone area.
export function tapSize(b, s, width = NO_PICK) {
  const a = b.layout?.mobile?.area;
  if (!a) return null;
  const g = Number(s.gap ?? 11) || 0, rg = Number(s.rowGap ?? s.gap ?? 11) || 0;
  const gut = Math.max(0, 0.06 * width - g), col = (width - 2 * gut - 9 * g) / 8;
  const track = (t) => (t <= 1 || t >= 10 ? gut : col);
  const start = (t) => { let x = 0; for (let k = 1; k < t; k++) x += track(k) + g; return x; };
  const first = Math.min(10, Math.max(1, a[1])), last = Math.min(10, Math.max(first, a[3] - 1));
  const left = start(first), right = start(last) + track(last);
  let top = (a[0] - 1) * (PHONE_ROW + rg), h = Math.max(1, a[2] - a[0]) * (PHONE_ROW + rg) - rg;
  const fit = b.type === 'button' && (b.btnMobile ? b.btnMobile.fit : b.fit);
  if (fit && FIT_BUTTON < h) { top += (h - FIT_BUTTON) / 2; h = FIT_BUTTON; }
  return { w: right - left, h, box: [left, top, right, top + h] };
}

const apart = (p, q) => Math.hypot(Math.max(0, p[0] - q[2], q[0] - p[2]), Math.max(0, p[1] - q[3], q[1] - p[3]));

// A section's tap rows at this width, in phone order: [{ block, what }].
export function tapIssues(s, width = NO_PICK) {
  const taps = (s.blocks || []).filter((b) => isTap(b) && !b.layout?.mobile?.hidden)
    .map((b) => ({ b, t: tapSize(b, s, width) })).filter((x) => x.t)
    .sort((p, q) => p.b.layout.mobile.area[0] - q.b.layout.mobile.area[0] || p.b.layout.mobile.area[1] - q.b.layout.mobile.area[1]);
  const out = [];
  taps.forEach(({ b, t }, k) => {
    if (t.w < TAP_MIN || t.h < TAP_MIN) out.push({ block: b, what: `Too small to tap on phones (${Math.round(t.w)} x ${Math.round(t.h)} px)` });
    const near = taps.slice(0, k).find((o) => apart(o.t.box, t.box) < TAP_GAP);
    if (near) out.push({ block: b, what: `Too close to ${nameOf(s, near.b)} to tap` });
  });
  return out;
}
