// Replies to a block's note (ours, read by block-notes.js): each kept on the block as b.noteReplies, [{ text, at }] in the
// order written, shown under the note in its box with how long ago each was written, counted on the note's tab and in the
// Notes list, and indented under their note by Copy as text. Resolve removes them with the note; Done keeps them. The
// published page, Preview and Export HTML never read b.noteReplies, as they never read b.note.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// A block's replies, the well-formed ones only.
export const repliesOf = (b) => (Array.isArray(b?.noteReplies) ? b.noteReplies.filter((r) => r && typeof r.text === 'string' && r.text.trim()) : []);
export const replyCount = (b) => repliesOf(b).length;

// Adds a reply written at now (ms) under the block's note; returns the undo step's label, or null for empty words or no note.
export function addReply(b, text, now) {
  const t = String(text || '').trim();
  if (!t || typeof b?.note !== 'string' || !b.note.trim()) return null;
  b.noteReplies = [...repliesOf(b), { text: t, at: Number(now) || 0 }];
  return 'Replied to note';
}

// Changes reply i, or removes it when the words are empty; returns the undo step's label, or null when nothing changes.
export function editReply(b, i, text) {
  const list = repliesOf(b), r = list[i], t = String(text || '').trim();
  if (!r || t === r.text) return null;
  if (t) list[i] = { ...r, text: t }; else list.splice(i, 1);
  if (list.length) b.noteReplies = list; else delete b.noteReplies;
  return t ? 'Edited reply' : 'Removed reply';
}

// The box's replies, in order, each with how long ago it was written (agoText from history-filter.js) and a Remove button.
export const repliesHtml = (b, now, agoText) => {
  const list = repliesOf(b);
  if (!list.length) return '';
  return `<ol class="fe-note-replies" aria-label="Replies" style="list-style:none;margin:6px 0 0;padding:0;max-height:140px;overflow:auto">${list.map((r, i) => `<li class="fe-note-reply" data-reply="${i}" style="padding:4px 0;border-top:1px solid #e6d690">`
    + `<div style="display:flex;justify-content:space-between;gap:4px;color:#7a6a20;font-size:11px"><span class="fe-note-reply-ago">${esc(agoText(Number(now) - (Number(r.at) || 0)))}</span><button type="button" data-reply-remove aria-label="Remove reply" style="border:0;background:none;padding:0;font:inherit;cursor:pointer;color:inherit">×</button></div>`
    + `<div class="fe-note-reply-text" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(r.text)}</div></li>`).join('')}</ol>`;
};

export const REPLY_BOX = '<textarea rows="1" data-note-reply aria-label="Reply" placeholder="Reply" style="box-sizing:border-box;width:100%;margin-top:6px;resize:vertical;font:inherit;border:1px solid #d4c060;border-radius:3px;padding:4px"></textarea>';
