// Ours, not read on the oracle: while a block or a group is held in a move or a resize, a small dark badge just
// outside the target ring's bottom-right corner reads the target in grid terms, '6 × 3' (columns by rows) and, for a
// move, 'col 6, row 2' (columns counted from the first content column, line 2; rows from line 1). It sits inside the
// ring's corner when outside would leave the grid. After the grid size it reads the ring's own box in whole pixels,
// '6 × 3 · 480 × 216 px' (badge-pixels.js). It is a child of the ring, so it goes with it; aria-hidden, nothing stored.
import { pixelSize, badgeText, pixelWords } from './badge-pixels.js';

const GAP = 6;

// One call per snap step, with the gesture's ring (ring) and its target area t = [r0, c0, r1, c1] in grid lines.
export function showSizeBadge(ring, t, move) {
  if (!ring) return;
  const doc = ring.ownerDocument;
  let el = ring.querySelector(':scope > .fe-size-badge');
  if (!el) {
    el = doc.createElement('span');
    el.className = 'fe-size-badge';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;z-index:1;pointer-events:none;white-space:nowrap;padding:2px 6px;border-radius:4px;'
      + 'background:rgba(17,17,17,0.88);color:#fff;font:500 11px/16px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;';
    ring.append(el);
  }
  const r = ring.getBoundingClientRect(), q = (ring.parentElement || ring).getBoundingClientRect();
  el.textContent = badgeText(t, move, pixelSize(r));
  // Outside the corner first; inside it when that would run past the grid's right or bottom edge.
  const inside = r.right + GAP + el.offsetWidth > q.right || r.bottom + GAP + el.offsetHeight > q.bottom;
  Object.assign(el.style, inside
    ? { left: '', top: '', right: `${GAP}px`, bottom: `${GAP}px` }
    : { left: `calc(100% + ${GAP}px)`, top: `calc(100% + ${GAP}px)`, right: '', bottom: '' });
  el.classList.toggle('is-inside', inside);
}

// The let-go, Escape or a cancel: no badge is left in the grid.
export function clearSizeBadge(fe) {
  for (const el of fe?.querySelectorAll('.fe-size-badge') || []) el.remove();
}

// Ours, not read on the oracle: after a keyboard move or resize (Arrow, Cmd+Arrow, Cmd+Shift+Arrow) the same badge shows on
// the selection's ring for FLASH_MS after the last key, a run of presses updating the one badge, and the polite live region
// says the place in words, 'Column 6, row 2, 6 columns by 3 rows' (J14). Nothing stored.
export const FLASH_MS = 1200;
let flash = null;

// The polite live region, made once at load so its first fill is heard.
export function keyPlaceRegion(doc) {
  let el = doc.querySelector('.fe-key-say');
  if (el) return el;
  el = doc.createElement('div');
  el.className = 'fe-key-say';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;';
  doc.body.append(el);
  return el;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const placeWords = (t, px) => `Column ${t[1] - 1}, row ${t[0]}, ${plural(t[3] - t[1], 'column')} by ${plural(t[2] - t[0], 'row')}${pixelWords(px)}`;

export function flashSizeBadge(ring, t, move, live) {
  if (live) live.textContent = placeWords(t, ring ? pixelSize(ring.getBoundingClientRect()) : null);
  if (flash) { clearTimeout(flash.timer); if (flash.el.parentElement !== ring) flash.el.remove(); }
  if (!ring) { flash = null; return; }
  showSizeBadge(ring, t, move);
  const el = ring.querySelector(':scope > .fe-size-badge');
  flash = { el, timer: setTimeout(() => { el.remove(); flash = null; }, FLASH_MS) };
}
