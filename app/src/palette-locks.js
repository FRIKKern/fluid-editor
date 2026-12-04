// Locked colours in Edit Palette (ours): each swatch has a padlock, and Shuffle keeps every locked colour and rolls the rest
// round them, as shufflePalette rolls (site-palette.js). Locks are panel state, never saved in the site.
import { contrast } from './color-math.js';
import { SWATCHES, FROM_COLOR, fromColor } from './site-palette.js';

export const ALL_LOCKED = 'All colours are locked';
// A roll is taken only when Dark on Light reads 7:1 and Accent on Light 3:1; a pair of two locked colours is not tested,
// and a locked Accent under 3:1 even on white waives its test (as keepAccent does). Accent locked keeps its hue for the
// rolled colours. rand gives 0 to 1; null when all five are locked or no roll reads.
export function lockedShuffle(v, rand, locks = []) {
  const on = new Set(locks), keep = (k) => on.has(k);
  if (SWATCHES.every(([, k]) => keep(k))) return null;
  const n = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const testEnds = !(keep('white') && keep('black'));
  const testAccent = !(keep('accent') && keep('white')) && (!keep('accent') || contrast(v.accent, '0,0%,100%') >= 3);
  for (let i = 0; i < 200; i++) {
    const h = keep('accent') ? ((Math.round(parseFloat(v.accent)) % 360) + 360) % 360 : n(0, 359);
    const accent = keep('accent') ? v.accent : `${h},${n(55, 90)}%,${n(35, 55)}%`;
    const white = keep('white') ? v.white : `${h},${n(10, 40)}%,${n(95, 98)}%`;
    const black = keep('black') ? v.black : `${h},${n(10, 40)}%,${n(5, 12)}%`;
    const t = fromColor(accent, n(0, FROM_COLOR.length - 1));
    if ((!testEnds || contrast(black, white) >= 7) && (!testAccent || contrast(accent, white) >= 3)) {
      return { white, lightAccent: keep('lightAccent') ? v.lightAccent : t.lightAccent, accent, darkAccent: keep('darkAccent') ? v.darkAccent : t.darkAccent, black };
    }
  }
  return null;
}

// The padlocks sit over each swatch's top right corner, out of the row's flow, so the swatches keep their places.
const LOCK = '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
const OPEN = '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>';
const icon = (d) => `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const locksHtml = (locks = []) => SWATCHES.map(([name, k], i) => {
  const on = locks.includes(k);
  return `<button type="button" class="ss-lock${on ? ' is-on' : ''}" data-pal-lock="${k}" aria-pressed="${on}" aria-label="Lock ${name}" title="${on ? 'Unlock' : 'Lock'} ${name}" style="left:${i * 53 + 31}px">${icon(on ? LOCK : OPEN)}</button>`;
}).join('');
export const allLocked = (locks = []) => SWATCHES.every(([, k]) => locks.includes(k));
export const toggleLock = (locks = [], k) => (locks.includes(k) ? locks.filter((x) => x !== k) : [...locks, k]);
