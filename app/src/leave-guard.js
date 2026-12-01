// Leaving the editor's tab (close, reload, a link away) with changes Save has not kept makes the browser ask first.
// Ours: the oracle's own Exit question covers the editor's Exit button only (parity/findings/EXIT.json).
// isDirty() is the test that turns Save on; a clean page leaves without a question.
export function guardLeave(win, isDirty) {
  win.addEventListener('beforeunload', (e) => { if (isDirty()) e.preventDefault(); });
}
