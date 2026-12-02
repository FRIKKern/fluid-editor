// The Code Editor view's keys (code-view-prefs.js), read apart from the page so a node check can ask them. Alt+Z
// (Option+Z on a Mac, which types Ω, so the key's code is read, not its letter) flips Wrap; Cmd+=, Cmd+- and Cmd+0
// (Ctrl off a Mac) step the text size or put it back. Anything else is null and goes on to the view as before.
export function viewKeyOf(e, mac) {
  if (e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) return e.code === 'KeyZ' || (!e.code && e.key?.toLowerCase() === 'z') ? 'wrap' : null;
  const keys = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
  if (!keys || e.altKey) return null;
  if (e.code === 'Equal' || e.key === '=' || e.key === '+') return 'bigger';
  if (e.code === 'Minus' || e.key === '-') return 'smaller';
  if (!e.shiftKey && (e.code === 'Digit0' || e.key === '0')) return 'reset';
  return null;
}
