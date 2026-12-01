// Presets in Edit image's Adjust tab (ours, not read on the oracle): named sets of the Adjust values, the Filter and its
// Strength, kept in this browser, newest first, at most 20. Applying one leaves Crop and Markup alone and sets only the
// sliders that exist now: one missing from an older preset goes to 0. A stored list that is broken, or a storage that
// throws, reads as none. The menu beside Auto lives here too; the editor only draws it and makes Apply one undo step.
import { ADJUST } from './image-edit.js';
import { FILTERS } from './image-filters.js';

const KEY = 'fe.imagePresets', MAX = 20;
const clampTo = (v, min, max) => Math.max(min, Math.min(max, Math.round(v)));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// The part of the editor's state a preset keeps, under its name: no crop, turn, flip or marks.
export function presetOf(st, name) {
  const adjust = {};
  for (const [k, v] of Object.entries(st?.adjust || {})) if (Number.isFinite(v)) adjust[k] = Math.round(v);
  return { name: String(name), adjust, filter: typeof st?.filter === 'string' ? st.filter : null, strength: Number.isFinite(st?.strength) ? clampTo(st.strength, 0, 100) : 100 };
}
// The list with the preset first; one of the same name is replaced.
export const savePreset = (list, preset) => [preset, ...list.filter((p) => p.name !== preset.name)].slice(0, MAX);
// Sets the preset's values on st and gives it back: each slider there is now, inside its range, else 0.
export function applyPreset(st, preset) {
  const a = preset?.adjust || {};
  st.adjust = Object.fromEntries(ADJUST.map(([n, min, max]) => [n, Number.isFinite(a[n]) ? clampTo(a[n], min, max) : 0]));
  st.filter = preset?.filter && Object.hasOwn(FILTERS, preset.filter) ? preset.filter : null;
  st.strength = Number.isFinite(preset?.strength) ? clampTo(preset.strength, 0, 100) : 100;
  return st;
}
export function loadPresets(store = globalThis.localStorage) {
  try {
    const a = JSON.parse(store.getItem(KEY) || '[]');
    if (!Array.isArray(a)) return [];
    return a.filter((p) => p && typeof p === 'object' && typeof p.name === 'string' && p.name.trim() && p.adjust && typeof p.adjust === 'object').map((p) => presetOf(p, p.name)).slice(0, MAX);
  } catch { return []; }
}
const storePresets = (list, store) => { try { store.setItem(KEY, JSON.stringify(list)); } catch { /* kept for this visit only */ } };

// The menu's own state: open, the name form (at -1 for a new preset, else the row being renamed), the last Delete.
export const presetMenu = (store = globalThis.localStorage) => ({ open: false, form: null, gone: null, list: loadPresets(store), store });
const freeName = (list) => { let n = 1; while (list.some((p) => p.name === `Preset ${n}`)) n++; return `Preset ${n}`; };
// Save, or Replace when another preset already has the name.
export const submitLabel = (m, name) => (m.list.some((p, i) => p.name === name.trim() && i !== m.form?.at) ? 'Replace' : 'Save');
const formHtml = (m) => `<form class="ie-pform"><input type="text" name="name" aria-label="Preset name" maxlength="60" data-ie-preset-name data-ie-focus value="${esc(m.form.name)}"><button type="submit">${submitLabel(m, m.form.name)}</button><button type="button" data-ie-preset="close-form">Cancel</button></form>`;
export function presetsHtml(m) {
  const button = `<button type="button" class="ie-presets" data-ie-preset="menu" aria-haspopup="true" aria-expanded="${m.open}">Presets</button>`;
  if (!m.open) return button;
  const rows = m.list.map((p, i) => (m.form?.at === i ? formHtml(m) : `<div class="ie-prow"><button type="button" class="ie-papply" data-ie-preset="apply" data-at="${i}">${esc(p.name)}</button><button type="button" data-ie-preset="rename" data-at="${i}" aria-label="Rename ${esc(p.name)}">Rename</button><button type="button" data-ie-preset="delete" data-at="${i}" aria-label="Delete ${esc(p.name)}">Delete</button></div>`)).join('');
  const gone = m.gone ? `<div class="ie-pgone" role="status">Deleted ${esc(m.gone.p.name)}<button type="button" data-ie-preset="undo-delete">Undo</button></div>` : '';
  return `${button}<div class="ie-pmenu" role="group" aria-label="Presets"><button type="button" class="ie-pnew" data-ie-preset="new"${m.form ? '' : ' data-ie-focus'}>Save current as preset</button>`
    + (m.form?.at === -1 ? formHtml(m) : '') + (rows || '<p class="ie-pnone">No presets yet</p>') + gone + '</div>';
}
// A press in the menu. Gives the preset to apply, or null when only the menu changed. later(fn, ms) runs fn after a while.
export function pressPreset(m, d, later = setTimeout) {
  const at = Number(d.at), act = d.iePreset;
  if (act === 'menu') { m.open = !m.open; m.form = null; } else if (act === 'apply') { m.open = false; m.form = null; return m.list[at] || null; } else if (act === 'new') m.form = { at: -1, name: freeName(m.list) };
  else if (act === 'rename') m.form = { at, name: m.list[at].name };
  else if (act === 'close-form') m.form = null;
  else if (act === 'delete') {
    const g = { p: m.list[at], i: at };
    m.list = m.list.filter((_, i) => i !== at); m.form = null; m.gone = g; storePresets(m.list, m.store);
    later(() => { if (m.gone === g) { m.gone = null; m.onChange?.(); } }, 5000);
  } else if (act === 'undo-delete' && m.gone) {
    const { p, i } = m.gone, rest = m.list.filter((x) => x.name !== p.name);
    m.list = [...rest.slice(0, i), p, ...rest.slice(i)].slice(0, MAX); m.gone = null; storePresets(m.list, m.store);
  }
  return null;
}
// The name form's Save or Replace: a new preset from st, or the renamed row; another of that name goes.
export function submitPreset(m, name, st) {
  const n = name.trim().slice(0, 60);
  if (!n || !m.form) return;
  const at = m.form.at;
  m.list = at < 0 ? savePreset(m.list, presetOf(st, n)) : m.list.map((p, i) => (i === at ? { ...p, name: n } : p)).filter((p, i) => i === at || p.name !== n);
  m.form = null; storePresets(m.list, m.store);
}
