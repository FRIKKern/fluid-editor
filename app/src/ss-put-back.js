// Put back on Compare's changes list in Site Styles (ours; not read on the oracle; ss-changes.js draws the buttons): a row's
// Put back sets that one style to its value from when the panel opened; Put back all does it for every listed style. Each
// is one undo step. Pure: the styles given are never changed, new ones are returned.
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

// The styles with the one style at path ('h1.size' or ['h1', 'size']) set to its value in before. A style before did not
// have is removed, and so is a group left empty by that.
export function putBackStyle(styles, before, path) {
  const keys = Array.isArray(path) ? path : String(path).split('.');
  const put = (now, was, i) => {
    const k = keys[i], out = { ...(plain(now) ? now : {}) }, w = plain(was) ? was[k] : undefined;
    if (i === keys.length - 1 || (w !== undefined && !plain(w))) {
      if (w === undefined) delete out[k]; else out[k] = copy(w);
    } else {
      out[k] = put(out[k], w, i + 1);
      if (w === undefined && !Object.keys(out[k]).length) delete out[k];
    }
    return out;
  };
  return keys.length ? put(styles ?? {}, before ?? {}, 0) : { ...(styles ?? {}) };
}

// Every style in list (styleChanges' rows, or their keys) put back at once.
export function putBackAll(styles, before, list) {
  return (list || []).reduce((st, r) => putBackStyle(st, before, typeof r === 'string' || Array.isArray(r) ? r : r.key), { ...(styles ?? {}) });
}

// The button's name and its undo step's: 'Put back Heading 1 Size'.
export const putBackLabel = (row) => `Put back ${row?.name || ''}`.trim();
