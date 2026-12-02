// Where the focus goes as Escape closes Edit Section (parity/findings/CAP-T12SECESC.json, R1 and R2, both orders): from the
// panel itself back to the section's Edit Section button, from a tab inside the panel to the top bar's Save. Anywhere else
// (a field, the page) was not read. Ours: a slider or button inside the panel reached by the keys (:focus-visible) goes back
// as the panel itself does, so a keyboard walk ends on Edit Section (J14); elsewhere the focus is left where closing puts it.
// From the panel itself, the button only while the section's content box is on screen: once its top is scrolled more than
// 2.5 px above the frame's top, to Save (CAP-T12SECSCROLL.json, 9 sessions: a top at -2 or -1 px kept the button, -3 or -4
// went to Save, on a section under the site header and on one below it; CAP-T12SECABOVE.json H is one such case).
// Read in a window capture listener, before any other keydown handler: onKey's Escape draws the panel again, and a focused
// tab is gone by the time the panel closes. The target is found after closing, as the section's chrome may be drawn again.
let back = null;
export const SCROLLED_PAST = -2.5;
export function sectionEscapeFocus(active, panel, contentTop = null) {
  if (!panel || panel.hidden || !active) return null;
  const save = () => document.getElementById('save');
  if (active === panel) return contentTop !== null && contentTop < SCROLLED_PAST ? save : (chrome) => chrome.querySelector('[data-sc="edit"]');
  if (!panel.contains(active)) return null;
  if (active.matches('[data-sact="tab"]')) return save;
  if (active.matches('input[type="range"], button') && active.matches(':focus-visible')) return sectionEscapeFocus(panel, panel, contentTop);
  return null;
}
// The top of the section's content box in the page frame's view, or null when it is not drawn.
function contentTopOf(sid) {
  const d = document.getElementById('site-frame')?.contentDocument;
  const cw = d?.querySelector(`.page-section[data-section-id="${CSS.escape(String(sid))}"] .content-wrapper`);
  return cw ? cw.getBoundingClientRect().top : null;
}
// `open()` gives the id of the section whose panel is open, or a falsy value.
export function watchSectionEscape(panel, open) {
  window.addEventListener('keydown', (e) => {
    const sid = e.key === 'Escape' ? open() : null;
    back = sid ? sectionEscapeFocus(document.activeElement, panel, contentTopOf(sid)) : null;
  }, true);
}
export function takeSectionEscape() { const b = back; back = null; return b; }
