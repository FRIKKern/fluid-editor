// Where the focus goes as Escape closes Edit Section (parity/findings/CAP-T12SECESC.json, R1 and R2, both orders): from the
// panel itself back to the section's Edit Section button, from a tab inside the panel to the top bar's Save. Anywhere else
// (a field, the page) was not read, so the focus is left where closing puts it.
// Read in a window capture listener, before any other keydown handler: onKey's Escape draws the panel again, and a focused
// tab is gone by the time the panel closes. The target is found after closing, as the section's chrome may be drawn again.
let back = null;
export function sectionEscapeFocus(active, panel) {
  if (!panel || panel.hidden || !active) return null;
  if (active === panel) return (chrome) => chrome.querySelector('[data-sc="edit"]');
  if (panel.contains(active) && active.matches('[data-sact="tab"]')) return () => document.getElementById('save');
  return null;
}
export function watchSectionEscape(panel, open) {
  window.addEventListener('keydown', (e) => { back = e.key === 'Escape' && open() ? sectionEscapeFocus(document.activeElement, panel) : null; }, true);
}
export function takeSectionEscape() { const b = back; back = null; return b; }
