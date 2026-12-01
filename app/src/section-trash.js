// Add a Section's Removed list (ours, not read on the oracle): a copy of each section removed with its Remove button in
// this visit, newest first, up to TRASH_MAX, kept for the tab per page (trash-keep.js; memory only when that storage
// fails). Each is named as the Sections list names it, with its block count. A section on the page again (an Undo or
// an older save brought it back) leaves the list by itself; take() lifts one off when it is put back.
import { keptTrash, keepTrash } from './trash-keep.js';
export const TRASH_MAX = 10;
// page: the page whose list this is (null for the demo); store: the tab's storage, or null for memory only.
export function sectionTrash(max = TRASH_MAX, page = null, store = null) {
  let kept = store ? keptTrash(page, store).slice(0, max) : [];
  const set = (next) => { kept = next; if (store) keepTrash(page, kept, store); };
  return {
    keep(section, name) {
      const copy = JSON.parse(JSON.stringify(section));
      set([{ id: copy.id, name, count: copy.blocks.length, section: copy }, ...kept.filter((x) => x.id !== copy.id)].slice(0, max));
    },
    // The entries whose section is not on the page now.
    list(sections) {
      const on = new Set(sections.map((s) => s.id));
      const left = kept.filter((x) => !on.has(x.id));
      if (left.length !== kept.length) set(left);
      return kept;
    },
    clear() { set([]); },
    take(id) {
      const x = kept.find((e) => e.id === id);
      set(kept.filter((e) => e !== x));
      return x ? JSON.parse(JSON.stringify(x.section)) : null;
    },
  };
}
