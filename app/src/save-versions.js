// Earlier saves (ours, not read on the oracle): each Save also keeps the saved page with its time in a short list for that
// page in this browser, under the page's own key with ':saves' (keyFor, model-key.js), the SAVES_KEPT newest first; on a full
// store the oldest go first. A right press on Save, or Shift+F10 or the menu key on it, lists them newest first, each named by
// its time and size ('Today 14:32, 6 sections'). A pick hands that page to restore(model, at), which puts it on the canvas as
// one undo step; nothing is written until Save. The keys are the Undo history menu's (step-labels.js).
export const SAVES_KEPT = 10;
const savesKey = (key) => `${key}:saves`;
function readSaves(key) {
  try { const list = JSON.parse(localStorage.getItem(savesKey(key)) || '[]'); return Array.isArray(list) ? list.filter((v) => Number.isFinite(v?.at) && v.model?.sections) : []; } catch { return []; }
}
// Writes the list, dropping the oldest until it fits; false when nothing could be kept.
function writeSaves(key, rows) {
  for (let n = rows.length; n > 0; n--) {
    try { localStorage.setItem(savesKey(key), `[${rows.slice(0, n).join(',')}]`); return true; } catch {}
  }
  try { localStorage.removeItem(savesKey(key)); } catch {}
  return false;
}
const rowOf = (v) => `{"at":${v.at},"model":${typeof v.model === 'string' ? v.model : JSON.stringify(v.model)}}`;

// After a Save: the saved page goes on top of the list. The same page as the newest save only takes the new time.
export function keepVersion(key, modelJson, at = Date.now()) {
  const list = readSaves(key);
  if (list[0] && JSON.stringify(list[0].model) === modelJson) list.shift();
  writeSaves(key, [rowOf({ at, model: modelJson }), ...list.slice(0, SAVES_KEPT - 1).map(rowOf)]);
}
// Save found the store full: the oldest kept save goes to make room. False when none is left.
export function dropOldestVersion(key) {
  const list = readSaves(key);
  if (!list.length) return false;
  list.pop();
  if (list.length) writeSaves(key, list.map(rowOf)); else { try { localStorage.removeItem(savesKey(key)); } catch {} }
  return true;
}

const two = (n) => String(n).padStart(2, '0');
export const clockOf = (at) => { const d = new Date(at); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
export function saveName(at, sections, now = Date.now()) {
  const d = new Date(at), today = new Date(now); today.setHours(0, 0, 0, 0);
  const days = Math.round((today - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  const day = days === 0 ? 'Today' : days === 1 ? 'Yesterday' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${day} ${clockOf(at)}, ${sections} section${sections === 1 ? '' : 's'}`;
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// off(): no menu (Preview, a text edit open). No save kept: none. A disabled Save (nothing to save) still opens it.
export function savesMenu({ button, key, off, restore }) {
  const menu = document.createElement('div');
  Object.assign(menu, { className: 'cm-menu', id: 'save-versions', hidden: true });
  menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Earlier saves');
  menu.style.cssText = 'position:fixed;width:auto;min-width:174px;max-width:320px;z-index:30';
  document.body.append(menu);
  let shown = [];
  const rows = () => [...menu.querySelectorAll('[role="menuitem"]')];
  const close = (back) => { if (menu.hidden) return; menu.hidden = true; if (back) button.focus(); };
  const open = () => {
    if (off()) return;
    shown = readSaves(key);
    if (!shown.length) return;
    menu.innerHTML = shown.map((v, k) => { const name = saveName(v.at, v.model.sections.length); return `<button type="button" class="cm-item" role="menuitem" tabindex="-1" data-save="${k}" title="${esc(name)}"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(name)}</span></button>`; }).join('');
    menu.hidden = false;
    const r = button.getBoundingClientRect();
    menu.style.left = `${Math.round(Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)))}px`; menu.style.top = `${Math.round(r.bottom + 4)}px`;
    rows()[0].focus();
  };
  const pick = (row) => { const v = shown[Number(row.dataset.save)]; close(false); if (v) restore(v.model, v.at); button.focus(); };
  button.addEventListener('contextmenu', (e) => { e.preventDefault(); open(); });
  button.addEventListener('keydown', (e) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey)) return;
    e.preventDefault(); e.stopPropagation(); open();
  });
  menu.addEventListener('mousedown', (e) => e.preventDefault()); // the focus stays on the row, so the menu stays open
  menu.addEventListener('click', (e) => { const row = e.target.closest('[role="menuitem"]'); if (row) pick(row); });
  menu.addEventListener('keydown', (e) => {
    const list = rows(), at = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
    else if (e.key === 'Home' || e.key === 'End') (e.key === 'Home' ? list[0] : list.at(-1))?.focus();
    else if (e.key === 'Enter' || e.key === ' ') { if (list[at]) pick(list[at]); }
    else if (e.key === 'Escape' || e.key === 'Tab') close(true);
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget)) close(false); });
  return { menu, close: () => close(false) };
}
