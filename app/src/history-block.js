// The Undo and Redo history's This block switch (ours; step-labels.js undoHistoryMenu draws it beside the Filter box when
// one block is selected). On, the list keeps the steps whose kept selection (undo-select.js), before or after the step,
// held that block, from the whole stack. Kept for the visit only, with no undo step. node scripts/t11-check.mjs reads it.

// sels: by place on the stack, each step's kept { before, after } ({ sid, ids } or null), or null when it kept none.
// Gives the places, oldest first, whose selection before or after held block bid.
export function stepsWith(sels, bid) {
  const out = [];
  (sels || []).forEach((k, i) => { if (k && [k.before, k.after].some((s) => s?.ids?.includes(bid))) out.push(i); });
  return out;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// The switch: on or off, its title naming the block it keeps to.
export const blockSwitchHtml = (on, name) => `<button type="button" role="switch" data-this-block aria-checked="${on ? 'true' : 'false'}" title="Only the steps made on ${esc(name || 'this block')}" style="flex:none;font:inherit;font-size:11px;padding:3px 7px;border:1px solid ${on ? '#1a1a1a' : '#c9c9c9'};border-radius:3px;background:${on ? '#1a1a1a' : '#fff'};color:${on ? '#fff' : '#444'};cursor:pointer;white-space:nowrap">This block</button>`;
