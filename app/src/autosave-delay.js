// Autosave's wait and its leave save (ours, not read on the oracle): the small chevron beside the Autosave switch
// (auto-save.js) opens a list of waits and a 'Save when I leave this tab' switch. Both are kept in this browser for every
// page; nothing goes into the page and no undo step is made. Pure parts here, so check-chrome.mjs can read them in node.
export const AUTOSAVE_DELAYS = [
  [10000, 'After 10 seconds'],
  [30000, 'After 30 seconds'],
  [60000, 'After 1 minute'],
  [300000, 'After 5 minutes'],
];
export const DELAY_KEY = 'fe-autosave-ms'; // any wait above 0 is kept, so a check may set a short one
export const LEAVE_KEY = 'fe-autosave-leave'; // '0' turns the leave save off; on at first
const DEFAULT_DELAY = 30000;

const read = (store, key) => { try { return store.getItem(key); } catch { return null; } };

// The wait this browser kept, or 30 seconds when it holds none, holds no number or cannot be read.
export function keptDelay(store) {
  const n = Number(read(store, DELAY_KEY));
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DELAY;
}

export const keptLeave = (store) => read(store, LEAVE_KEY) !== '0';

// Leaving the tab saves at once: Autosave and its leave save on, unsaved changes, nothing held or being written.
export const leaveSave = ({ on, leave, dirty, busy }) => !!(on && leave && dirty && !busy);

// The chevron's list: one row per wait, the picked one checked, then the leave switch.
export function delayListHtml(picked, leave = true) {
  const rows = AUTOSAVE_DELAYS.map(([ms, label]) =>
    `<button type="button" class="as-delay-row" role="menuitemradio" data-ms="${ms}" aria-checked="${ms === picked}">${label}</button>`).join('');
  return `${rows}<div class="as-delay-line" role="separator"></div>`
    + `<button type="button" class="as-delay-row as-leave" role="menuitemcheckbox" data-leave aria-checked="${!!leave}">Save when I leave this tab</button>`;
}
