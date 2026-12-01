// Autosave (ours, not read on the oracle): a switch beside Save. With it on, the page is saved as Save does, the delay
// (20 s, or 'fe-autosave-ms' in local storage, for the check) after the last undo step. Never while a block is held, a text
// is being written or Preview is on: it waits for those to end, then saves. Save's tip then reads 'Saved automatically at
// 14:32'. The switch is kept in this browser for every page, off at first. A save that fails turns the switch's mark red
// until a save works. The editor hands in save() (Save's own path, true when kept), dirty() and busy(), and calls
// watch(steps) from its updateUi with a count that changes on every undo step.
const KEY = 'fe-autosave';
const TIP = 'Save Changes';
const clock = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function bindAutoSave({ toggle, saveButton, save, dirty, busy, store = localStorage }) {
  const read = (k) => { try { return store.getItem(k); } catch { return null; } };
  let on = read(KEY) === '1', timer = 0, last = null;
  const delay = () => { const n = Number(read(`${KEY}-ms`)); return n > 0 ? n : 20000; };
  const show = () => { toggle.setAttribute('aria-checked', String(on)); toggle.classList.toggle('is-on', on); };
  const fail = (bad) => toggle.classList.toggle('is-failed', bad);
  const arm = (ms) => { clearTimeout(timer); timer = on ? setTimeout(fire, ms) : 0; };
  function fire() {
    timer = 0;
    if (!on || !dirty()) return;
    if (busy()) { arm(250); return; } // a held block, an open text or Preview: try again when it ends
    Promise.resolve(save()).then((kept) => { // Save may wait for the picture store (picture-store.js)
      fail(!kept);
      if (kept) saveButton.dataset.tip = `Saved automatically at ${clock(new Date())}`;
    });
  }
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
