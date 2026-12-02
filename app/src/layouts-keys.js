// View Layouts from the keyboard (J14). Ours, not read on the oracle. ArrowDown and ArrowUp move the focus between the tiles
// that are built (the greyed ones are skipped), Home and End go to the first and the last; Enter or Space picks the focused
// tile, as a press does, and the focus stays on it when the panel is drawn again. Escape still closes the panel.
const built = (panel) => [...panel.querySelectorAll('.lo-tile[data-layout]')].filter((t) => !t.disabled);
// Keys that would reach the editor's own block keys stay in the panel.
const HELD = new Set(['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Backspace', 'Delete']);

export function layoutsPanelKeys(panel) {
  const doc = panel.ownerDocument;
  const go = (t) => { if (!t) return; t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest' }); };
  panel.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !e.target.closest?.('.lo-tile')) return;
    const list = built(panel), n = list.length, at = list.indexOf(doc.activeElement);
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) {
      e.preventDefault();
      go(list[at < 0 ? 0 : Math.max(0, Math.min(n - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))]);
    } else if ((e.key === 'Home' || e.key === 'End') && n) { e.preventDefault(); go(list[e.key === 'Home' ? 0 : n - 1]); }
    else if (!HELD.has(e.key)) return;
    e.stopPropagation();
  });
  // After the editor's own click: a key press (detail 0) redrew the tiles; the focus goes back to the same one.
  panel.addEventListener('click', (e) => {
    const n = e.target.closest?.('.lo-tile[data-layout]')?.dataset.layout;
    if (e.detail !== 0 || n == null || panel.hidden) return;
    panel.querySelector(`.lo-tile[data-layout="${n}"]`)?.focus({ preventScroll: true });
  });
}
