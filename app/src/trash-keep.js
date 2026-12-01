// Add a Section's Removed list kept for this tab (ours, not read on the oracle): each page's removed sections, newest
// first, up to TRASH_MAX, in the tab's sessionStorage, so a reload or a visit to another page keeps them while the tab
// is open. A storage that throws or is full keeps the list in memory only (section-trash.js).
const MAX = 10; // as section-trash.js TRASH_MAX
export const trashKey = (page) => `fluid-editor:section-trash:v1:${page ?? ''}`;
// store: the tab's sessionStorage (or a stand-in with getItem, setItem, removeItem).
// The page's kept entries, or [] when there are none, the storage throws or holds something else.
export function keptTrash(page, store) {
  try {
    const v = JSON.parse(store.getItem(trashKey(page)) || '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string' && x.section && Array.isArray(x.section.blocks)).slice(0, MAX) : [];
  } catch { return []; }
}
export function keepTrash(page, list, store) {
  try {
    if (list.length) store.setItem(trashKey(page), JSON.stringify(list.slice(0, MAX)));
    else store.removeItem(trashKey(page));
  } catch {}
}
