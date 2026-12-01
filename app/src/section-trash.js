// Add a Section's Removed list (ours, not read on the oracle): a copy of each section removed with its Remove button in
// this visit, newest first, up to TRASH_MAX, in memory only. Each is named as the Sections list names it, with its block
// count. A section on the page again (an Undo brought it back) leaves the list by itself; take() lifts one off when it is
// put back.
export const TRASH_MAX = 10;
export function sectionTrash(max = TRASH_MAX) {
  let kept = [];
  return {
    keep(section, name) {
      const copy = JSON.parse(JSON.stringify(section));
      kept = [{ id: copy.id, name, count: copy.blocks.length, section: copy }, ...kept.filter((x) => x.id !== copy.id)].slice(0, max);
    },
    // The entries whose section is not on the page now.
    list(sections) {
      const on = new Set(sections.map((s) => s.id));
      kept = kept.filter((x) => !on.has(x.id));
      return kept;
    },
    clear() { kept = []; },
    take(id) {
      const x = kept.find((e) => e.id === id);
      kept = kept.filter((e) => e !== x);
      return x ? JSON.parse(JSON.stringify(x.section)) : null;
    },
  };
}
