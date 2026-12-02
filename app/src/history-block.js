// The Undo and Redo history's This block switch (ours; step-labels.js undoHistoryMenu draws it beside the Filter box when one
// block is selected). On, the rows keep only the steps whose kept selection (undo-select.js), before or after the step, held
// that block, from the whole stack. Kept for the visit only, no undo step. node scripts/t11-check.mjs reads both helpers.

// sels: by place on the stack, { before, after } with each { sid, ids } or null (undo-select.js selsOf); gives the places
// whose selection held bid.
export function stepsWith(sels, bid) {
  const out = [];
  (sels || []).forEach((k, i) => { if (k && [k.before, k.after].some((s) => s?.ids?.includes(bid))) out.push(i); });
  return out;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export function blockSwitchHtml(on, name) {
  return `<label class="undo-block" title="Only steps made with this ${esc(name || 'block')} selected" style="display:flex;align-items:center;gap:6px;margin-top:5px;font-size:12px;cursor:pointer">`
    + `<input type="checkbox" role="switch" data-undo-block aria-checked="${on ? 'true' : 'false'}"${on ? ' checked' : ''}>This block</label>`;
}
