// Which Code Editor view key a keydown is (ours, not read on the oracle; code-view-prefs.js acts on it): Alt+Z (Option+Z on
// a Mac, as other code editors use) flips Wrap; Cmd+=, Cmd+- and Cmd+0 (Ctrl off a Mac) make the text bigger, smaller or
// as it always was. Option+Z types Ω on a Mac, so Z is read from e.code, not e.key. Anything else is null.
export function viewKeyOf(e, mac) {
  if (!e) return null;
  if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.code === 'KeyZ' || (!e.code && e.key?.toLowerCase() === 'z'))) return 'wrap';
  const keys = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
  if (!keys || e.altKey) return null;
  if (e.code === 'Equal' || e.key === '=' || e.key === '+') return 'bigger';
  if (e.code === 'Minus' || e.key === '-') return 'smaller';
  if (!e.shiftKey && (e.code === 'Digit0' || e.key === '0')) return 'reset';
  return null;
}
