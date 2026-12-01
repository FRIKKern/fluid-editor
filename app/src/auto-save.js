// Autosave (ours, not read on the oracle): a switch beside Save. With it on, the page is saved as Save does, the delay
// picked in the chevron's list (autosave-delay.js; 30 s at first) after the last undo step. Never while a block is held, a text
// is being written or Preview is on: it waits for those to end, then saves. Save's tip then reads 'Saved automatically at
// 14:32'. The switch is kept in this browser for every page, off at first. A save that fails turns the switch's mark red
// until a save works. The editor hands in save() (Save's own path, true when kept), dirty() and busy(), and calls
// watch(steps) from its updateUi with a count that changes on every undo step. With 'Save when I leave this tab' on (the
// default), hiding the tab or leaving the window saves at once when unsaved and nothing is held or written; the tip then
// reads 'Saved automatically when you left at 14:32'.
import { keptDelay, keptLeave, leaveSave, bindDelayList } from './autosave-delay.js';
const KEY = 'fe-autosave';
const TIP = 'Save Changes';
const clock = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function bindAutoSave({ toggle, saveButton, save, dirty, busy, store = localStorage }) {
  const read = (k) => { try { return store.getItem(k); } catch { return null; } };
  let on = read(KEY) === '1', timer = 0, last = null;
  const delay = () => keptDelay(store);
  const show = () => { toggle.setAttribute('aria-checked', String(on)); toggle.classList.toggle('is-on', on); };
  const fail = (bad) => toggle.classList.toggle('is-failed', bad);
  const arm = (ms) => { clearTimeout(timer); timer = on ? setTimeout(fire, ms) : 0; };
  let writing = false; // a save still being written: no second one beside it
  const write = (how) => { writing = true; return Promise.resolve(save()).then((kept) => { // Save may wait for the picture store (picture-store.js)
    fail(!kept);
    if (kept) saveButton.dataset.tip = `Saved automatically ${how}at ${clock(new Date())}`;
  }).finally(() => { writing = false; }); };
  function fire() {
    timer = 0;
    if (!on || !dirty()) return;
    if (busy() || writing) { arm(250); return; } // a held block, an open text or Preview: try again when it ends
    write('');
  }
  function left() {
    if (writing || !leaveSave({ on, leave: keptLeave(store), dirty: dirty(), busy: busy() })) return;
    clearTimeout(timer); timer = 0;
    write('when you left ');
  }
  bindDelayList({ toggle, store, picked: () => { if (timer) arm(delay()); } }); // the chevron's list: a new wait counts from now
  document.addEventListener('visibilitychange', () => { if (document.hidden) left(); });
  window.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) left(); }, 0)); // focus into the canvas frame is not a leave

  toggle.addEventListener('click', () => {
    on = !on;
    try { store.setItem(KEY, on ? '1' : '0'); } catch { /* a blocked store: the switch holds for this tab only */ }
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
