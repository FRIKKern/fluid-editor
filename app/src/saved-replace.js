// Save Section under a name already in Saved (ours, not read on the oracle): the name box asks 'A saved section is called
// Hero' with Replace and Keep Both. Replace puts the new copy in the old entry's place in the list; Keep Both saves it as
// 'Hero 2' (the first free number). Pure: the lists come in and go out, saved-sections.js reads and writes them.
const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

// The saved entry whose name is this one (spaces tidied), else null.
export function sameName(list, name) {
  const n = tidy(name);
  return (n && (Array.isArray(list) ? list : []).find((x) => x && tidy(x.name) === n)) || null;
}

// The list with entry where the entry of this id stood; the list as it was when no entry has that id.
export function replaceSaved(list, id, entry) {
  const have = Array.isArray(list) ? list : [], i = have.findIndex((x) => x?.id === id);
  return i < 0 ? have : [...have.slice(0, i), entry, ...have.slice(i + 1)];
}

// Keep Both's name: 'Hero 2', else 'Hero 3', … the first no saved entry has. The saved names are tidied once into a set,
// in list order, so each number tried is one lookup, not another read of the whole list. A tidied name joined to a number
// is tidy already, but for an empty name: ' 2' reads as '2'.
export function nextName(list, name) {
  const n = tidy(name), have = Array.isArray(list) ? list : [], taken = new Set();
  for (let i = 0; i < have.length; i++) { const x = have[i]; if (x) taken.add(tidy(x.name)); }
  let k = 2;
  while (taken.has(n ? `${n} ${k}` : `${k}`)) k++;
  return `${n} ${k}`;
}
