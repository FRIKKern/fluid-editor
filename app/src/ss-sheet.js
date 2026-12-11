// Site Styles in a window under 768 px (ours; the oracle's panel was read in a 1600 window, parity/findings/SITESTYLES.json).
// The measured side panel takes 320 px and boxes the editor 16 px in, which at 390 left the canvas 54 px wide, broke its words
// mid-word and pushed the top bar under the panel. Here the panel is a sheet over the canvas instead: as wide as the window,
// from the top bar's bottom edge down, with its own header (the name and Done). The top bar and the canvas stay as they were
// under it, dimmed by a scrim and inert. While it is open the focus stays in it (Tab and Shift+Tab go round the sheet and any
// of its popovers that is open); Done, Escape at the top level or a press on the scrim closes it and gives the focus back to
// the Site Styles button (Escape in a level below goes back one level). From 768 px up the panel is the measured one, and only
// Escape from inside it applies (the same way).
export const SHEET_QUERY = '(max-width: 767.98px)';
const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const sheetHeadHtml = () => '<div class="ss-sheet-head"><span class="ss-sheet-name">Site Styles</span><button type="button" class="ss-done" data-ss="close">Done</button></div>';

// panel: #site-styles. toggle: the top bar's Site Styles button. scrim: the dim layer under the sheet. under: what the sheet
// covers (made inert). pops: Site Styles' popovers outside the panel. topBar: the sheet starts at its bottom edge.
// close(): closes Site Styles as its Close does.
export function bindSsSheet({ panel, toggle, scrim, under, pops, topBar, close }) {
  const mq = window.matchMedia(SHEET_QUERY);
  let open = false, sheet = false;
  const head = () => panel.querySelector(':scope > .ss-sheet-head');
  const place = () => document.documentElement.style.setProperty('--ss-sheet-top', `${Math.round(topBar.getBoundingClientRect().bottom)}px`);
  // After each redraw of the panel: the header goes back in first.
  const decorate = () => { if (sheet && !head()) panel.insertAdjacentHTML('afterbegin', sheetHeadHtml()); };
  const apply = () => {
    sheet = open && mq.matches;
    scrim.hidden = !sheet;
    for (const el of under) el.inert = sheet;
    if (sheet) { panel.setAttribute('aria-modal', 'true'); place(); decorate(); }
    else { panel.removeAttribute('aria-modal'); head()?.remove(); }
  };
  // Escape in a level below the top (Fonts > Headings, a button type...) is its Back: one level up, the focus on the row that
  // opened the level left (the Back's keyed click, editor.js ssKeyFocus). Only at the top does it close Site Styles (scout 8;
  // before, Escape anywhere closed the whole panel, which then reopened at the top).
  const escape = () => { const back = panel.querySelector('[data-ss-back]'); if (back) back.click(); else close(); };
  const focusables = () => [panel, ...pops].filter((p) => !p.hidden).flatMap((p) => [...p.querySelectorAll(FOCUSABLE)]).filter((e) => e.getClientRects().length && !e.closest('[hidden], [inert]'));
  mq.addEventListener('change', apply);
  window.addEventListener('resize', () => { if (sheet) place(); });
  scrim.addEventListener('click', () => { if (sheet) close(); });
  // Bubbling, last: a list, a popover or a question inside Site Styles takes its own Escape or Tab first.
  window.addEventListener('keydown', (e) => {
    if (!sheet || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); escape(); return; }
    if (e.key !== 'Tab') return;
    const all = focusables();
    if (!all.length) return;
    const at = all.indexOf(document.activeElement);
    const to = at < 0 ? (e.shiftKey ? all.length - 1 : 0) : e.shiftKey ? (at === 0 ? all.length - 1 : null) : (at === all.length - 1 ? 0 : null);
    if (to === null) return;
    e.preventDefault();
    all[to].focus();
  });
  // From 768 px up Escape with the focus in the side panel closes it too, and the close gives the focus back to the Site
  // Styles button, as the sheet's does (scout 5; before, Escape did nothing there). Heard on the panel's parent: every
  // listener in the panel (an open list, a field) takes its own Escape first, and the editor's Escape on the document (which
  // lets a selected block go) never sees this one.
  panel.parentElement.addEventListener('keydown', (e) => {
    if (!open || sheet || e.key !== 'Escape' || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !panel.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    escape();
  });
  return {
    get sheet() { return sheet; },
    decorate,
    // A popover placed for the side panel may rise over the sheet's header and Done: it starts under the header instead,
    // and one with a set height (a pack popover) ends 16 px above the window's bottom.
    fit(pop) {
      if (!sheet || pop.hidden) return;
      const min = Math.round(panel.getBoundingClientRect().top) + 8;
      if (pop.getBoundingClientRect().top >= min) return;
      pop.style.top = `${min}px`;
      if (pop.style.height) pop.style.height = `${Math.max(120, Math.min(parseFloat(pop.style.height), window.innerHeight - 16 - min))}px`;
    },
    // Site Styles opened or closed. Opening as a sheet puts the focus on Done; closing one gives it back to the button.
    set(on) {
      const was = sheet;
      open = on;
      apply();
      if (sheet && !was) panel.querySelector('.ss-done')?.focus({ preventScroll: true });
      if (was && !on) toggle.focus({ preventScroll: true });
    },
  };
}
