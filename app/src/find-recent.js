// The canvas Find bar's recent searches (ours, not read on the oracle; find-blocks.js). A search stepped through (Enter in
// the box, or the bar closed with words in it) is kept in this browser, newest first, ten at most, no repeats; an empty
// box or one of spaces is never kept. ArrowUp in the box steps back through them, ArrowDown forward, and past the newest
// the box holds what was being typed. A storage that is missing or throws keeps nothing.

export const RECENT_MAX = 10;
const KEY = 'fluid-editor:find-recent:v1';

// list with q put first (once), ten at most; a blank q leaves list as it is.
export function keepSearch(list, q) {
  const s = String(q ?? '').trim(), was = Array.isArray(list) ? list : [];
  if (!s) return [...was];
  return [s, ...was.filter((x) => x !== s)].slice(0, RECENT_MAX);
}

// From place at (-1: the words being typed) by steps (1 older, -1 newer): { at, q }, q null for the typed words.
// Past the oldest it stays where it is.
export function stepRecent(list, at, by) {
  const next = at + by;
  if (next < 0) return { at: -1, q: null };
  if (next >= list.length) return { at, q: list[at] ?? null };
  return { at: next, q: list[next] };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The rows of the open list, one button per kept search, or a line saying there are none.
export function recentListHtml(list) {
  if (!list.length) return '<span class="find-recent-none">No recent searches</span>';
  return list.map((q, i) => `<button type="button" role="option" class="find-recent-row" data-find-recent="${i}" title="Delete to forget">${esc(q)}</button>`).join('');
}

// The clock button and its (hidden) list, for the bar's markup after its box.
export function recentHtml() {
  return '<span class="find-recent"><button type="button" class="find-recent-btn" aria-label="Recent searches" title="Recent searches (Alt+ArrowDown)" aria-haspopup="listbox" aria-expanded="false">'
    + '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor"/><path d="M7 4v3.2l2 1.3" fill="none" stroke="currentColor"/></svg></button>'
    + '<span class="find-recent-list" role="listbox" aria-label="Recent searches" hidden></span></span>';
}

export function readRecent(store) {
  try {
    const v = JSON.parse((store ?? globalThis.localStorage)?.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).slice(0, RECENT_MAX) : [];
  } catch { return []; }
}
export function writeRecent(list, store) {
  try { (store ?? globalThis.localStorage)?.setItem(KEY, JSON.stringify(list.slice(0, RECENT_MAX))); } catch {}
}
