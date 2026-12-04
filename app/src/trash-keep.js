// Add a Section's Removed list kept in this tab's sessionStorage (ours, not read on the oracle): one list per page, so a
// reload, a crash of the tab's page or a visit to another page and back keeps it while the tab is open, newest first, up to
// KEEP_MAX. A store that throws, is full or holds something broken reads as an empty list and writes nothing.
export const KEEP_MAX = 10;
export const trashKey = (page) => `fluid-editor:section-trash:${page || 'demo'}`;
const sessionStore = () => globalThis.sessionStorage;
const entryOk = (x) => !!x && typeof x.id === 'string' && !!x.section && Array.isArray(x.section.blocks);
export function keptTrash(page, store) {
  try {
    const list = JSON.parse((store ?? sessionStore()).getItem(trashKey(page)));
    return Array.isArray(list) ? list.filter(entryOk).slice(0, KEEP_MAX) : [];
  } catch { return []; }
}
export function keepTrash(page, list, store) {
  try {
    const s = store ?? sessionStore(), key = trashKey(page);
    if (list.length) s.setItem(key, JSON.stringify(list.slice(0, KEEP_MAX))); else s.removeItem(key);
  } catch {} // full or blocked: the list stays in memory only
}
