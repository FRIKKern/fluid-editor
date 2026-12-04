// Replies to a block's note (ours, read by block-notes.js and notes-done.js): b.noteReplies, [{ text, at }] in the order
// written. They show under the note in its box and in the Notes list; Resolve takes them with the note, Done keeps them.
// The published page, Preview and Export HTML never read b.noteReplies, as they never read b.note.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// A block's replies, each with words.
export const repliesOf = (b) => (Array.isArray(b?.noteReplies) ? b.noteReplies.filter((r) => r && typeof r.text === 'string' && r.text.trim()) : []);
export const replyCount = (b) => repliesOf(b).length;
export const repliesWord = (n) => `${n} ${n === 1 ? 'reply' : 'replies'}`;

// Adds a reply under the block's note; returns the undo step's label, or null for empty words or no note.
export function addReply(b, text, now) {
  const t = String(text || '').trim();
  if (!t || typeof b?.note !== 'string' || !b.note.trim()) return null;
  b.noteReplies = [...repliesOf(b), { text: t, at: Number(now) || 0 }];
  return 'Replied to note';
}

// Changes reply i's words, or removes it when they are empty; returns the undo step's label, or null when nothing changes.
export function editReply(b, i, text) {
  const all = repliesOf(b), r = all[i], t = String(text || '').trim();
  if (!r || t === r.text) return null;
  if (t) { all[i] = { ...r, text: t }; b.noteReplies = all; return 'Edited reply'; }
  all.splice(i, 1);
  if (all.length) b.noteReplies = all; else delete b.noteReplies;
  return 'Removed reply';
}

// The box's replies, oldest first, each with how long ago it was written (agoText from history-filter.js) and a Remove.
export const repliesHtml = (b, now, agoText) => repliesOf(b).map((r, i) => `<div class="fe-note-reply" data-reply="${i}" style="display:flex;gap:4px;align-items:flex-start;margin-top:4px;padding:4px 0 0 8px;border-top:1px solid #e6d690">`
  + `<span style="flex:1;white-space:pre-wrap;overflow-wrap:anywhere">${esc(r.text)}</span><span class="fe-note-reply-ago" style="color:#7a6a20;white-space:nowrap">${esc(agoText(now - r.at))}</span>`
  + `<button type="button" data-reply-remove aria-label="Remove reply" style="border:0;background:none;padding:0 2px;font:inherit;cursor:pointer;color:#7a6a20">×</button></div>`).join('');
