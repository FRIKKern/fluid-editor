// Spacing presets (ours): Site Styles' Spacing view shows three tiles that set Page Width (Max) and Site Margin together,
// one undo step (editor.js). Narrow reads well, Standard is the defaults, Wide shows pictures. The tile matching the
// current values is pressed; a hand-set pair matches none. One Tab stop, arrows move between the tiles, Enter picks.
// Only the desktop margin is set: phones keep their own margin.
import { SPACE_DEFAULTS } from './site-style-packs.js';

export const SPACING_PRESETS = [
  { name: 'Narrow', width: 1000, margin: 6 },
  { name: 'Standard', width: SPACE_DEFAULTS.width, margin: SPACE_DEFAULTS.margin },
  { name: 'Wide', width: 2400, margin: 2 },
];

// The pair a preset sets, or null for a name that is not one.
export function presetValues(name) {
  const p = SPACING_PRESETS.find((x) => x.name === name);
  return p ? { width: p.width, margin: p.margin } : null;
}

// The preset the site's space matches (unset values are the defaults), or null.
export function presetOf(space) {
  const w = Number(space?.width ?? SPACE_DEFAULTS.width), m = Number(space?.margin ?? SPACE_DEFAULTS.margin);
  return SPACING_PRESETS.find((p) => p.width === w && p.margin === m)?.name ?? null;
}

// The tile row. The pressed tile holds the Tab stop; with none pressed the first does.
export function presetTilesHtml(space) {
  const on = presetOf(space), stop = on ?? SPACING_PRESETS[0].name;
  const tile = (p) => `<button type="button" class="ss-preset${p.name === on ? ' is-on' : ''}" data-ss-preset="${p.name}" aria-pressed="${p.name === on}" tabindex="${p.name === stop ? 0 : -1}" title="${p.width}px page, ${p.margin}vw margin">${p.name}</button>`;
  return `<div class="ss-group ss-group-presets">Page presets</div><div class="ss-presets" role="group" aria-label="Page presets">${SPACING_PRESETS.map(tile).join('')}</div>`;
}

// Arrow keys on a tile move the focus (and the Tab stop) to the next or previous tile, wrapping. True when handled.
export function presetArrowKey(e) {
  const t = e.target.closest?.('[data-ss-preset]'), step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!t || !step) return false;
  const all = [...t.parentElement.querySelectorAll('[data-ss-preset]')], next = all[(all.indexOf(t) + step + all.length) % all.length];
  for (const b of all) b.tabIndex = b === next ? 0 : -1;
  next.focus();
  e.preventDefault();
  return true;
}
