// Saved sections (U10): Save Section keeps a copy of a section in this browser; Add a Section > Saved lists
// them. What the oracle's Save Section stores was not measured: it writes outside the page. Its Saved was not
// opened either, so Rename is ours: a tile's name turns into a text box.
import { savedAddHtml } from './add-section.js';

export const SAVED_KEY = 'fe-saved-sections';
const box = (store) => store || globalThis.localStorage;
export function savedSections(store) { try { return JSON.parse(box(store).getItem(SAVED_KEY)) || []; } catch { return []; } }
export function writeSaved(list, store) { try { box(store).setItem(SAVED_KEY, JSON.stringify(list)); return true; } catch { return false; } }
export const removeSaved = (id, store) => writeSaved(savedSections(store).filter((x) => x?.id !== id), store);
// A new name: runs of spaces become one, ends trimmed. An empty name, or no such entry, keeps the old one.
export function renameSaved(id, name, store) {
  const n = String(name ?? '').replace(/\s+/g, ' ').trim(), list = savedSections(store), x = list.find((e) => e?.id === id);
  if (!n || !x || x.name === n) return false;
  x.name = n;
  return writeSaved(list, store);
}
// How a rename ends: Escape keeps the old name; Enter or a press away keeps the new one.
export const endRename = (id, value, key, store) => key !== 'Escape' && renameSaved(id, value, store);

// One tile's name is a text box at a time; its id is rename.id. Only the name part of the tile is redrawn, so
// a press away on Remove, Close or a category still lands on its button.
export function savedRename(panel, store) {
  const r = { id: null };
  const entry = (id) => savedSections(store).find((x) => x?.id === id && Array.isArray(x?.section?.blocks));
  r.start = (id) => {
    const at = panel.querySelector(`[data-as-saved="${CSS.escape(id)}"]`), x = entry(id);
    if (!at || !x) return;
    r.id = id;
    at.outerHTML = savedAddHtml(x, true);
    const f = panel.querySelector('[data-as-rename-input]');
    f.focus(); f.select();
  };
  const finish = (input, key) => {
    const id = r.id;
    r.id = null;
    endRename(id, input.value, key, store);
    const x = entry(id), at = input.closest('.as-saved-add');
    if (x && at?.isConnected) at.outerHTML = savedAddHtml(x, false);
    if (key) panel.querySelector(`[data-as-rename="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  };
  // Caught on the way down: the panel's Escape must not close it, and the editor sees no key typed here.
  panel.addEventListener('keydown', (e) => {
    if (!e.target.matches?.('[data-as-rename-input]')) return;
    e.stopPropagation();
    if (r.id && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); finish(e.target, e.key); }
  }, true);
  panel.addEventListener('focusout', (e) => { if (r.id && e.target.matches?.('[data-as-rename-input]')) finish(e.target); });
  return r;
}
