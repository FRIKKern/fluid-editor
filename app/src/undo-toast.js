// The note at the canvas's foot after a removal (ours, not read on the oracle): 'Removed a section' or 'Removed 2 blocks'
// with an Undo button, for 6 seconds. Its Undo runs the editor's undo only while the removal is still the newest step;
// any later step, Escape or the time hides it. A [role=status] note, so a keyboard user hears what went; Undo is a Tab stop.
// show(text, { label, run, missed }) offers something else than Undo for the newest step. An offer has no time limit; a view
// it does not fit takes it away (drop), and missed() runs when another note of the same step is written over it.
export const UNDO_TOAST_MS = 6000;

// host: where the note sits; top: the undo stack's newest step now, as [depth, entry]; undo: the editor's undo.
export function undoToast({ host, top, undo, ms = UNDO_TOAST_MS }) {
  let el = null, at = null, timer = 0, offered = null, from = null; // from: where the focus was before the note had it
  const newest = () => { const [n, entry] = top(); return !!at && n === at[0] && entry === at[1]; };
  const hide = () => {
    clearTimeout(timer); timer = 0; at = offered = null;
    if (el && !el.hidden) { if (el.contains(document.activeElement)) { if (from?.isConnected) from.focus({ preventScroll: true }); else document.activeElement.blur(); } el.hidden = true; el.querySelector('span').textContent = ''; }
  };
  const make = () => {
    el = document.createElement('div');
    el.className = 'undo-toast';
    el.setAttribute('role', 'status');
    el.hidden = true;
    el.innerHTML = '<span></span><button type="button" class="undo-toast-btn">Undo</button>';
    el.querySelector('button').addEventListener('click', () => { const ok = newest(), run = offered?.run ?? undo; hide(); if (ok) run(); });
    el.addEventListener('focusin', (e) => { if (!el.contains(e.relatedTarget)) from = e.relatedTarget; });
    host.append(el);
  };
  return {
    // After the removal's commit: the step it made is the one Undo may take back.
    show(text, offer = null) {
      if (!el) make();
      clearTimeout(timer);
      at = top();
      offered?.missed?.();
      offered = offer;
      el.querySelector('span').textContent = text;
      el.querySelector('button').textContent = offer?.label ?? 'Undo';
      el.hidden = false;
      if (!offer) timer = setTimeout(hide, ms);
    },
    // Each update of the editor: a step after the removal, or its undo, hides the note.
    check() { if (at && !newest()) hide(); },
    key(e) { if (e.key === 'Escape' && at) hide(); },
    drop() { if (offered) hide(); },
    hide,
  };
}
