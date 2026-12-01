// Edit Form Fields' Add Field and Add Follow-Up tiles from the keyboard. Ours, not read on the oracle; as Add Block's grid
// (add-block-keys.js). The grid is one Tab stop: the focused tile holds tabindex 0, the rest -1. ArrowLeft and ArrowRight go
// one tile back or on, ArrowUp and ArrowDown a row, Home and End to the first and the last tile; a typed letter goes to the
// next kind whose name starts with it, round from the end. Enter or Space adds it as a press does, then added(tile) runs;
// Escape is Back's press. Add Field's Sets row (form-field-sets.js) is a grid of its own, moved the same way.
const TILE = '.bp-ff-tile', SET = '.bp-ff-set';
const groupOf = (el) => (el.matches?.(SET) ? SET : el.matches?.(TILE) ? TILE : null);

export function ffTileKeys(panel, added = () => {}) {
  const go = (b) => { if (b) { b.focus({ preventScroll: true }); b.scrollIntoView?.({ block: 'nearest' }); } };
  panel.addEventListener('focusin', (e) => {
    const g = groupOf(e.target);
    if (g) for (const b of panel.querySelectorAll(g)) b.tabIndex = b === e.target ? 0 : -1;
  });
  panel.addEventListener('keydown', (e) => {
    const g = groupOf(e.target);
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || !g) return;
    const list = [...panel.querySelectorAll(g)], n = list.length, at = list.indexOf(e.target);
    const top = list[0].getBoundingClientRect().top;
    const cols = Math.max(1, list.filter((b) => Math.abs(b.getBoundingClientRect().top - top) < 1).length);
    const k = e.key;
    if (k === 'Enter' || k === ' ') { e.preventDefault(); const t = list[at]; t.click(); added(t); }
    else if (k === 'Escape') { e.preventDefault(); panel.querySelector('[data-ff="back"]')?.click(); }
    else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); go(list[Math.min(n - 1, Math.max(0, at + (k === 'ArrowRight' ? 1 : -1)))]); }
    else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); go(list[at + (k === 'ArrowDown' ? cols : -cols)]); }
    else if (k === 'Home' || k === 'End') { e.preventDefault(); go(list[k === 'Home' ? 0 : n - 1]); }
    else if ([...k].length === 1 && k.trim()) {
      e.preventDefault();
      const c = k.toLowerCase();
      for (let i = 1; i <= n; i++) {
        const b = list[(at + i) % n];
        if (b.textContent.trim().toLowerCase().startsWith(c)) { go(b); break; }
      }
    } else return;
    // The editor's own keys (arrows move a selected block, Escape closes the panel) stay out of the grid.
    e.stopPropagation();
  });
}
