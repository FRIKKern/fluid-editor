// The Code Editor view's keys (code-view-prefs.js), read apart from the page so a check can ask them. Alt+Z (Option+Z on a
// Mac, as other code editors use) flips Wrap; it is read by e.code, since Option+Z's key is Ω. Cmd+=, Cmd+- and Cmd+0
// (Ctrl off a Mac) make the text bigger, smaller or the size it has always had. Anything else is null.
export function viewKeyOf(e, mac) {
  if (e.altKey) {
    return !e.metaKey && !e.ctrlKey && !e.shiftKey && (e.code === 'KeyZ' || (!e.code && /^z$/i.test(e.key || ''))) ? 'wrap' : null;
  }
  const keys = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
  if (!keys) return null;
  if (e.code === 'Equal' || e.key === '=' || e.key === '+') return 'bigger';
  if (e.code === 'Minus' || e.key === '-') return 'smaller';
  if (!e.shiftKey && (e.code === 'Digit0' || e.key === '0')) return 'reset';
  return null;
}
