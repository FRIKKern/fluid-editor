// Phone bars in Preview (ours, not read on the oracle): with the Mobile view's 'Show phone bars' on, Preview draws the
// phone's status bar over the page's top and its home bar at the window's foot, fixed while the page scrolls and taking
// no presses (the host is pointer-events none). Turned with Rotate, a notch phone draws no status bar: its notch's safe
// area is a dark band on the left and its home bar is shorter; the older phones (20 px status bar) draw nothing turned.
// The amber rings stay in the editing view only (phone-bars.js).
import { barsOf } from './phone-bars.js';

const SIDE_HOME = 21; // a notch phone's home bar on its side

// { top, bottom, side } in phone px: the status bar's height, the home bar's height and the left band's width.
export function previewBarsOf(width, turned) {
  const { top, bottom } = barsOf(width);
  if (!turned) return { top, bottom, side: 0 };
  return bottom ? { top: 0, bottom: SIDE_HOME, side: top } : { top: 0, bottom: 0, side: 0 };
}

const px = (n) => `${Math.round(n)}px`;
const at = (cls, left, top, width, height, inner = '') => `<div class="${cls}" style="left:${px(left)};top:${px(top)};width:${px(width)};height:${px(height)}">${inner}</div>`;

// box: the page's window in the host, { left, top, width, height }.
export function previewBarsHtml(bars, box) {
  const { top, bottom, side } = bars, { left, width, height } = box, y = box.top;
  return (top ? at('pb-status', left, y, width, top, '<span>9:41</span><span class="pb-icons"><i></i><i></i></span>') : '')
    + (side ? at('pb-side', left, y, side, height) : '')
    + (bottom ? at('pb-home', left + side, y + height - bottom, width - side, bottom) : '');
}

// Draws into host over the stage, or removes it when off or when no bar is drawn.
export function drawPreviewBars(host, { stage, frame, width, turned, on }) {
  const bars = previewBarsOf(width, turned);
  if (!on || !frame || !(bars.top || bars.bottom || bars.side)) { host.remove(); return; }
  const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect();
  const top = Math.max(fr.top, st.top), foot = Math.min(fr.bottom, st.bottom);
  host.innerHTML = previewBarsHtml(bars, { left: fr.left - st.left, top: top - st.top, width: fr.width, height: Math.max(0, foot - top) });
  if (!host.isConnected) stage.append(host);
}
