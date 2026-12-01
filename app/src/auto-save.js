// Autosave (ours, not read on the oracle): a switch beside Save. With it on, the page is saved as Save does, the delay
// picked in its chevron's list (autosave-delay.js: 10 s, 30 s at first, 1 min or 5 min, kept in this browser) after the last
// undo step. With Save when I leave this tab on (at first), hiding the tab or leaving the window saves at once. Never while a block is held, a text
// is being written or Preview is on: it waits for those to end, then saves. Save's tip then reads 'Saved automatically at
// 14:32'. The switch is kept in this browser for every page, off at first. A save that fails turns the switch's mark red
// until a save works. The editor hands in save() (Save's own path, true when kept), dirty() and busy(), and calls
// watch(steps) from its updateUi with a count that changes on every undo step.
const KEY = 'fe-autosave';
const TIP = 'Save Changes';
import { keptDelay, leaveSave, delayListHtml, DELAY_KEY, LEAVE_KEY } from './autosave-delay.js';
const clock = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function bindAutoSave({ toggle, saveButton, save, dirty, busy, store = localStorage }) {
  const read = (k) => { try { return store.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { store.setItem(k, v); } catch { /* a blocked store: it holds for this tab only */ } };
  let on = read(KEY) === '1', timer = 0, last = null, ms = keptDelay(store), leave = read(LEAVE_KEY) !== '0';
  const delay = () => ms;
  const show = () => { toggle.setAttribute('aria-checked', String(on)); toggle.classList.toggle('is-on', on); };
  const fail = (bad) => toggle.classList.toggle('is-failed', bad);
  const arm = (ms) => { clearTimeout(timer); timer = on ? setTimeout(fire, ms) : 0; };
  let writing = false;
  const keep = (how) => { writing = true; Promise.resolve(save()).then((kept) => { // Save may wait for the picture store (picture-store.js)
    writing = false; fail(!kept);
    if (kept) saveButton.dataset.tip = `Saved automatically ${how}at ${clock(new Date())}`;
  }, () => { writing = false; fail(true); }); };
  function fire() {
    timer = 0;
    if (!on || !dirty()) return;
    if (busy() || writing) { arm(250); return; } // a held block, an open text or Preview: try again when it ends
    keep('');
  }
  // Leaving the tab or the window (not for the canvas frame, which keeps the focus in this page) saves at once.
  const left = () => { if (leaveSave({ on, leave, dirty: dirty(), busy: busy() || writing })) { clearTimeout(timer); timer = 0; keep('when you left '); } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') left(); });
  window.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) left(); }, 0));
  // The chevron's list: the wait and the leave switch, kept in this browser; the page and the undo list are untouched.
  const more = document.createElement('button'), list = document.createElement('div');
  more.type = 'button'; more.className = 'tb-autosave-more'; more.dataset.dev = ''; more.setAttribute('aria-label', 'Autosave options');
  more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false');
  more.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  list.className = 'tb-autosave-list'; list.dataset.dev = ''; list.setAttribute('role', 'menu'); list.setAttribute('aria-label', 'Autosave'); list.hidden = true;
  toggle.after(more, list);
  const fill = () => { list.innerHTML = delayListHtml(ms, leave); };
  const close = () => { list.hidden = true; more.setAttribute('aria-expanded', 'false'); };
  more.addEventListener('click', () => {
    if (!list.hidden) { close(); return; }
    fill(); const r = more.getBoundingClientRect(); list.style.left = `${r.left}px`; list.style.top = `${r.bottom + 4}px`;
    list.hidden = false; more.setAttribute('aria-expanded', 'true'); list.querySelector('[aria-checked="true"]')?.focus();
  });
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.as-row'); if (!row) return;
    if (row.hasAttribute('data-as-leave')) { leave = !leave; write(LEAVE_KEY, leave ? '1' : '0'); fill(); return; }
    ms = Number(row.dataset.asMs); write(DELAY_KEY, String(ms)); close(); more.focus();
    if (timer) arm(ms); // a wait under way starts again at the new length
  });
  list.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); more.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (!list.hidden && !list.contains(e.target) && !more.contains(e.target)) close(); }, true);
  toggle.addEventListener('click', () => {
    on = !on;
    write(KEY, on ? '1' : '0');
    show();
    if (on) arm(delay()); else { arm(0); fail(false); }
  });
  show();
  return {
    // A changed count is a new undo step: the wait starts again.
    watch(steps) { if (steps === last) return; const first = last === null; last = steps; if (!first) arm(delay()); },
    // Save pressed by hand: its tip is Save's own again, and a working save clears the red mark.
    saved(kept) { saveButton.dataset.tip = TIP; if (kept) fail(false); else if (on) fail(true); },
  };
}
