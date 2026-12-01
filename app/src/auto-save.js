// Autosave (ours, not read on the oracle): a switch beside Save. With it on, the page is saved as Save does, the picked
// wait (autosave-delay.js: 10 s, 30 s, 1 min or 5 min from the switch's chevron, or 'fe-autosave-ms' in local storage)
// after the last undo step. Never while a block is held, a text is being written or Preview is on: it waits for those to
// end, then saves. Save's tip then reads 'Saved automatically at 14:32'. With 'Save when I leave this tab' on (the
// default), hiding the editor's tab or leaving its window saves at once when there are unsaved changes and nothing is
// busy; the tip reads 'Saved automatically when you left at 14:32'. The switch, the wait and the leave save are kept in
// this browser for every page, Autosave off at first. A save that fails turns the switch's mark red until a save works.
// The editor hands in save() (Save's own path, true when kept), dirty() and busy(), and calls watch(steps) from its
// updateUi with a count that changes on every undo step.
import { keptDelay, keptLeave, leaveSave, delayListHtml, DELAY_KEY, LEAVE_KEY } from './autosave-delay.js';

const KEY = 'fe-autosave';
const TIP = 'Save Changes';
const clock = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function bindAutoSave({ toggle, saveButton, save, dirty, busy, store = localStorage }) {
  const read = (k) => { try { return store.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { store.setItem(k, v); } catch { /* a blocked store: it holds for this tab only */ } };
  let on = read(KEY) === '1', timer = 0, last = null, wait = null, leave = keptLeave(store), saving = false;
  const delay = () => wait ?? keptDelay(store); // read each time, so a wait set in the store holds at once
  const show = () => { toggle.setAttribute('aria-checked', String(on)); toggle.classList.toggle('is-on', on); };
  const fail = (bad) => toggle.classList.toggle('is-failed', bad);
  const arm = (ms) => { clearTimeout(timer); timer = on ? setTimeout(fire, ms) : 0; };
  const run = (words) => {
    saving = true;
    return Promise.resolve(save()).then((kept) => { // Save may wait for the picture store (picture-store.js)
      fail(!kept);
      if (kept) saveButton.dataset.tip = `Saved automatically ${words}${clock(new Date())}`;
    }).finally(() => { saving = false; });
  };
  function fire() {
    timer = 0;
    if (!on || !dirty()) return;
    if (busy() || saving) { arm(250); return; } // a held block, an open text or Preview: try again when it ends
    run('at ');
  }
  // Leaving the tab or the window: save now, so a closed laptop keeps the work.
  const left = () => {
    if (!leaveSave({ on, leave, dirty: dirty(), busy: busy() || saving })) return;
    clearTimeout(timer); timer = 0;
    run('when you left at ');
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') left(); });
  // A blur into the canvas frame keeps the document's focus; only a real leave of the window saves.
  window.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) left(); }, 0));
  toggle.addEventListener('click', () => {
    on = !on;
    write(KEY, on ? '1' : '0');
    show();
    if (on) arm(delay()); else { arm(0); fail(false); }
  });
  // The chevron's list (autosave-delay.js): a pick is kept in this browser; the page and the undo list are untouched.
  const chev = document.createElement('button');
  chev.type = 'button';
  chev.className = 'tb-autosave-chev';
  chev.dataset.dev = '';
  chev.dataset.tip = 'Autosave options';
  chev.setAttribute('aria-label', 'Autosave options');
  chev.setAttribute('aria-haspopup', 'menu');
  chev.setAttribute('aria-expanded', 'false');
  const list = document.createElement('div');
  list.className = 'as-delay-list';
  list.setAttribute('role', 'menu');
  list.setAttribute('aria-label', 'Autosave');
  list.dataset.dev = '';
  list.hidden = true;
  toggle.after(chev);
  document.body.append(list);
  const close = (focus) => { if (list.hidden) return; list.hidden = true; chev.setAttribute('aria-expanded', 'false'); if (focus) chev.focus(); };
  const open = () => {
    list.innerHTML = delayListHtml(delay(), leave);
    const r = chev.getBoundingClientRect();
    list.style.left = `${Math.round(r.left)}px`;
    list.style.top = `${Math.round(r.bottom + 4)}px`;
    list.hidden = false;
    chev.setAttribute('aria-expanded', 'true');
    (list.querySelector('[aria-checked="true"]') || list.querySelector('button')).focus();
  };
  chev.addEventListener('click', () => (list.hidden ? open() : close(false)));
  list.addEventListener('click', (e) => {
    const row = e.target.closest('button');
    if (!row) return;
    if (row.hasAttribute('data-leave')) {
      leave = !leave;
      write(LEAVE_KEY, leave ? '1' : '0');
      row.setAttribute('aria-checked', String(leave));
      return;
    }
    wait = Number(row.dataset.ms);
    write(DELAY_KEY, String(wait));
    if (timer) arm(wait); // a wait already running starts again at the new length
    close(true);
  });
  list.addEventListener('keydown', (e) => {
    const rows = [...list.querySelectorAll('button')], at = rows.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key === 'Tab') { close(false); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); return; } // the row's own click
    const to = e.key === 'ArrowDown' ? Math.min(at + 1, rows.length - 1) : e.key === 'ArrowUp' ? Math.max(at - 1, 0)
      : e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : null;
    if (to === null) return;
    e.preventDefault(); e.stopPropagation();
    rows[to].focus();
  });
  chev.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
  document.addEventListener('pointerdown', (e) => { if (!list.contains(e.target) && !chev.contains(e.target)) close(false); });
  show();
  return {
    // A changed count is a new undo step: the wait starts again.
    watch(steps) { if (steps === last) return; const first = last === null; last = steps; if (!first) arm(delay()); },
    // Save pressed by hand: its tip is Save's own again, and a working save clears the red mark.
    saved(kept) { saveButton.dataset.tip = TIP; if (kept) fail(false); else if (on) fail(true); },
  };
}
