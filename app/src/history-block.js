// The Undo and Redo history's This block switch (ours; step-labels.js undoHistoryMenu draws it). Shown beside the Filter
// box when one block is selected; on, the rows keep, from the whole stack, the steps whose kept selection (undo-select.js),
// before or after the step, held that block. The switch is kept for the visit only and stores nothing. No page needed to
// load: node scripts/t11-check.mjs reads stepsWith and blockSwitchHtml.

// sels: by place on the stack, each step's { before, after } selection ({ sid, ids } or null), or null when it kept none.
// Gives the places whose selection held block bid, oldest first.
export function stepsWith(sels, bid) {
  const out = [];
  (sels || []).forEach((s, i) => { if (s && [s.before, s.after].some((x) => x?.ids?.includes(bid))) out.push(i); });
  return out;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// The switch, on or off, for the block named `name` ('Button', or its Layers name).
export function blockSwitchHtml(on, name) {
  return `<button type="button" class="undo-block" role="switch" aria-checked="${on ? 'true' : 'false'}" title="Only the steps made on this ${esc(name)}"`
    + ` style="flex:none;font:inherit;font-size:11px;padding:3px 6px;border:1px solid ${on ? '#1a1a1a' : '#c9c9c9'};border-radius:3px;background:${on ? '#1a1a1a' : '#fff'};color:${on ? '#fff' : '#444'};cursor:pointer;white-space:nowrap">This block</button>`;
}
