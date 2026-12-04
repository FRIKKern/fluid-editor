// Sort A to Z and Sort Z to A in an option's ... menu (ours, not read on the oracle; carries data-ff-ours).
// Words compare as people read them: case and accents ignored, numbers as numbers ('Size 2' before 'Size 10').
// An option named Other, or an empty one, stays last. Each option's follow-ups (f.follow[i]) move with it.
const SORTABLE = new Set(['select', 'radio', 'checkbox']);
const isLast = (o) => { const t = String(o ?? '').trim(); return !t || t.toLowerCase() === 'other'; };

// The old indexes in their sorted order; ties keep the order they had.
export function sortOrder(f, dir, lang) {
  const opts = f.options || [], by = new Intl.Collator(lang, { sensitivity: 'base', numeric: true }), sign = dir === 'za' ? -1 : 1;
  return opts.map((_, i) => i).sort((a, b) => (isLast(opts[a]) - isLast(opts[b])) || (isLast(opts[a]) ? 0 : sign * by.compare(String(opts[a]), String(opts[b]))) || a - b);
}
export const isSorted = (f, dir, lang) => sortOrder(f, dir, lang).every((j, i) => j === i);

// Reorders f.options and f.follow together; true when anything moved.
export function sortOptions(f, dir, lang) {
  const order = sortOrder(f, dir, lang);
  if (order.every((j, i) => j === i)) return false;
  const opts = f.options.slice();
  f.options = order.map((j) => opts[j]);
  if (f.follow) { const fu = f.follow.slice(); f.follow = order.map((j) => fu[j] || []); }
  return true;
}

// The menu's rows: with three or more options, each direction the field is not in already.
export function sortRowsHtml(f) {
  if ((f.kind && !SORTABLE.has(f.kind)) || (f.options || []).length < 3) return '';
  const row = (k, t) => `<button type="button" role="menuitem" data-ff-ours data-ff-pop="${k}">${t}</button>`;
  return `${isSorted(f, 'az') ? '' : row('sort-az', 'Sort A to Z')}${isSorted(f, 'za') ? '' : row('sort-za', 'Sort Z to A')}`;
}
