// Saved sections (U10): Save Section keeps a copy of a section in this browser; Add a Section > Saved lists
// them. What the oracle's Save Section stores was not measured: it writes outside the page. Its Saved was not
// opened either, so Rename is ours: a tile's name turns into a text box.
import { savedAddHtml } from './add-section.js';

export const SAVED_KEY = 'fe-saved-sections';
const box = (store) => store || globalThis.localStorage;
export function savedSections(store) { try { return JSON.parse(box(store).getItem(SAVED_KEY)) || []; } catch { return []; } }
export function writeSaved(list, store) { try { box(store).setItem(SAVED_KEY, JSON.stringify(list)); return true; } catch { return false; } }
export const removeSaved = (id, store) => writeSaved(savedSections(store).filter((x) => x?.id !== id), store);
// Remove that can be taken back: the entry and where it stood, for Undo's restoreSaved. Null when nothing went.
export function removeSavedKeep(id, store) {
  const list = savedSections(store), index = list.findIndex((x) => x?.id === id);
  if (index < 0) return null;
  const [entry] = list.splice(index, 1);
  return writeSaved(list, store) ? { entry, index } : null;
}
// Undo of a Remove: the entry goes back where it stood (or last, if the list got shorter); not twice.
export function restoreSaved(kept, store) {
  if (!kept?.entry) return false;
  const list = savedSections(store);
  if (list.some((x) => x?.id === kept.entry.id)) return false;
  list.splice(Math.min(kept.index, list.length), 0, kept.entry);
  return writeSaved(list, store);
}
// A file of saved sections (Download in Saved) added to this browser's list. The file must hold a list whose every
// entry has section.blocks, else it is refused whole. Each new entry gets a new id and keeps its name; one whose id is
// already here (as an id, or as the id it came with) is skipped, so opening the same file twice adds nothing.
export const SAVED_FILE_MAX = 5 * 1024 * 1024;
const freshId = () => Math.random().toString(16).slice(2, 14).padEnd(12, '0') + Date.now().toString(16).slice(-12);
export function mergeSaved(list, text, makeId = freshId) {
  const have = Array.isArray(list) ? list : [], no = { list: have, added: 0, refused: true };
  if (typeof text !== 'string' || text.length > SAVED_FILE_MAX) return no;
  let data;
  try { data = JSON.parse(text); } catch { return no; }
  if (!Array.isArray(data) || !data.length || !data.every((x) => x && typeof x === 'object' && Array.isArray(x.section?.blocks))) return no;
  const seen = new Set(have.flatMap((x) => [x?.id, x?.from]).filter((v) => v != null)), out = [...have];
  for (const x of data) {
    if (x.id != null && seen.has(x.id)) continue;
    if (x.id != null) seen.add(x.id);
    const name = String(x.name ?? '').replace(/\s+/g, ' ').trim() || 'Blank section';
    out.push({ id: makeId(), name, section: JSON.parse(JSON.stringify(x.section)), ...(x.id != null ? { from: x.id } : {}) });
  }
  return { list: out, added: out.length - have.length, refused: false };
}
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

// Saved's search box keeps its own text and caret here, so a redraw of the panel (a Remove, an Undo, a Rename's
// end) brings them back: redraw() draws the panel with search.query, then search.restore() puts the caret back.
// Escape in a box with text clears it; in an empty box it goes on to the panel, which closes.
export function savedSearch(panel, redraw) {
  const s = { query: '', at: [0, 0] };
  const keep = (f) => { s.query = f.value; s.at = [f.selectionStart ?? f.value.length, f.selectionEnd ?? f.value.length]; };
  s.reset = () => { s.query = ''; s.at = [0, 0]; };
  s.restore = () => {
    const f = panel.querySelector('[data-as-search]'), n = s.query.length;
    if (f) f.setSelectionRange(Math.min(s.at[0], n), Math.min(s.at[1], n));
  };
  const own = (e) => e.target?.matches?.('[data-as-search]');
  panel.addEventListener('input', (e) => { if (own(e)) { keep(e.target); redraw(); } });
  panel.addEventListener('focusout', (e) => { if (own(e)) keep(e.target); });
  // Caught on the way down: the editor behind sees no key typed here; Tab and an Escape that closes go on.
  panel.addEventListener('keydown', (e) => {
    if (!own(e) || e.key === 'Tab') return;
    if (e.key === 'Escape' && !e.target.value) return;
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); s.reset(); redraw(); }
  }, true);
  return s;
}
