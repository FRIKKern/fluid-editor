// Autosave's wait and its leave save (ours, not read on the oracle): the list under the switch's chevron (auto-save.js).
// The wait is kept in this browser for every page under 'fe-autosave-ms' (any number above 0 holds, so the check can use
// 200); a missing, unreadable or blocked store gives 30 s. 'Save when I leave this tab' is on unless the store holds '0'.
export const AUTOSAVE_DELAYS = [[10000, 'After 10 seconds'], [30000, 'After 30 seconds'], [60000, 'After 1 minute'], [300000, 'After 5 minutes']];
export const DELAY_KEY = 'fe-autosave-ms';
export const LEAVE_KEY = 'fe-autosave-leave';
const DEFAULT = 30000;

export function keptDelay(store) {
  try { const n = Number(store.getItem(DELAY_KEY)); return Number.isFinite(n) && n > 0 ? n : DEFAULT; } catch { return DEFAULT; }
}

export function keptLeave(store) {
  try { return store.getItem(LEAVE_KEY) !== '0'; } catch { return true; }
}

// Leaving the tab saves at once when Autosave and its leave save are on, the page has changes, and nothing is held,
// open or being written.
export function leaveSave({ on, leave, dirty, busy }) {
  return !!(on && leave && dirty && !busy);
}

export function delayListHtml(picked, leave = true) {
  const rows = AUTOSAVE_DELAYS.map(([ms, label]) => `<button type="button" role="menuitemradio" class="as-item" tabindex="-1" aria-checked="${ms === picked}" data-ms="${ms}"><span class="as-check" aria-hidden="true">${ms === picked ? '✓' : ''}</span>${label}</button>`).join('');
  return `<div class="as-list" role="menu" aria-label="Autosave">${rows}<span class="as-sep" aria-hidden="true"></span><button type="button" role="menuitemcheckbox" class="as-item" tabindex="-1" aria-checked="${!!leave}" data-leave><span class="as-check" aria-hidden="true">${leave ? '✓' : ''}</span>Save when I leave this tab</button></div>`;
}
