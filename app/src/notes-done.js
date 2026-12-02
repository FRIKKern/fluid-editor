// Done notes (ours, read by block-notes.js): a note ticked Done (b.noteDone) stays on its block, its tab grey with a tick, and
// leaves the Notes list until Show done is on. The published page never reads b.note or b.noteDone.

// A block's note: 'open', 'done', or '' when it has none.
export const noteState = (b) => (typeof b?.note === 'string' && b.note.trim() ? (b.noteDone ? 'done' : 'open') : '');

// The Notes list's rows: the open ones, and the done ones too when Show done is on.
export const notesShown = (rows, showDone) => (rows || []).filter((r) => showDone || !r.noteDone);

// The heading's count: '3 open, 2 done'.
export const notesCount = (rows) => { const done = (rows || []).filter((r) => r.noteDone).length; return `${(rows || []).length - done} open, ${done} done`; };

// Copy as text: every open note, one a line, each reply (r.replies) indented on its own line under it, named by name(sid, bid): 'About, Image 2: swap for the summer photo'.
export const notesText = (rows, name) => (rows || []).filter((r) => !r.noteDone).map((r) => `${name(r.sid, r.bid)}: ${r.note}${(r.replies || []).map((t) => `\n  ${t.replace(/\n/g, '\n  ')}`).join('')}`).join('\n');

// Ticks (on) or unticks a block's note; returns the undo step's label, or null when nothing changes.
export function setNoteDone(b, on) {
  if (!noteState(b) || !!b.noteDone === !!on) return null;
  if (on) b.noteDone = true; else delete b.noteDone;
  return on ? 'Note done' : 'Note reopened';
}
