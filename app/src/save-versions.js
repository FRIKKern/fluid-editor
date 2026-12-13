// Earlier saves (ours, not read on the oracle): each Save also keeps the saved page with its time in a short list for that
// page in this browser, under the page's own key with ':saves' (keyFor, model-key.js), the SAVES_KEPT newest first; on a full
// store the oldest go first. A right press on Save, or Shift+F10 or the menu key on it, lists them newest first, each named by
// its time and size ('Today 14:32, 6 sections'). A pick hands that page to restore(model, at), which puts it on the canvas as
// one undo step; nothing is written until Save. The keys are the Undo history menu's (step-labels.js).
// Each row also says what differs from the page now ('2 sections, 5 blocks changed'). A row pointed at, or reached with the
// arrow keys, draws that page on the canvas (preview(model)) under a banner 'Showing the save of 14:32'; leaving the row,
// Escape or closing the menu draws the page as it is again (unpreview()), no undo step and the selection kept.
// A save can be named (F2 on its row) and pinned (the row's pin button): save-pins.js. Its Download button, or Shift+Enter on
// the row, writes that save as a page file and told(text) says so: save-download.js.
// By keys once the page is saved (scout 17): Save is then disabled and no Tab stop, so Find an action's 'Earlier saves'
// opens the list too (a hidden #save-earlier the box presses), greyed there while no save is kept. Escape, Tab or a pick
// gives the focus back to Save, or, while Save is off, to what had it before the list opened, else the bar's next button
// (Exit): never to the body.
import { changedParts } from './undo-reveal.js';
import { readSaves, saveId, savesKey, trimSaves, dropOrder, cleanName, saveRowHtml, renameRow } from './save-pins.js';
import { downloadButtonHtml, downloadVersion } from './save-download.js';
export const SAVES_KEPT = 10;
// When keeping a new save, try dropping the oldest unpinned rows, then pinned rows, until the list fits.
function writeSaves(key, list, order = []) {
  const rows = list.map(rowOf), gone = new Set();
  for (let n = 0; n < rows.length && n <= order.length; n++) {
    try { localStorage.setItem(savesKey(key), `[${rows.filter((r, k) => !gone.has(k)).join(',')}]`); return true; } catch {}
    gone.add(order[n]);
  }
  return false;
}
const rowOf = (v) => `{"at":${v.at}${typeof v.id === 'string' ? `,"id":${JSON.stringify(v.id)}` : ''}`
  + `${cleanName(v.name) ? `,"name":${JSON.stringify(cleanName(v.name))}` : ''}${v.pin ? ',"pin":true' : ''},"model":${typeof v.model === 'string' ? v.model : JSON.stringify(v.model)}}`;

// After a Save: the saved page goes on top of the list. The same page as the newest save only takes the new time (its
// name and pin kept). Past SAVES_KEPT the oldest unpinned go (trimSaves).
export function keepVersion(key, modelJson, at = Date.now()) {
  const list = readSaves(key), same = list[0] && JSON.stringify(list[0].model) === modelJson ? list.shift() : null;
  const id = same?.at === at ? same.id : saveId(at, list);
  const kept = trimSaves([{ at, id, model: modelJson, name: same?.name, pin: same?.pin }, ...list], SAVES_KEPT);
  writeSaves(key, kept, dropOrder(kept));
}
// Names or pins the kept save ({ name } or { pin }); the page is not touched. False when it is gone or the write fails.
export function markSave(key, id, change) {
  const list = readSaves(key), v = list.find((x) => x.id === id);
  if (!v) return false;
  Object.assign(v, change);
  return writeSaves(key, list);
}
// Save found the store full: the oldest unpinned kept save goes to make room, a pinned one last. False when none is left.
export function dropOldestVersion(key) {
  const list = readSaves(key);
  if (!list.length) return false;
  list.splice(dropOrder(list)[0], 1);
  if (list.length) return writeSaves(key, list);
  try { localStorage.removeItem(savesKey(key)); return true; } catch { return false; }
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
  const sections = new Set(), blocks = new Set();
  for (const [before, after] of [[saved.sections, now.sections], [saved.footer ?? [], now.footer ?? []]]) {
    for (const [from, to] of [[before, after], [after, before]]) {
      const { sids, bids } = changedParts({ sections: from }, { sections: to });
      for (const id of sids) sections.add(id);
      for (const id of bids) blocks.add(id);
    }
    const oldIds = new Set(before.map((s) => s.id)), newIds = new Set(after.map((s) => s.id));
    const oldOrder = before.filter((s) => newIds.has(s.id)), newOrder = after.filter((s) => oldIds.has(s.id));
    newOrder.forEach((s, i) => { if (s.id !== oldOrder[i]?.id) sections.add(s.id); });
  }
  const parts = [sections.size && plural(sections.size, 'section'), blocks.size && plural(blocks.size, 'block')].filter(Boolean);
  return parts.length ? `${parts.join(', ')} changed` : 'Page details changed';
}

// off(): no menu (Preview, a text edit open). No save kept: none. A disabled Save (nothing to save) still opens it.
// The menu ends 8 px above the window's foot and scrolls on its own (a short window: 1440 at 200 % zoom stands 720×450, the
// SAVES_KEPT rows 432 tall); a row reached with the keys is scrolled into view (focusRow), its inset ring whole (editor-shell.css).
export function savesMenu({ button, key, off, restore, current, preview, unpreview, canvas, told }) {
  const menu = document.createElement('div');
  Object.assign(menu, { className: 'cm-menu', id: 'save-versions', hidden: true });
  menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Earlier saves');
  menu.style.cssText = 'position:fixed;width:auto;min-width:174px;max-width:320px;z-index:30;overflow-y:auto;overscroll-behavior:contain';
  const banner = document.createElement('div');
  Object.assign(banner, { id: 'save-preview-banner', hidden: true });
  banner.setAttribute('role', 'status');
  banner.style.cssText = 'position:fixed;z-index:29;transform:translateX(-50%);padding:6px 12px;border-radius:4px;background:rgba(14,14,14,.86);color:#fff;font:12px/1.2 "Helvetica Neue",Helvetica,Arial,sans-serif;pointer-events:none;white-space:nowrap';
  document.body.append(menu, banner);
  let shown = [], showing = null, redrawing = false;
  const rows = () => [...menu.querySelectorAll('[role="menuitem"][data-save]')];
  const focusRow = (row) => { if (!row) return; row.focus({ preventScroll: true }); row.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  // The page as it is back on the canvas; nothing in the model moved.
  const hide = () => { if (showing == null) return; showing = null; banner.hidden = true; unpreview?.(); };
  const show = (row) => {
    const k = row ? Number(row.dataset.save ?? row.dataset.download) : null, v = shown[k];
    if (!v || !preview) { hide(); return; }
    if (showing === k) return;
    showing = k; preview(v.model);
    banner.textContent = `Showing the save of ${clockOf(v.at)}`; banner.hidden = false;
    const r = (canvas || document.body).getBoundingClientRect();
    banner.style.left = `${Math.round(r.left + r.width / 2)}px`; banner.style.top = `${Math.round(Math.max(r.top, 0) + 10)}px`;
  };
  let before = null; // what had the focus when the list opened
  const takes = (el) => !!el && el !== document.body && el.isConnected && !el.disabled && !el.closest('[hidden]') && el.getClientRects().length > 0;
  const backTo = () => [button, before, ...button.parentElement.querySelectorAll('button')].find(takes);
  const close = (back) => { if (menu.hidden) return; hide(); menu.hidden = true; if (back) backTo()?.focus(); };
  const draw = () => {
    const now = current?.();
    menu.innerHTML = shown.map((v, k) => saveRowHtml(v, k, saveName(v.at, v.model.sections.length), now ? changesOf(v.model, now) : '').replace(/<\/div>$/, `${downloadButtonHtml(k)}</div>`)).join('');
  };
  // A name or pin changed: the list is read again and the row of that save keeps the focus; the menu stays open.
  const mark = (v, change, back = true) => {
    if (!markSave(key, v.id, change)) return;
    redrawing = back; shown = readSaves(key); draw();
    if (back) focusRow(rows()[Math.max(0, shown.findIndex((x) => x.id === v.id))]);
    redrawing = false;
  };
  const open = (asked = false) => {
    if (off()) return;
    shown = readSaves(key);
    if (!shown.length) { if (asked) told?.('No earlier saves yet: each Save keeps one here'); return; }
    before = document.activeElement;
    draw();
    menu.hidden = false;
    const r = button.getBoundingClientRect();
    const top = Math.round(r.bottom + 4);
    menu.style.left = `${Math.round(Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)))}px`; menu.style.top = `${top}px`;
    menu.style.maxHeight = `${Math.max(0, innerHeight - top - 8)}px`; menu.scrollTop = 0;
    focusRow(rows()[0]);
  };
  // The save as a page file; the page and the menu stay as they are.
  const download = async (v) => {
    const r = v && await downloadVersion(key, v.id, v.model.title || current?.()?.title);
    if (r) told?.(`Downloaded ${r.name}${r.missing ? `; ${r.missing} picture${r.missing === 1 ? '' : 's'} no longer in this browser left out` : ''}`);
  };
  const pick = (row) => { const v = shown[Number(row.dataset.save)]; close(false); if (v) restore(v.model, v.at); backTo()?.focus(); };
  button.addEventListener('contextmenu', (e) => { e.preventDefault(); open(); });
  const trigger = document.createElement('button');
  trigger.type = 'button'; trigger.id = 'save-earlier'; trigger.hidden = true; trigger.dataset.dev = ''; trigger.textContent = 'Earlier saves';
  // Off while no save is kept (or the list can't open), read when Find an action lists it: its row is greyed then.
  Object.defineProperty(trigger, 'disabled', { configurable: true, get: () => { try { const s = localStorage.getItem(savesKey(key)); return !s || s === '[]' || off(); } catch { return true; } } });
  trigger.addEventListener('click', () => open(true));
  document.body.append(trigger);
  button.addEventListener('keydown', (e) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey)) return;
    e.preventDefault(); e.stopPropagation(); open();
  });
  menu.addEventListener('mousedown', (e) => e.preventDefault()); // the focus stays on the row, so the menu stays open
  menu.addEventListener('click', (e) => {
    const pin = e.target.closest('[data-pin]'), v = pin && shown[Number(pin.dataset.pin)];
    if (v) { mark(v, { pin: !v.pin }); return; }
    const dl = e.target.closest('[data-download]'); if (dl) { download(shown[Number(dl.dataset.download)]); return; }
    const row = e.target.closest('[data-save]'); if (row) pick(row);
  });
  menu.addEventListener('keydown', (e) => {
    const list = rows(), at = list.indexOf(document.activeElement);
    const go = (row) => { focusRow(row); show(row); };
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') go(list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]);
    else if (e.key === 'Home' || e.key === 'End') go(e.key === 'Home' ? list[0] : list.at(-1));
    else if (e.key === 'Enter' && e.shiftKey) { if (list[at]) download(shown[Number(list[at].dataset.save)]); }
    else if (e.key === 'Enter' || e.key === ' ') { if (list[at]) pick(list[at]); }
    else if (e.key === 'F2') { const v = list[at] && shown[Number(list[at].dataset.save)]; if (v) { hide(); renameRow(list[at], v.name, (name, back) => { if (name != null && name !== cleanName(v.name)) mark(v, { name }, back); }); } }
    else if (e.key === 'Escape' || e.key === 'Tab') close(true);
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  menu.addEventListener('mouseover', (e) => { const row = e.target.closest('[data-save],[data-download]'); if (row) show(row); });
  menu.addEventListener('mouseout', (e) => { const to = e.relatedTarget?.closest?.('[data-save],[data-download]'); if (!to || !menu.contains(to)) hide(); });
  menu.addEventListener('focusout', (e) => { if (!redrawing && !menu.contains(e.relatedTarget)) close(false); });
  return { menu, close: () => close(false) };
}
