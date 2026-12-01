// Autosave's wait and its leave-save (ours, auto-save.js): the delays its chevron lists, the one kept in this browser
// ('fe-autosave-ms'; any other positive count, as the check's 200, holds too), and whether leaving the tab saves at once.
export const AUTOSAVE_DELAYS = [[10000, 'After 10 seconds'], [30000, 'After 30 seconds'], [60000, 'After 1 minute'], [300000, 'After 5 minutes']];
export const DEFAULT_DELAY = 30000;
export const DELAY_KEY = 'fe-autosave-ms';
export const LEAVE_KEY = 'fe-autosave-leave';

export function keptDelay(store) {
  let n = NaN;
  try { n = Number(store.getItem(DELAY_KEY)); } catch { /* a blocked store: the default */ }
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DELAY;
}

// Hiding the tab saves at once: Autosave and its leave switch on, unsaved changes, nothing held or being written.
export const leaveSave = ({ on, leave, dirty, busy }) => !!(on && leave && dirty && !busy);

// The chevron's list: one row per delay, the picked one checked, then the leave switch.
export function delayListHtml(picked, leave = true) {
  const rows = AUTOSAVE_DELAYS.map(([ms, label]) => `<button type="button" role="menuitemradio" class="as-row" aria-checked="${ms === picked}" data-as-ms="${ms}"><span class="as-check" aria-hidden="true">${ms === picked ? '✓' : ''}</span>${label}</button>`).join('');
  return `${rows}<button type="button" role="menuitemcheckbox" class="as-row as-leave" aria-checked="${!!leave}" data-as-leave><span class="as-check" aria-hidden="true">${leave ? '✓' : ''}</span>Save when I leave this tab</button>`;
}
