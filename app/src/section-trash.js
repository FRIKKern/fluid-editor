// Add a Section's Removed list (ours, not read on the oracle): a copy of each section removed with its Remove button in
// this visit, newest first, up to TRASH_MAX. Each is named as the Sections list names it, with its block count. A section
// on the page again (an Undo brought it back, or a reload of an older save) leaves the list by itself; take() lifts one
// off when it is put back. page() names the page being edited: its list is kept for the tab too (trash-keep.js), so a
// reload keeps it; a store that throws keeps it in memory only.
import { TRASH_MAX, keptTrash, keepTrash } from './trash-keep.js';
export { TRASH_MAX };
export function sectionTrash(max = TRASH_MAX, page = () => null, store) {
  let at = page(), kept = keptTrash(at, store).slice(0, max);
  const save = () => keepTrash(at, kept, store);
  const here = () => { const p = page(); if (p !== at) { at = p; kept = keptTrash(at, store).slice(0, max); } };
  return {
    keep(section, name) {
      const copy = JSON.parse(JSON.stringify(section));
      here();
      kept = [{ id: copy.id, name, count: copy.blocks.length, section: copy }, ...kept.filter((x) => x.id !== copy.id)].slice(0, max);
      save();
    },
    // The entries whose section is not on the page now.
    list(sections) {
      here();
      const on = new Set(sections.map((s) => s.id)), n = kept.length;
      kept = kept.filter((x) => !on.has(x.id));
      if (kept.length !== n) save();
      return kept;
    },
    clear() { here(); kept = []; save(); },
    take(id) {
      here();
      const x = kept.find((e) => e.id === id);
      kept = kept.filter((e) => e !== x);
      save();
      return x ? JSON.parse(JSON.stringify(x.section)) : null;
    },
  };
}
