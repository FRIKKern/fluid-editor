// The keys that page a scroller do nothing with the focus on a block's panel itself (parity/findings/CAP-T12PANELKEYS.json,
// R1 and R2): Space, PageDown, End, PageUp and Home on the oracle's Block Editor Form, as Edit opens it, leave its scroller
// where it was, the focus on the form, Undo and Redo, the page and the blocks as they were. Ours scrolls #block-panel itself,
// so the browser's own paging would move it; this stops that default. Only the bare keys were read (no Shift, Meta, Ctrl or
// Alt), and only with the focus on the panel: a field, a tab or a button inside it keeps what the browser does there.
const PAGING = new Set([' ', 'PageDown', 'PageUp', 'End', 'Home']);
export function holdPanelPaging(panel) {
  panel.addEventListener('keydown', (e) => {
    if (e.target === panel && PAGING.has(e.key) && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) e.preventDefault();
  });
}
