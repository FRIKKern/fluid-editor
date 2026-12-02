// Stepping through the block notes (ours, read by block-notes.js): with the canvas focused and no text being written,
// Alt+] selects the next block with a note in page order, scrolls to it and opens its note; Alt+[ the one before. Past the
// last it goes round to the first (and before the first to the last). Nothing changes the page, so no undo step.

// The key's step: 1 for Alt+], -1 for Alt+[, else null.
export const isNoteStepKey = (e) => (e?.altKey && !e.shiftKey && !e.metaKey && !e.ctrlKey
  ? (e.code === 'BracketRight' ? 1 : e.code === 'BracketLeft' ? -1 : null) : null);

// The row to go to from row at (-1: none) by one step: { index, wrapped }, or null when there are no rows.
export function nextNote(rows, at, by) {
  const n = (rows || []).length;
  if (!n) return null;
  if (!(at >= 0 && at < n)) return { index: by < 0 ? n - 1 : 0, wrapped: false };
  const i = at + by;
  return i >= n ? { index: 0, wrapped: true } : i < 0 ? { index: n - 1, wrapped: true } : { index: i, wrapped: false };
}

// The Notes list's count while stepping: 'Note 3 of 7'.
export const stepWords = (index, count) => `Note ${index + 1} of ${count}`;
