// Autosave's wait and its leave save (ours, not read on the oracle; auto-save.js binds them). A small chevron beside the
// switch opens a list: After 10 seconds, 30 seconds, 1 minute or 5 minutes, and a 'Save when I leave this tab' switch.
// Both are kept in this browser for every page (the wait under 'fe-autosave-ms', which the check also sets to a short
// wait; the leave switch under 'fe-autosave-leave', on unless '0'). Picking stores nothing in the page and takes no step.
export const AUTOSAVE_DELAYS = [[10000, 'After 10 seconds'], [30000, 'After 30 seconds'], [60000, 'After 1 minute'], [300000, 'After 5 minutes']];
export const DEFAULT_DELAY = 30000;
export const DELAY_KEY = 'fe-autosave-ms';
export const LEAVE_KEY = 'fe-autosave-leave';

// The kept wait in ms: any positive number in the store, else the default (an empty, a wrong or a blocked store).
export function keptDelay(store) {
  let n = NaN;
  try { n = Number(store.getItem(DELAY_KEY)); } catch { /* a blocked store */ }
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DELAY;
}

// The leave switch as kept: on unless turned off.
export function keptLeave(store) {
  try { return store.getItem(LEAVE_KEY) !== '0'; } catch { return true; }
}

// Leaving the tab saves at once with Autosave on, the leave switch on, unsaved changes and nothing held or being written.
export function leaveSave({ on, leave, dirty, busy }) {
  return !!(on && leave && dirty && !busy);
}

// The chevron's list: the four waits, the picked one checked, then the leave switch.
export function delayListHtml(picked, leave = true) {
  const rows = AUTOSAVE_DELAYS.map(([ms, words]) => `<button type="button" class="as-row" role="menuitemradio" data-as-delay="${ms}" aria-checked="${ms === picked}">${words}</button>`);
  rows.push(`<button type="button" class="as-row as-leave" role="menuitemcheckbox" data-as-leave aria-checked="${!!leave}">Save when I leave this tab</button>`);
  return rows.join('');
}

// The chevron after the switch and its list (fixed under the chevron, on the body). A pick keeps the wait or the leave
// switch and calls picked(); a press outside or Escape closes it.
export function bindDelayList({ toggle, store, picked }) {
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'tb-autosave-more';
  more.setAttribute('aria-label', 'Autosave options');
  more.setAttribute('aria-haspopup', 'menu');
  more.setAttribute('aria-expanded', 'false');
  more.dataset.tip = 'Autosave options';
  more.dataset.dev = '';
  const list = document.createElement('div');
  list.className = 'as-list';
  list.setAttribute('role', 'menu');
  list.setAttribute('aria-label', 'Autosave');
  list.hidden = true;
  toggle.after(more);
  document.body.append(list);
  const keep = (k, v) => { try { store.setItem(k, v); } catch { /* a blocked store: this tab only */ } };
  const draw = () => { list.innerHTML = delayListHtml(keptDelay(store), keptLeave(store)); };
  const close = () => { list.hidden = true; more.setAttribute('aria-expanded', 'false'); };
  more.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!list.hidden) { close(); return; }
    draw();
    const r = more.getBoundingClientRect();
    list.style.left = `${Math.round(r.left)}px`;
    list.style.top = `${Math.round(r.bottom + 4)}px`;
    list.hidden = false;
    more.setAttribute('aria-expanded', 'true');
  });
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.as-row');
    if (!row) return;
    if (row.dataset.asDelay) keep(DELAY_KEY, row.dataset.asDelay);
    else keep(LEAVE_KEY, keptLeave(store) ? '0' : '1');
    draw();
    picked();
  });
  document.addEventListener('pointerdown', (e) => { if (!list.hidden && !list.contains(e.target) && e.target !== more) close(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) { close(); more.focus(); } });
}
