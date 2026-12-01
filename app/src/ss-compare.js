// Compare in Site Styles (ours; not read on the oracle): while the button is held, the canvas draws the site's styles as
// they were when the panel opened. As pack-preview.js does, only the canvas's site-styles elements are swapped: the model,
// the undo stack and the panel's rows stay as they are. Letting go, Escape or the pointer leaving puts the page back.

// getDoc: the canvas document. getStyles: the model's site styles now. head: siteStylesHead. onSwap: called after each swap.
export function styleCompare({ getDoc, getStyles, head, onSwap = () => {} }) {
  let base = null, shown = null; // base: the styles' JSON at open; shown: { added, hidden }
  const now = () => JSON.stringify(getStyles() ?? null);
  function release() {
    if (!shown) return false;
    for (const el of shown.added) el.remove();
    for (const s of shown.hidden) s.disabled = false;
    shown = null;
    return true;
  }
  return {
    // The panel opened: what it shows now is what Compare goes back to.
    open() { release(); base = now(); },
    // Off until a style has changed since the panel opened.
    get changed() { return base !== null && now() !== base; },
    hold() {
      const doc = getDoc();
      if (shown || !doc || !this.changed) return false;
      const hidden = [...doc.head.querySelectorAll('style[data-fe-site-styles]')].filter((s) => !s.disabled);
      const tpl = doc.createElement('template');
      tpl.innerHTML = head(JSON.parse(base));
      const added = [...tpl.content.children];
      // Marked as Compare's own, so a redraw of the site's styles never takes them for its own.
      for (const el of added) { el.removeAttribute('data-fe-site-styles'); el.setAttribute('data-fe-ss-compare', ''); }
      doc.head.append(...added);
      for (const s of hidden) s.disabled = true;
      shown = { added, hidden };
      onSwap();
      return true;
    },
    end() { if (release()) { onSwap(); return true; } return false; },
    get active() { return !!shown; },
    // The styles as they were at open, for the changes list (ss-changes.js); null before the panel opened.
    get base() { return base === null ? null : JSON.parse(base); },
  };
}
