// Presets in Edit image (ours, not read on the oracle): named sets of the Adjust values, the Filter and its Strength,
// kept in this browser's storage, newest first, at most 20. A press on one applies it as one undo step; crop, turn,
// flip and Markup stay. A stored list that is broken, or a storage that throws, reads as none.
import { ADJUST } from './image-edit.js';
import { FILTERS } from './image-filters.js';

const KEY = 'fe.imagePresets', MOST = 20, UNDO_MS = 6000;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (v, min, max) => (Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : null);

// The part of the editor's state a preset keeps: the Adjust values, Filter and Strength; never the crop or the marks.
export function presetOf(st, name) {
  const adjust = {};
  for (const [k, v] of Object.entries(st?.adjust || {})) if (Number.isFinite(v)) adjust[k] = v;
  return { name: String(name).trim(), adjust, filter: st?.filter || null, strength: Number.isFinite(st?.strength) ? st.strength : 100 };
}
// Newest first: a preset with a name already used takes the old one's place at the top.
export const savePreset = (list, preset) => [preset, ...(Array.isArray(list) ? list : []).filter((p) => p.name !== preset.name)].slice(0, MOST);
// A rename keeps the row where it is; another preset with the new name goes.
export const renamePreset = (list, from, to) => list.filter((p) => p.name !== to || p.name === from).map((p) => (p.name === from ? { ...p, name: to } : p));
// Only the sliders there are now: one the preset does not know is 0, one it knows that is gone is left out.
export function applyPreset(st, p) {
  const a = p?.adjust && typeof p.adjust === 'object' ? p.adjust : {};
  st.adjust = Object.fromEntries(ADJUST.map(([n, min, max]) => [n, num(a[n], min, max) ?? 0]));
  st.filter = typeof p?.filter === 'string' && Object.hasOwn(FILTERS, p.filter) ? p.filter : null;
  st.strength = num(p?.strength, 0, 100) ?? 100;
  return st;
}
export function readPresets(store = globalThis.localStorage) {
  try {
    const got = JSON.parse(store.getItem(KEY) || '[]');
    if (!Array.isArray(got)) return [];
    const ok = got.filter((p) => p && typeof p.name === 'string' && p.name.trim() && p.adjust && typeof p.adjust === 'object');
    return ok.filter((p, i) => ok.findIndex((q) => q.name === p.name) === i).slice(0, MOST);
  } catch { return []; }
}
function writePresets(list, store) { try { store.setItem(KEY, JSON.stringify(list)); } catch { /* kept nowhere */ } }
export function nextName(list) { for (let i = 1; ; i++) if (!list.some((p) => p.name === `Preset ${i}`)) return `Preset ${i}`; }

// The Presets menu beside Auto. root: the editor; state(): its state; apply(p): one undo step that applies p and
// redraws; redraw(): draws the panel again (which calls html()).
export function presetMenu({ root, state, apply, redraw, store = globalThis.localStorage }) {
  const m = { open: false, ask: null, gone: null };
  let list = readPresets(store), timer = 0;
  const keep = (next) => { list = next; writePresets(list, store); };
  const focus = (sel) => root.querySelector(sel)?.focus({ preventScroll: true });
  const nameBox = () => root.querySelector('[data-ie-pm-name]');
  const focusName = () => { const i = nameBox(); i?.focus(); i?.select(); };
  function html() {
    if (m.ask && nameBox()) m.ask.value = nameBox().value; // a redraw keeps what is typed
    const btn = `<button type="button" class="ie-presets" data-ie="presets" aria-haspopup="true" aria-expanded="${m.open}" aria-controls="ie-pm">Presets</button>`;
    if (!m.open) return btn;
    const a = m.ask, b = (act, words, more = '') => `<button type="button" data-ie-pm="${act}"${more}>${words}</button>`;
    const ask = a && `<div class="ie-pm-ask"><label for="ie-pm-name">${a.from === null ? 'Preset name' : 'Rename preset'}</label><input type="text" id="ie-pm-name" data-ie-pm-name maxlength="40" value="${esc(a.value)}">`
      + (a.replace ? `<p role="alert">A preset named ${esc(a.replace)} exists.</p>` : '') + `<div>${b('cancel', 'Cancel')}${b('ok', a.replace ? 'Replace' : 'Save')}</div></div>`;
    const rows = list.length ? list.map((p, i) => `<div class="ie-pm-row">${b('apply', esc(p.name), ` class="ie-pm-name" data-i="${i}"`)}${b('rename', 'Rename', ` class="ie-pm-act" data-i="${i}" aria-label="Rename ${esc(p.name)}"`)}${b('delete', 'Delete', ` class="ie-pm-act" data-i="${i}" aria-label="Delete ${esc(p.name)}"`)}</div>`).join('') : '<p class="ie-pm-none">No presets yet</p>';
    const gone = m.gone ? `<div class="ie-pm-gone" role="status">Deleted ${esc(m.gone.p.name)} ${b('undo', 'Undo')}</div>` : '';
    return `${btn}<div class="ie-pm" id="ie-pm" role="group" aria-label="Presets">${ask || b('new', 'Save current as preset', ' class="ie-pm-new"')}${gone}<div class="ie-pm-list">${rows}</div></div>`;
  }
  function ok() {
    const v = (nameBox()?.value ?? m.ask.value).trim();
    if (!v) { focusName(); return; }
    if (list.some((q) => q.name === v && q.name !== m.ask.from) && m.ask.replace !== v) { m.ask.value = v; m.ask.replace = v; redraw(); focusName(); return; }
    keep(m.ask.from === null ? savePreset(list, presetOf(state(), v)) : renamePreset(list, m.ask.from, v));
    m.ask = null; redraw(); focus(`[data-ie-pm="apply"][data-i="${list.findIndex((p) => p.name === v)}"]`);
  }
  // A press on the menu's buttons; true when it was one.
  function press(t) {
    const d = t.dataset, a = d.iePm, p = list[Number(d.i)];
    if (d.ie === 'presets') { m.open = !m.open; m.ask = null; redraw(); focus(m.open ? '[data-ie-pm]' : '[data-ie="presets"]'); return true; }
    if (!a) return false;
    if (a === 'new' || (a === 'rename' && p)) { m.ask = { from: p && a === 'rename' ? p.name : null, value: a === 'new' ? nextName(list) : p.name, replace: null }; redraw(); focusName(); }
    else if (a === 'cancel') { m.ask = null; redraw(); focus('[data-ie-pm="new"]'); }
    else if (a === 'ok' && m.ask) ok();
    else if (a === 'apply' && p) { m.open = false; m.ask = null; apply(p); focus('[data-ie="presets"]'); }
    else if (a === 'delete' && p) {
      keep(list.filter((q) => q !== p)); m.gone = { p, i: Number(d.i) };
      clearTimeout(timer); timer = setTimeout(() => { m.gone = null; if (root.isConnected) redraw(); }, UNDO_MS);
      redraw(); focus('[data-ie-pm="undo"]');
    } else if (a === 'undo' && m.gone) {
      const { p: back, i } = m.gone, rest = list.filter((q) => q.name !== back.name);
      keep([...rest.slice(0, i), back, ...rest.slice(i)].slice(0, MOST)); m.gone = null; clearTimeout(timer);
      redraw(); focus(`[data-ie-pm="apply"][data-i="${list.indexOf(back)}"]`);
    }
    return true;
  }
  // Escape closes the name box, then the menu; Enter in the name box is Save. True when the key was the menu's.
  function key(e) {
    if (!m.open) return false;
    if (e.key === 'Escape') { e.preventDefault(); if (m.ask) { m.ask = null; redraw(); focus('[data-ie-pm="new"]'); } else { m.open = false; redraw(); focus('[data-ie="presets"]'); } return true; }
    if (e.key === 'Enter' && e.target === nameBox()) { e.preventDefault(); ok(); return true; }
    return false;
  }
  return { html, press, key };
}
