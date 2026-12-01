// Pack preview in Site Styles' popovers (ours; not read on the oracle): pointing at a pack tile, or focusing it, draws the
// canvas with that pack after a short pause. Only the canvas's site-styles elements are swapped: the model, the undo
// stack and the popover's own tiles stay as they are. One preview stands at a time; end() puts the page back.

// The site's styles after a tile's pick: what applyStylePick stores, and what a preview draws.
export function pickedStyles(styles, kind, v) {
  const st = { ...(styles || {}) };
  if (kind === 'theme') return { theme: v };
  // A popover's palette replaces the palette's own edits.
  if (kind === 'palette') delete st.colors;
  if (kind === 'button') delete st.buttons;
  if (kind === 'form') delete st.forms;
  const out = { ...st, [kind]: v };
  // A font pack sets the fonts, so the rows' own picks go (inferred: no pick is read).
  if (kind === 'font' && st.type) out.type = Object.fromEntries(Object.entries(st.type).map(([k, { family, ...rest }]) => [k, rest]));
  return out;
}

export const PREVIEW_DELAY = 150;

// getDoc: the canvas document. getStyles: the model's site styles now. head: siteStylesHead. onSwap: called after each swap.
export function packPreview({ getDoc, getStyles, head, onSwap = () => {} }) {
  let timer = 0, key = null, shown = null; // shown: { doc, added, hidden }
  function draw(kind, v) {
    const doc = getDoc();
    if (!doc) return;
    clear();
    const hidden = [...doc.head.querySelectorAll('style[data-fe-site-styles]')].filter((s) => !s.disabled);
    const tpl = doc.createElement('template');
    tpl.innerHTML = head(pickedStyles(getStyles(), kind, v));
    const added = [...tpl.content.children];
    // Marked as the preview's own, so a redraw of the site's styles never takes them for its own.
    for (const el of added) { el.removeAttribute('data-fe-site-styles'); el.setAttribute('data-fe-pack-preview', ''); }
    doc.head.append(...added);
    for (const s of hidden) s.disabled = true;
    shown = { doc, added, hidden };
    onSwap();
  }
  function clear() {
    if (!shown) return false;
    for (const el of shown.added) el.remove();
    for (const s of shown.hidden) s.disabled = false;
    shown = null;
    return true;
  }
  return {
    // A tile pointed at or focused: its pack shows after the pause; the same tile again changes nothing.
    hover(kind, v) {
      const k = `${kind}|${v}`;
      if (k === key) return;
      clearTimeout(timer);
      key = k;
      timer = setTimeout(() => draw(kind, v), PREVIEW_DELAY);
    },
    // The pointer or focus left, Escape, a pick, a close, or the site's styles changed: the page as it was.
    end() {
      clearTimeout(timer);
      key = null;
      if (clear()) onSwap();
    },
    get active() { return !!shown; },
  };
}
