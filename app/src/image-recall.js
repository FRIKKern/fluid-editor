// Apply last edits in Edit image (ours, not read on the oracle): the Adjust sliders, the Filter and its Strength of the
// last picture saved from the editor. Crop, turn and flip belong to one picture and are not kept. Kept in this
// browser's storage when Save is pressed, never in the page; a storage that throws, or holds nothing usable, reads as none.
import { ADJUST } from './image-edit.js';
import { FILTERS } from './image-filters.js';
import { WARMTH_ROWS } from './image-warmth.js';
import { VIGNETTE_ROWS } from './image-vignette.js';

const KEY = 'fe.imageLastEdits';
const num = (v, min, max) => (Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : null);
// Only the keys that travel, each inside its range; anything off reads as null. Edits kept before Warmth, Tint, Vignette and Grain read them as 0.
export function pick(st) {
  if (!st || typeof st !== 'object' || !st.adjust || typeof st.adjust !== 'object') return null;
  const adjust = {};
  for (const [n, min, max] of ADJUST) { const v = num(st.adjust[n] ?? ([...WARMTH_ROWS, ...VIGNETTE_ROWS].some(([w]) => w === n) ? 0 : null), min, max); if (v === null) return null; adjust[n] = v; }
  const filter = st.filter && Object.hasOwn(FILTERS, st.filter) ? st.filter : null;
  const strength = num(st.strength, 0, 100);
  return strength === null ? null : { adjust, filter, strength };
}
export function keep(st, store = globalThis.localStorage) {
  const p = pick(st);
  if (p) try { store.setItem(KEY, JSON.stringify(p)); } catch { /* kept nowhere */ }
}
export function recalled(store = globalThis.localStorage) {
  try { return pick(JSON.parse(store.getItem(KEY) || 'null')); } catch { return null; }
}
