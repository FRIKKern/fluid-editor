// Save Section under a name already in Add a Section > Saved (ours, not read on the oracle, decision 0005): the name box
// asks Replace or Keep Both. Replace puts the new entry in the old one's place in the list; Keep Both names the new
// entry 'Hero 2' (or the first free number). Names compare with runs of spaces as one, ends trimmed.
const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

// The saved entry called name, else null.
export function sameName(list, name) {
  const n = tidy(name);
  return (n && (Array.isArray(list) ? list : []).find((x) => x && tidy(x.name) === n)) || null;
}
// A new list with entry where the entry of that id stood, and the old one with its place for Undo: { list, kept }.
// No such id: the list as it is and kept null.
export function replaceSaved(list, id, entry) {
  const have = Array.isArray(list) ? list : [], index = have.findIndex((x) => x?.id === id);
  if (index < 0) return { list: have, kept: null };
  const out = [...have];
  const [old] = out.splice(index, 1, entry);
  return { list: out, kept: { entry: old, index } };
}
// Keep Both's name: 'Hero 2', else 'Hero 3', and on, the first not saved yet.
export function keepBothName(list, name) {
  const n = tidy(name);
  let i = 2;
  while (sameName(list, `${n} ${i}`)) i++;
  return `${n} ${i}`;
}
