// Save Section under a name already in Saved (ours, not read on the oracle): the name box asks Replace or Keep Both.
// Names match as Saved shows them: runs of spaces as one, ends trimmed.
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
// The saved entry already called name, or null.
export const sameName = (list, name) => (Array.isArray(list) && clean(name) && list.find((x) => x && clean(x.name) === clean(name))) || null;
// Replace: entry takes the place of the one whose id is id; the list keeps its order. No such id: the list as it was.
export const replaceSaved = (list, id, entry) => (Array.isArray(list) ? list.map((x) => (x?.id === id ? entry : x)) : []);
// Keep Both: the first of 'Hero 2', 'Hero 3', … that no saved entry has.
export function freeName(list, name) {
  const n = clean(name);
  let i = 2;
  while (sameName(list, `${n} ${i}`)) i++;
  return `${n} ${i}`;
}
