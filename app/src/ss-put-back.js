// Put back on a row of Compare's changes list in Site Styles (ss-changes.js; ours): one style, or every listed one, set
// back to its value from when the panel opened. Pure: the inputs stay as they were, the new styles are returned.
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

// path: a row's key, 'type.h.s1'. A style that had no value when the panel opened loses the one it has now.
export function putBackStyle(styles, before, path) {
  const keys = String(path).split('.'), out = plain(styles) ? copy(styles) : {};
  let was = before;
  for (const k of keys) was = plain(was) ? was[k] : undefined;
  let at = out;
  for (const k of keys.slice(0, -1)) { if (!plain(at[k])) at[k] = {}; at = at[k]; }
  const last = keys[keys.length - 1];
  if (was === undefined) delete at[last]; else at[last] = copy(was);
  return out;
}

// list: the rows (or their keys) to put back, as styleChanges gives them.
export function putBackAll(styles, before, list) {
  return (list ?? []).reduce((s, r) => putBackStyle(s, before, typeof r === 'string' ? r : r.key), styles);
}

// The button's name and the undo step's: 'Put back Heading 1 Size'.
export const putBackLabel = (row) => `Put back ${row?.name ?? ''}`.trim();
