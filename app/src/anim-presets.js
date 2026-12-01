// Saved presets (ours, not read on the oracle): an Animation row kept under a name of your own, by trigger, and shown in
// that trigger's picker as a Saved group after its six tiles. Kept in browser storage under its own key, never in the page
// model, so they reach every page edited in this browser; a storage that throws reads as none, as Recently Used fonts do.
import { triggerName } from './animations.js';

const KEY = 'fe-anim-presets';
const read = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
};
const write = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} };
const ok = (p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.row && typeof p.row === 'object';

export const savedPresets = {
  list(trigger) { const l = read()[trigger]; return Array.isArray(l) ? l.filter(ok) : []; },
  find(trigger, id) { return savedPresets.list(trigger).find((p) => p.id === id) || null; },
  // The name it offers: the trigger's name and the first number no saved preset of it has.
  nextName(trigger) {
    const names = new Set(savedPresets.list(trigger).map((p) => p.name));
    let n = 1;
    while (names.has(`${triggerName(trigger)} ${n}`)) n++;
    return `${triggerName(trigger)} ${n}`;
  },
  // The row's values, minus its off switch, its phone values and which preset it came from.
  add(trigger, name, row) {
    const { off: _o, phone: _p, preset: _s, ...v } = row;
    const id = `saved-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const all = read();
    all[trigger] = [...savedPresets.list(trigger), { id, name, row: JSON.parse(JSON.stringify({ ...v, trigger })) }];
    write(all);
    return id;
  },
  remove(trigger, id) {
    const all = read();
    all[trigger] = savedPresets.list(trigger).filter((p) => p.id !== id);
    if (!all[trigger].length) delete all[trigger];
    write(all);
  },
};
// A new row from a saved preset: its values, on its own (no preset of the six).
export function fromSaved(trigger, p) { return { ...JSON.parse(JSON.stringify(p.row)), trigger, preset: 'custom' }; }
