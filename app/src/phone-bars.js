// Phone bars (ours, not read on the oracle): the Mobile view's 'Show phone bars' switch draws a phone's status bar over
// the canvas's top and its home bar at the first screen's foot, both see-through and fixed while the canvas scrolls. A
// first-section block whose top falls under the status bar is ringed amber, as is a block reaching into the home bar
// (phone-bars-home.js). Editor only, kept for the session, never in
// the page. The heights: the notch's status bar from 390 up, the older 20 px status bar and no home bar at 360 and 375.
export const PHONE_BARS = {
  360: { top: 20, bottom: 0 }, 375: { top: 20, bottom: 0 },
  390: { top: 47, bottom: 34 }, 414: { top: 47, bottom: 34 }, 428: { top: 47, bottom: 34 },
};
import { underHome, homeRingText, blockKind } from './phone-bars-home.js';

const KEY = 'fluid-editor:phone-bars:v1';

export const barsOf = (width) => ({ ...(PHONE_BARS[width] || PHONE_BARS[390]) });

// blocks: [{ id, top, first }] with top in phone px from the page's top and first true in the first section.
export function underStatus(blocks, width) {
  const { top } = barsOf(width);
  return (blocks || []).filter((b) => b.first && b.top < top);
}

export function barsKept() { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } }
export function keepBars(on) { try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {} }

const px = (n) => `${Math.round(n)}px`;
const box = (cls, left, top, width, height, inner = '') => `<div class="${cls}" style="left:${px(left)};top:${px(top)};width:${px(width)};height:${px(height)}">${inner}</div>`;

// Draws into host (made by the caller, cleared and placed over the stage) or removes it when off.
export function drawBars(host, { stage, frame, width, screen, on }) {
  const win = frame?.contentWindow, doc = frame?.contentDocument;
  if (!on || !win || !doc || document.body.classList.contains('is-preview')) { host.remove(); return; }
  const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect();
  const left = fr.left - st.left, y = fr.top - st.top, sy = win.scrollY || 0, { top, bottom } = barsOf(width);
  const first = doc.querySelector('section.page-section[data-section-id]');
  const blocks = first ? [...first.querySelectorAll('.fluid-engine > .fe-block[data-block-id]')].map((el) => {
    const r = el.getBoundingClientRect();
    return { id: el.dataset.blockId, r, top: r.top + sy, first: r.height > 0 };
  }) : [];
  const rings = underStatus(blocks, width).filter((b) => b.r.bottom > 0)
    .map((b) => box('pb-ring', left + b.r.left, y + b.r.top, b.r.width, b.r.height, '<span>Under the status bar on phones</span>'));
  const all = [...doc.querySelectorAll('.fluid-engine > .fe-block[data-block-id]')].map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter((b) => b.r.height > 0).map((b) => ({ ...b, id: b.el.dataset.blockId, top: b.r.top + sy, bottom: b.r.bottom + sy, kind: blockKind(b.el) }));
  const byId = new Map(all.map((b) => [b.id, b]));
  const homeRings = underHome(all, width, screen).map(({ id, tap }) => { const { r } = byId.get(id); return box('pb-ring', left + r.left, y + r.top, r.width, r.height, `<span>${homeRingText(tap)}</span>`); });
  const foot = Math.min(screen || fr.height, fr.height);
  host.innerHTML = rings.join('') + homeRings.join('')
    + box('pb-status', left, y, fr.width, top, '<span>9:41</span><span class="pb-icons"><i></i><i></i></span>')
    + (bottom ? box('pb-home', left, y + foot - bottom, fr.width, bottom) : '');
  if (!host.isConnected) stage.append(host);
}
