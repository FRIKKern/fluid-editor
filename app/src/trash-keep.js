// Add a Section's Removed list, kept for the tab (ours): each page's list lives in this tab's sessionStorage under its
// own key, so a reload, a crashed page or a visit to another page keeps it until the tab closes. A store that throws,
// is full or holds something odd reads as an empty list and the list stays in memory (section-trash.js).
export const TRASH_MAX = 10;
export function trashKey(page) { return `fluid-editor:section-trash:v1:${page ?? ''}`; }
const whole = (x) => x && typeof x === 'object' && typeof x.id === 'string' && x.section && typeof x.section === 'object' && Array.isArray(x.section.blocks);
// The tab's store, read inside the try: reading sessionStorage itself throws where storage is blocked.
const tab = (store) => store ?? globalThis.sessionStorage;
export function keptTrash(page, store) {
  try {
    const v = JSON.parse(tab(store).getItem(trashKey(page)) || '[]');
    return Array.isArray(v) ? v.filter(whole).slice(0, TRASH_MAX) : [];
  } catch { return []; }
}
export function keepTrash(page, list, store) {
  try {
    if (list.length) tab(store).setItem(trashKey(page), JSON.stringify(list.slice(0, TRASH_MAX)));
    else tab(store).removeItem(trashKey(page));
  } catch {}
}
