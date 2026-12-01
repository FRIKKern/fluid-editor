// Autosave's wait and its leave save (ours, not read on the oracle; auto-save.js binds them). The switch's chevron opens a
// list: After 10 seconds, 30 seconds, 1 minute or 5 minutes, and a 'Save when I leave this tab' switch, on at first.
// Both are kept in this browser for every page ('fe-autosave-ms' and 'fe-autosave-leave'); any other positive number in
// 'fe-autosave-ms' is kept as is, so a check can wait 200 ms. A pick stores nothing in the page and takes no undo step.
export const AUTOSAVE_DELAYS = [[10000, 'After 10 seconds'], [30000, 'After 30 seconds'], [60000, 'After 1 minute'], [300000, 'After 5 minutes']];
export const DELAY_KEY = 'fe-autosave-ms';
export const LEAVE_KEY = 'fe-autosave-leave';
const DEFAULT = 30000;

const read = (store, k) => { try { return store.getItem(k); } catch { return null; } };

// The kept wait in ms: a positive number in the store, else 30 s (a store that throws or holds no number too).
export function keptDelay(store) {
  const n = Number(read(store, DELAY_KEY));
  return Number.isFinite(n) && n > 0 ? n : DEFAULT;
}

// 'Save when I leave this tab': on unless the store says '0'.
export const keptLeave = (store) => read(store, LEAVE_KEY) !== '0';

// Leaving the tab saves at once only with Autosave and its leave switch on, unsaved changes, and nothing held or being written.
export const leaveSave = ({ on, leave, dirty, busy }) => !!(on && leave && dirty && !busy);

// The chevron's list: the four waits as radio rows, the picked one checked, then the leave switch.
export function delayListHtml(picked, leave = true) {
  const rows = AUTOSAVE_DELAYS.map(([ms, label]) => `<button type="button" class="as-row" role="menuitemradio" tabindex="-1" data-ms="${ms}" aria-checked="${ms === picked}">${label}</button>`).join('');
  return `${rows}<span class="as-sep" aria-hidden="true"></span><button type="button" class="as-row" role="menuitemcheckbox" tabindex="-1" data-leave aria-checked="${!!leave}">Save when I leave this tab</button>`;
}

// The chevron after the switch and its list (role menu). Arrows, Home, End, Enter, Space and Escape as the Desktop width
// list's (desk-width.js); a press outside closes it. changed() runs after each pick.
export function bindDelayList({ toggle, store, changed }) {
  let ms = keptDelay(store), leave = keptLeave(store);
  const chev = document.createElement('button');
  chev.type = 'button';
  chev.className = 'tb-autosave-more';
  chev.dataset.dev = '';
  chev.setAttribute('aria-label', 'Autosave options');
  chev.setAttribute('aria-haspopup', 'menu');
  chev.setAttribute('aria-expanded', 'false');
  chev.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const menu = document.createElement('div');
  menu.className = 'as-menu';
  menu.dataset.dev = '';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Autosave');
  menu.hidden = true;
  toggle.after(chev, menu);
  const rows = () => [...menu.querySelectorAll('.as-row')];
  const write = (k, v) => { try { store.setItem(k, v); } catch { /* a blocked store: the pick holds for this tab only */ } };
  const close = (focusChev) => {
    if (menu.hidden) return;
    menu.hidden = true;
    chev.setAttribute('aria-expanded', 'false');
    if (focusChev) chev.focus();
  };
  const open = () => {
    menu.innerHTML = delayListHtml(ms, leave);
    const r = chev.getBoundingClientRect();
    menu.style.left = `${Math.round(r.left)}px`;
    menu.style.top = `${Math.round(r.bottom + 4)}px`;
    menu.hidden = false;
    chev.setAttribute('aria-expanded', 'true');
    (rows().find((o) => o.dataset.ms && o.getAttribute('aria-checked') === 'true') || rows()[0]).focus();
  };
  const pick = (row) => {
    if (row.dataset.ms) { ms = Number(row.dataset.ms); write(DELAY_KEY, String(ms)); close(true); }
    else { leave = !leave; write(LEAVE_KEY, leave ? '1' : '0'); row.setAttribute('aria-checked', String(leave)); }
    changed();
  };
  chev.addEventListener('click', () => (menu.hidden ? open() : close(false)));
  chev.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    if (menu.hidden) open(); else close(true);
  });
  menu.addEventListener('click', (e) => { const o = e.target.closest('.as-row'); if (o) pick(o); });
  menu.addEventListener('keydown', (e) => {
    const all = rows(), at = all.indexOf(document.activeElement);
    let to = null;
    if (e.key === 'ArrowDown') to = Math.min(at + 1, all.length - 1);
    else if (e.key === 'ArrowUp') to = Math.max(at - 1, 0);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = all.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (at >= 0) pick(all[at]); return; }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    else if (e.key === 'Tab') { close(false); return; }
    else return;
    e.preventDefault(); e.stopPropagation();
    all[to].focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!chev.contains(e.target) && !menu.contains(e.target)) close(false); });
  return { get ms() { return ms; }, get leave() { return leave; } };
}
