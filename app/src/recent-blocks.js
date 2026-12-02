// Recent in Add Block (ours, not read on the oracle): the last four block types added from the menu in this browser, newest
// first, no repeats. Kept in browser storage under its own key, never in the page model; a storage that throws reads as empty.
const RECENT_KEY = 'fe-recent-blocks', RECENT_MAX = 4;
export const recentBlocks = {
  list() {
    try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? [...new Set(v.filter((t) => typeof t === 'string'))].slice(0, RECENT_MAX) : []; } catch { return []; }
  },
  add(t) {
    try { localStorage.setItem(RECENT_KEY, JSON.stringify([t, ...recentBlocks.list().filter((x) => x !== t)].slice(0, RECENT_MAX))); } catch {}
  },
};
