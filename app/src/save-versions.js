// Earlier saves (ours, not read on the oracle): each Save also keeps the saved page with its time in a short list for that
// page in this browser, under the page's own key with ':saves' (keyFor, model-key.js), the SAVES_KEPT newest first; on a full
// store the oldest go first. A right press on Save, or Shift+F10 or the menu key on it, lists them newest first, each named by
// its time and size ('Today 14:32, 6 sections'). A pick hands that page to restore(model, at), which puts it on the canvas as
// one undo step; nothing is written until Save. The keys are the Undo history menu's (step-labels.js).
// Each row also says what differs from the page now ('2 sections, 5 blocks changed'). A row pointed at, or reached with the
// arrow keys, draws that page on the canvas (preview(model)) under a banner 'Showing the save of 14:32'; leaving the row,
// Escape or closing the menu draws the page as it is again (unpreview()), no undo step and the selection kept.
// A save can be named (F2 on its row) and pinned (the row's pin button): save-pins.js. Its Download button, or Shift+Enter on
// the row, hands its time to download(at) (save-download.js); pointing at the button previews that save as the row does.
import { changedParts } from './undo-reveal.js';
import { trimSaves, dropOrder, cleanName, saveRowHtml, renameRow } from './save-pins.js';
export const SAVES_KEPT = 10;
const savesKey = (key) => `${key}:saves`;
function readSaves(key) {
  try { const list = JSON.parse(localStorage.getItem(savesKey(key)) || '[]'); return Array.isArray(list) ? list.filter((v) => Number.isFinite(v?.at) && v.model?.sections) : []; } catch { return []; }
}
// Writes the list, dropping the oldest unpinned, then the oldest pinned, until it fits; false when nothing could be kept.
function writeSaves(key, list) {
  const rows = list.map(rowOf), order = dropOrder(list);
  for (let n = 0; n < rows.length; n++) {
    const gone = new Set(order.slice(0, n));
    try { localStorage.setItem(savesKey(key), `[${rows.filter((r, k) => !gone.has(k)).join(',')}]`); return true; } catch {}
  }
  try { localStorage.removeItem(savesKey(key)); } catch {}
  return false;
}
const rowOf = (v) => `{"at":${v.at}${cleanName(v.name) ? `,"name":${JSON.stringify(cleanName(v.name))}` : ''}${v.pin ? ',"pin":true' : ''},"model":${typeof v.model === 'string' ? v.model : JSON.stringify(v.model)}}`;

// After a Save: the saved page goes on top of the list. The same page as the newest save only takes the new time (its
// name and pin kept). Past SAVES_KEPT the oldest unpinned go (trimSaves).
export function keepVersion(key, modelJson, at = Date.now()) {
  const list = readSaves(key), same = list[0] && JSON.stringify(list[0].model) === modelJson ? list.shift() : null;
  writeSaves(key, trimSaves([{ at, model: modelJson, name: same?.name, pin: same?.pin }, ...list], SAVES_KEPT));
}
// Names or pins the kept save of time `at` ({ name } or { pin }); the page is not touched. False when it is gone.
export function markSave(key, at, change) {
  const list = readSaves(key), v = list.find((x) => x.at === at);
  if (!v) return false;
  Object.assign(v, change);
  return writeSaves(key, list);
}
// Save found the store full: the oldest unpinned kept save goes to make room, a pinned one last. False when none is left.
export function dropOldestVersion(key) {
  const list = readSaves(key);
  if (!list.length) return false;
  list.splice(dropOrder(list)[0], 1);
  if (list.length) writeSaves(key, list); else { try { localStorage.removeItem(savesKey(key)); } catch {} }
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

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
// What differs between a kept save and the page now, both ways: a section or block only on one side counts too.
export function changesOf(saved, now) {
  if (JSON.stringify(saved) === JSON.stringify(now)) return 'Same as the page';
  const a = changedParts(saved, now), b = changedParts(now, saved);
  const sections = new Set([...a.sids, ...b.sids]).size, blocks = new Set([...a.bids, ...b.bids]).size;
  const parts = [sections && plural(sections, 'section'), blocks && plural(blocks, 'block')].filter(Boolean);
  return parts.length ? `${parts.join(', ')} changed` : 'Page details changed';
}

const DOWNLOAD = (k) => `<button type="button" class="cm-item save-download" tabindex="-1" data-save="${k}" data-download="${k}" aria-label="Download this save" aria-keyshortcuts="Shift+Enter" title="Download as a page file" style="flex:none;width:32px;height:auto;justify-content:center;padding:0;color:#6b6b6b"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v7M3 5.5 6 8.5 9 5.5M1.5 10.5h9" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>`;
// off(): no menu (Preview, a text edit open). No save kept: none. A disabled Save (nothing to save) still opens it.
export function savesMenu({ button, key, off, restore, current, preview, unpreview, canvas, download }) {
  const menu = document.createElement('div');
  Object.assign(menu, { className: 'cm-menu', id: 'save-versions', hidden: true });
  menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Earlier saves');
  menu.style.cssText = 'position:fixed;width:auto;min-width:174px;max-width:320px;z-index:30';
  const banner = document.createElement('div');
  Object.assign(banner, { id: 'save-preview-banner', hidden: true });
  banner.setAttribute('role', 'status');
  banner.style.cssText = 'position:fixed;z-index:29;transform:translateX(-50%);padding:6px 12px;border-radius:4px;background:rgba(14,14,14,.86);color:#fff;font:12px/1.2 "Helvetica Neue",Helvetica,Arial,sans-serif;pointer-events:none;white-space:nowrap';
  document.body.append(menu, banner);
  let shown = [], showing = null, redrawing = false;
  const rows = () => [...menu.querySelectorAll('[role="menuitem"]')];
  // The page as it is back on the canvas; nothing in the model moved.
  const hide = () => { if (showing == null) return; showing = null; banner.hidden = true; unpreview?.(); };
  const show = (row) => {
    const k = row ? Number(row.dataset.save) : null, v = shown[k];
    if (!v || !preview) { hide(); return; }
    if (showing === k) return;
    showing = k; preview(v.model);
    banner.textContent = `Showing the save of ${clockOf(v.at)}`; banner.hidden = false;
    const r = (canvas || document.body).getBoundingClientRect();
    banner.style.left = `${Math.round(r.left + r.width / 2)}px`; banner.style.top = `${Math.round(Math.max(r.top, 0) + 10)}px`;
  };
  const close = (back) => { if (menu.hidden) return; hide(); menu.hidden = true; if (back) button.focus(); };
  const draw = () => {
    const now = current?.();
    menu.innerHTML = shown.map((v, k) => saveRowHtml(v, k, saveName(v.at, v.model.sections.length), now ? changesOf(v.model, now) : '').replace(/<\/div>$/, download ? `${DOWNLOAD(k)}</div>` : '</div>')).join('');
  };
  // A name or pin changed: the list is read again and the row of that save keeps the focus; the menu stays open.
  const mark = (v, change, back = true) => {
    if (!markSave(key, v.at, change)) return;
    redrawing = back; shown = readSaves(key); draw();
    if (back) rows()[Math.max(0, shown.findIndex((x) => x.at === v.at))]?.focus();
    redrawing = false;
  };
  const open = () => {
    if (off()) return;
    shown = readSaves(key);
    if (!shown.length) return;
    draw();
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
  menu.addEventListener('click', (e) => {
    const pin = e.target.closest('[data-pin]'), v = pin && shown[Number(pin.dataset.pin)];
    if (v) { mark(v, { pin: !v.pin }); return; }
    const dl = e.target.closest('[data-download]'); if (dl) { const d = shown[Number(dl.dataset.download)]; if (d) download?.(d.at); return; }
    const row = e.target.closest('[role="menuitem"]'); if (row) pick(row);
  });
  menu.addEventListener('keydown', (e) => {
    const list = rows(), at = list.indexOf(document.activeElement);
    const go = (row) => { row?.focus(); show(row); };
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') go(list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]);
    else if (e.key === 'Home' || e.key === 'End') go(e.key === 'Home' ? list[0] : list.at(-1));
    else if (e.key === 'Enter' && e.shiftKey) { const v = list[at] && shown[Number(list[at].dataset.save)]; if (v && download) download(v.at); }
    else if (e.key === 'Enter' || e.key === ' ') { if (list[at]) pick(list[at]); }
    else if (e.key === 'F2') { const v = list[at] && shown[Number(list[at].dataset.save)]; if (v) { hide(); renameRow(list[at], v.name, (name, back) => { if (name != null && name !== cleanName(v.name)) mark(v, { name }, back); }); } }
    else if (e.key === 'Escape' || e.key === 'Tab') close(true);
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  menu.addEventListener('mouseover', (e) => { const row = e.target.closest('[data-save]'); if (row) show(row); });
  menu.addEventListener('mouseout', (e) => { const to = e.relatedTarget?.closest?.('[data-save]'); if (!to || !menu.contains(to)) hide(); });
  menu.addEventListener('focusout', (e) => { if (!redrawing && !menu.contains(e.relatedTarget)) close(false); });
  return { menu, close: () => close(false) };
}
