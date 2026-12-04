// J12, J14: a block reached by Tab shows the hover ring and its name pill, as the pointer's hover does (U3), so a
// keyboard user sees where the focus is before selecting. The focused block is kept apart from the pointer's: a
// pointer hover on another block wins while the pointer moves, and the focused one comes back when the pointer
// leaves the canvas. Tab away, Escape, a press, or the focus leaving the canvas clears it. Preview draws nothing.
// setHover(bid) draws the ring (it leaves a selected block to its selection rings); hoverOf() is the block drawn now;
// section(sid) gives the block's section its hover outline, as the pointer's does.
const BLOCK = '.fluid-engine.is-editing > .fe-block';

export function bindFocusHover(doc, { setHover, hoverOf, preview, section = () => {} }) {
  let focused = null;
  const keyed = (el) => { try { return el.matches(':focus-visible'); } catch { return true; } };
  const clear = () => {
    const was = focused;
    focused = null;
    if (was && hoverOf() === was) setHover(null);
  };
  doc.addEventListener('focusin', (e) => {
    const el = e.target.closest?.(BLOCK);
    if (!el || preview() || !keyed(el)) { clear(); return; }
    focused = el.dataset.blockId;
    setHover(focused);
    const sid = el.closest('section')?.dataset.sectionId;
    if (sid) section(sid);
  });
  // Tab to another block sends its own focusin; anywhere else, or out of the canvas, ends it.
  doc.addEventListener('focusout', (e) => { if (!e.relatedTarget?.closest?.(BLOCK)) clear(); });
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') clear(); }, true);
  doc.addEventListener('pointerdown', clear, true);
  // After the editor's own leave (bound before this), which takes the pointer's ring away.
  doc.documentElement.addEventListener('pointerleave', () => {
    if (!focused || preview()) return;
    if (!doc.querySelector(`${BLOCK}[data-block-id="${focused}"]`)) { focused = null; return; }
    setHover(focused);
  });
  return { focused: () => focused, clear };
}
