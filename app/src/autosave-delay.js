// Autosave's wait and its leave save (ours, not read on the oracle): a small chevron beside the Autosave switch opens a
// list, After 10 seconds, After 30 seconds, After 1 minute, After 5 minutes, then a Save when I leave this tab switch.
// Both are kept in this browser for every page ('fe-autosave-ms', 'fe-autosave-leave'); a pick changes nothing in the
// page and takes no undo step. Leave is on at first: with Autosave on, hiding the editor's tab or moving to another
// window saves at once when there is something to save and nothing held or being written (auto-save.js).
export const AUTOSAVE_DELAYS = [[10000, 'After 10 seconds'], [30000, 'After 30 seconds'], [60000, 'After 1 minute'], [300000, 'After 5 minutes']];
export const DEFAULT_DELAY = 30000;
const MS = 'fe-autosave-ms', LEAVE = 'fe-autosave-leave';
const read = (store, k) => { try { return store.getItem(k); } catch { return null; } };
const write = (store, k, v) => { try { store.setItem(k, v); } catch { /* a blocked store: it holds for this tab only */ } };

// The kept wait in ms: any positive number (the browser check keeps 200), else the default.
export function keptDelay(store) { const n = Number(read(store, MS)); return Number.isFinite(n) && n > 0 ? n : DEFAULT_DELAY; }
export const keptLeave = (store) => read(store, LEAVE) !== '0';

// Whether leaving the tab saves now: Autosave on, leave on, unsaved changes and nothing held or being written.
export function leaveSave({ on, leave, dirty, busy }) { return !!(on && leave && dirty && !busy); }

export function delayListHtml(picked, leave = true) {
  const rows = AUTOSAVE_DELAYS.map(([ms, name]) => `<button type="button" class="as-opt" role="menuitemradio" aria-checked="${ms === picked}" data-ms="${ms}">${name}</button>`).join('');
  return `${rows}<div class="as-sep" role="separator"></div><button type="button" class="as-opt as-leave" role="menuitemcheckbox" aria-checked="${!!leave}" data-leave><span class="as-switch" aria-hidden="true"></span>Save when I leave this tab</button>`;
}

// The chevron after the switch and its list. picked(ms) and leaveSet(on) tell auto-save.js; the list keeps its keys
// to itself, so the editor's shortcuts do not take them.
export function bindDelayList({ toggle, store, picked, leaveSet }) {
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'tb-autosave-more';
  more.dataset.dev = '';
  more.setAttribute('aria-label', 'Autosave options');
  more.setAttribute('aria-haspopup', 'menu');
  more.setAttribute('aria-expanded', 'false');
  more.innerHTML = '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 3.5l3 3 3-3"/></svg>';
  const list = document.createElement('div');
  list.className = 'as-list';
  list.setAttribute('role', 'menu');
  list.setAttribute('aria-label', 'Autosave');
  list.dataset.dev = '';
  list.hidden = true;
  toggle.after(more);
  document.body.append(list);
  const items = () => [...list.querySelectorAll('.as-opt')];
  const close = (focus) => { if (list.hidden) return; list.hidden = true; more.setAttribute('aria-expanded', 'false'); if (focus) more.focus(); };
  const open = () => {
    list.innerHTML = delayListHtml(keptDelay(store), keptLeave(store));
    const r = more.getBoundingClientRect();
    list.hidden = false;
    // Kept 8px inside the window: in the View menu on a phone the chevron is near the right edge (view-menu.js).
    list.style.left = `${Math.round(Math.max(8, Math.min(r.left, innerWidth - 8 - list.offsetWidth)))}px`;
    list.style.top = `${Math.round(r.bottom + 6)}px`;
    more.setAttribute('aria-expanded', 'true');
    (items().find((o) => o.getAttribute('aria-checked') === 'true') || items()[0]).focus();
  };
  const choose = (o) => {
    if (o.hasAttribute('data-leave')) {
      const on = o.getAttribute('aria-checked') !== 'true';
      write(store, LEAVE, on ? '1' : '0');
      o.setAttribute('aria-checked', String(on));
      leaveSet(on);
      return;
    }
    const ms = Number(o.dataset.ms);
    write(store, MS, String(ms));
    close(true);
    picked(ms);
  };
  more.addEventListener('click', () => (list.hidden ? open() : close(false)));
  list.addEventListener('click', (e) => { const o = e.target.closest('.as-opt'); if (o) choose(o); });
  list.addEventListener('keydown', (e) => {
    const all = items(), at = all.indexOf(document.activeElement);
    e.stopPropagation();
    if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.preventDefault(); close(e.key === 'Escape'); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (at >= 0) choose(all[at]); return; }
    const to = { ArrowDown: Math.min(at + 1, all.length - 1), ArrowUp: Math.max(at - 1, 0), Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    all[to].focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!list.contains(e.target) && !more.contains(e.target)) close(false); });
}
