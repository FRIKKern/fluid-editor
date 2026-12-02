// Add a Section's Removed list (ours, not read on the oracle): a copy of each section removed with its Remove button in
// this visit, newest first, up to TRASH_MAX, kept per page in the tab's sessionStorage too (trash-keep.js). Each is named
// as the Sections list names it, with its block count. A section on the page again (an Undo brought it back) leaves the list by itself; take() lifts one off when it is
// put back.
import { KEEP_MAX, keptTrash, keepTrash } from './trash-keep.js';
export const TRASH_MAX = KEEP_MAX;
// With a page (null is the demo) the list starts from the tab's kept one and every change is written back.
export function sectionTrash(max = TRASH_MAX, { page, store } = {}) {
  const keeps = page !== undefined;
  let kept = keeps ? keptTrash(page, store).slice(0, max) : [];
  const write = () => { if (keeps) keepTrash(page, kept, store); };
  return {
    keep(section, name) {
      const copy = JSON.parse(JSON.stringify(section));
      kept = [{ id: copy.id, name, count: copy.blocks.length, section: copy }, ...kept.filter((x) => x.id !== copy.id)].slice(0, max);
      write();
    },
    // The entries whose section is not on the page now.
    list(sections) {
      const on = new Set(sections.map((s) => s.id));
      const before = kept.length;
      kept = kept.filter((x) => !on.has(x.id));
      if (kept.length !== before) write();
      return kept;
    },
    clear() { kept = []; write(); },
    take(id) {
      const x = kept.find((e) => e.id === id);
      kept = kept.filter((e) => e !== x);
      if (x) write();
      return x ? JSON.parse(JSON.stringify(x.section)) : null;
    },
  };
}
