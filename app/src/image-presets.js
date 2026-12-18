// Presets in Edit image's Adjust tab (ours, not read on the oracle): named Adjust values with the Filter and its Strength,
// kept in this browser, newest first, at most 20. A press applies one as one undo step; crop, turn, flip and marks stay.
// A stored list that is broken, or a storage that throws, reads as none. Only values that exist now are applied.
import { ADJUST } from './image-edit.js';
import { FILTERS } from './image-filters.js';

const KEY = 'fe.imagePresets', MOST = 20;
const num = (v, min, max) => (Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : null);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// The part of the editor's state a preset keeps: the known Adjust values, the Filter and its Strength. No crop, no marks.
export function presetOf(st, name) {
  const adjust = {};
  for (const [n, min, max] of ADJUST) { const v = num(st?.adjust?.[n], min, max); if (v !== null) adjust[n] = v; }
  return { name: String(name).trim(), adjust, filter: typeof st?.filter === 'string' ? st.filter : null, strength: num(st?.strength, 0, 100) ?? 100 };
}
// A new list with the preset first; one of the same name is replaced. At most 20.
export const savePreset = (list, preset) => [preset, ...list.filter((p) => p.name !== preset.name)].slice(0, MOST);
// Set st's Adjust, Filter and Strength from the preset; a slider it does not name goes to 0, a filter gone to none.
export function applyPreset(st, preset) {
  for (const [n, min, max] of ADJUST) st.adjust[n] = num(preset?.adjust?.[n], min, max) ?? 0;
  st.filter = preset?.filter && Object.hasOwn(FILTERS, preset.filter) ? preset.filter : null;
  st.strength = num(preset?.strength, 0, 100) ?? 100;
  return st;
}
export function readPresets(store = globalThis.localStorage) {
  try {
    const got = JSON.parse(store.getItem(KEY) || '[]');
    if (!Array.isArray(got)) return [];
    return got.filter((p) => p && typeof p.name === 'string' && p.name.trim() && p.adjust && typeof p.adjust === 'object').map((p) => presetOf(p, p.name)).slice(0, MOST);
  } catch { return []; }
}
export function writePresets(list, store = globalThis.localStorage) {
  try { store.setItem(KEY, JSON.stringify(list.slice(0, MOST))); } catch { /* kept nowhere */ }
}
// The first of Preset n+1, Preset n+2... not in the list of n. Asking list.some for each number walked the whole list
// again for every name in use, so 20,000 presets named past the count took about 1.4 s. A plain Array of presets whose
// names are plain values (no getters, read here without calling any) is read once, up to the first missing preset, whose
// .name the walk would have read too: it throws there the same TypeError when no name before it is the one asked for.
// Any other list (no plain Array, its own or a changed some, a getter, a primitive preset) is asked as before. A Proxy
// preset cannot be told apart without running a trap: one whose get or has answers otherwise than its descriptors can
// name another preset here than before. readPresets gives plain JSON objects, so the app never passes one.
const SOME = Array.prototype.some;
const { getOwnPropertyDescriptor: own, getPrototypeOf: protoOf } = Object;
// The names before the first missing preset, and its index (-1: none), or null when a read could run a getter.
function plainNames(list) {
  if (!Array.isArray(list) || protoOf(list) !== Array.prototype || own(list, 'some') || own(Array.prototype, 'some')?.value !== SOME) return null;
  const names = new Set(), length = own(list, 'length').value;
  for (let k = 0; k < length; k++) {
    const slot = own(list, k);
    if (!slot) {
      if (k in list) return null; // an index read from the prototype chain
      continue;
    }
    if (!('value' in slot)) return null;
    const p = slot.value;
    if (p === null || p === undefined) return { names, stop: k };
    if (typeof p !== 'object' && typeof p !== 'function') return null;
    let field;
    for (let o = p; o && !field; o = protoOf(o)) field = own(o, 'name');
    if (field && !('value' in field)) return null;
    if (typeof field?.value === 'string') names.add(field.value);
  }
  return { names, stop: -1 };
}
export const nextName = (list) => {
  let i = list.length + 1;
  const read = plainNames(list);
  if (!read) {
    while (list.some((p) => p.name === `Preset ${i}`)) i++;
    return `Preset ${i}`;
  }
  while (read.names.has(`Preset ${i}`)) i++;
  if (read.stop < 0) return `Preset ${i}`;
  const p = list[read.stop];
  return p.name; // the old walk's p.name: the same TypeError, in its words, in every browser
};

// The Presets menu under its button in the panel. current() gives the editor's state; apply(preset) makes the undo step.
// Gives back close(), which is true when a menu was open.
export function openPresets({ button, current, apply, store = globalThis.localStorage }) {
  const host = button.parentElement, menu = document.createElement('div');
  menu.className = 'ie-pmenu'; menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Presets');
  let list = readPresets(store), form = null, gone = null, timer = 0;
  // form: { kind: 'save' | 'rename', from: the old name on rename, value, clash: a name in use asked about }
  const formHtml = () => `<form class="ie-pform"><input type="text" aria-label="Preset name" maxlength="40" value="${esc(form.value)}">`
    + (form.clash ? `<p role="alert">“${esc(form.clash)}” is in use.</p><button type="submit" data-ip="replace">Replace</button>` : `<button type="submit" data-ip="ok">${form.kind === 'save' ? 'Save' : 'Rename'}</button>`)
    + '<button type="button" data-ip="back">Cancel</button></form>';
  function draw() {
    const rows = list.map((p, i) => (form?.kind === 'rename' && form.from === p.name ? formHtml()
      : `<div class="ie-prow"><button type="button" class="ie-pname" data-ip="apply" data-i="${i}">${esc(p.name)}</button><button type="button" data-ip="rename" data-i="${i}" aria-label="Rename ${esc(p.name)}">Rename</button><button type="button" data-ip="delete" data-i="${i}" aria-label="Delete ${esc(p.name)}">Delete</button></div>`)).join('');
    menu.innerHTML = (form?.kind === 'save' ? formHtml() : '<button type="button" class="ie-psave" data-ip="save">Save current as preset</button>')
      + (rows || '<p class="ie-pnone">No presets yet</p>')
      + (gone ? `<div class="ie-pundo" role="status">Deleted “${esc(gone.p.name)}”<button type="button" data-ip="undo">Undo</button></div>` : '');
    const input = menu.querySelector('input');
    if (input) { input.focus({ preventScroll: true }); input.select(); }
  }
  const put = (next) => { list = next; writePresets(list, store); };
  function commit(replace) {
    const name = menu.querySelector('input').value.trim();
    if (!name) return;
    const taken = list.some((p) => p.name === name && p.name !== form.from);
    if (taken && !(replace && form.clash === name)) { form = { ...form, value: name, clash: name }; draw(); return; }
    if (form.kind === 'save') put(savePreset(list, presetOf(current(), name)));
    else put(list.filter((p) => p.name !== name || p.name === form.from).map((p) => (p.name === form.from ? { ...p, name } : p)));
    form = null; draw();
    menu.querySelector('.ie-psave').focus({ preventScroll: true });
  }
  menu.addEventListener('submit', (e) => { e.preventDefault(); commit(!!menu.querySelector('[data-ip="replace"]')); });
  menu.addEventListener('input', (e) => { if (form?.clash && e.target.value.trim() !== form.clash) { form = { ...form, value: e.target.value, clash: null }; const at = e.target.selectionStart; draw(); const i = menu.querySelector('input'); i.setSelectionRange(at, at); } });
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ip]');
    if (!b || b.type === 'submit') return;
    const k = b.dataset.ip, p = list[Number(b.dataset.i)];
    if (k === 'apply' && p) { close(); apply(p); return; }
    if (k === 'save') { form = { kind: 'save', value: nextName(list) }; draw(); return; }
    if (k === 'rename' && p) { form = { kind: 'rename', from: p.name, value: p.name }; draw(); return; }
    if (k === 'back') { form = null; draw(); menu.querySelector('.ie-psave').focus({ preventScroll: true }); return; }
    if (k === 'delete' && p) {
      clearTimeout(timer);
      gone = { p, at: Number(b.dataset.i) };
      put(list.filter((q) => q !== p));
      timer = setTimeout(() => { gone = null; if (menu.isConnected) draw(); }, 5000);
      draw(); menu.querySelector('[data-ip="undo"]')?.focus({ preventScroll: true });
      return;
    }
    if (k === 'undo' && gone) { clearTimeout(timer); const n = [...list]; n.splice(gone.at, 0, gone.p); put(n.filter((q, i) => i === gone.at || q.name !== gone.p.name).slice(0, MOST)); gone = null; draw(); }
  });
  // A press outside the menu and its button closes it.
  const away = (e) => { if (!menu.contains(e.target) && !button.contains(e.target)) close(); };
  // The panel's redraw may have taken the menu away already: the listener goes all the same.
  function close() {
    clearTimeout(timer); document.removeEventListener('pointerdown', away, true);
    if (!menu.isConnected) return false;
    menu.remove(); button.setAttribute('aria-expanded', 'false');
    return true;
  }
  host.append(menu); button.setAttribute('aria-expanded', 'true');
  document.addEventListener('pointerdown', away, true);
  draw();
  if (!form) (menu.querySelector('.ie-pname') || menu.querySelector('.ie-psave')).focus({ preventScroll: true });
  return close;
}
