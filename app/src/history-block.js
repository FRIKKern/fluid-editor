// The Undo and Redo history's This block switch (ours; step-labels.js undoHistoryMenu draws it beside the Filter box when one
// block is selected). On, the list keeps only the steps whose kept selection, before or after the step (undo-select.js),
// held that block, from the whole stack. Kept for the visit only; it makes no undo step. node scripts/t11-check.mjs reads it.

// sels: the kept selections by place on the stack ({ before, after } or null); gives the places whose selection held bid.
export function stepsWith(sels, bid) {
  const out = [];
  sels.forEach((k, i) => { if (k && [k.before, k.after].some((s) => s?.ids?.includes(bid))) out.push(i); });
  return out;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// The switch, on or off; name: the selected block as the step names say it.
export function blockSwitchHtml(on, name) {
  return `<button type="button" role="switch" aria-checked="${on}" data-block-switch title="Only the steps made while ${esc(name)} was selected"`
    + ` style="flex:none;display:flex;align-items:center;gap:5px;padding:2px 4px;border:0;background:none;font:inherit;font-size:11px;color:#444;cursor:pointer;white-space:nowrap">`
    + `<span aria-hidden="true" style="position:relative;width:22px;height:12px;border-radius:6px;background:${on ? '#2d6cdf' : '#c9c9c9'}">`
    + `<span style="position:absolute;top:2px;left:${on ? 12 : 2}px;width:8px;height:8px;border-radius:50%;background:#fff"></span></span>This block</button>`;
}
