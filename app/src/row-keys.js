// The row handle from the keyboard (ours, not read on the oracle). The handle at a section's bottom is a slider:
// aria-valuenow is the rows of this view, aria-valuemin the lowest the blocks need (as the drag in editor.js).
// ArrowDown adds a row and ArrowUp takes one away, never below that lowest, each press drawn at once; presses in a
// row make one undo step once the keys pause, as a drag is one step. Home goes to the lowest the blocks allow, in
// a step of its own. A blur, an undo or another section ends the held step.
export const ROW_KEYS_PAUSE = 400;

export function markRowHandle(chrome, now, need) {
  const h = chrome.querySelector('.sc-rows');
  if (!h || now == null) return;
  h.setAttribute('aria-valuenow', String(now));
  h.setAttribute('aria-valuemin', String(need));
  h.setAttribute('aria-valuetext', `${now} rows`);
}

// rows(): { sid, now, need } for the chrome's section, or null. set(sid, n) draws n rows. snap() is the model now,
// commit(before, label) one undo step.
export function rowHandleKeys({ chrome, rows, set, snap, commit }) {
  let held = null; // { sid, before }
  let timer = 0;
  const flush = () => {
    clearTimeout(timer); timer = 0;
    if (!held) return;
    const { sid, before } = held;
    held = null;
    const r = rows();
    commit(before, `Rows of ${sid}: ${r && r.sid === sid ? r.now : ''}`.trim());
  };
  chrome.addEventListener('keydown', (e) => {
    const h = e.target.closest?.('.sc-rows');
    if (!h || e.metaKey || e.ctrlKey || e.altKey || !['ArrowDown', 'ArrowUp', 'Home'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const r = rows();
    if (!r) return;
    if (held && held.sid !== r.sid) flush();
    const n = e.key === 'Home' ? r.need : Math.max(r.need, r.now + (e.key === 'ArrowDown' ? 1 : -1));
    if (e.key === 'Home') flush();
    if (n === r.now) return;
    if (!held) held = { sid: r.sid, before: snap() };
    set(r.sid, n);
    markRowHandle(chrome, n, r.need);
    if (e.key === 'Home') { flush(); return; }
    clearTimeout(timer);
    timer = setTimeout(flush, ROW_KEYS_PAUSE);
  });
  chrome.addEventListener('focusout', (e) => { if (e.target.closest?.('.sc-rows')) flush(); });
  return { flush };
}
