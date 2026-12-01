// Autosave (ours, not read on the oracle): a switch beside Save. With it on, the page is saved as Save does, the delay
// (30 s, or the one picked in the chevron's list: autosave-delay.js) after the last undo step. Never while a block is held,
// a text is being written or Preview is on: it waits for those to end, then saves. With 'Save when I leave this tab' on
// (the default), hiding the tab or leaving the window saves at once when nothing is held or being written. Save's tip then
// reads 'Saved automatically at 14:32' (or 'when you left at'). The switch, the delay and the leave save are kept in this
// browser for every page, the switch off at first. A save that fails turns the switch's mark red until a save works.
// The editor hands in save() (Save's own path, true when kept), dirty() and busy(), and calls watch(steps) from its
// updateUi with a count that changes on every undo step.
import { keptDelay, keptLeave, leaveSave, delayListHtml, DELAY_KEY, LEAVE_KEY } from './autosave-delay.js';

const KEY = 'fe-autosave';
const TIP = 'Save Changes';
const clock = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function bindAutoSave({ toggle, saveButton, save, dirty, busy, store = localStorage }) {
  const read = (k) => { try { return store.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { store.setItem(k, v); } catch { /* a blocked store: it holds for this tab only */ } };
  let on = read(KEY) === '1', timer = 0, last = null, saving = false;
  let ms = keptDelay(store), leave = keptLeave(store);
  const show = () => { toggle.setAttribute('aria-checked', String(on)); toggle.classList.toggle('is-on', on); };
  const fail = (bad) => toggle.classList.toggle('is-failed', bad);
  const arm = (wait) => { clearTimeout(timer); timer = on ? setTimeout(fire, wait) : 0; };
  function run(how) {
    saving = true;
    Promise.resolve(save()).then((kept) => { // Save may wait for the picture store (picture-store.js)
      saving = false;
      fail(!kept);
      if (kept) saveButton.dataset.tip = `Saved automatically ${how}${clock(new Date())}`;
    }, () => { saving = false; fail(true); });
  }
  function fire() {
    timer = 0;
    if (!on || !dirty()) return;
    if (busy() || saving) { arm(250); return; } // a held block, an open text or Preview: try again when it ends
    run('at ');
  }
  // The tab hidden or the window left: save now, so a closed laptop keeps the work. Focus moving into the canvas frame
  // blurs the window too; the document still has focus then, so that is not a leave.
  const left = () => {
    if (!leaveSave({ on, leave, dirty: dirty(), busy: busy() || saving })) return;
    clearTimeout(timer); timer = 0;
    run('when you left at ');
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) left(); });
  window.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) left(); }, 0));
  toggle.addEventListener('click', () => {
    on = !on;
    write(KEY, on ? '1' : '0');
    show();
    if (on) arm(ms); else { arm(0); fail(false); }
  });
  // The chevron's list: a pick is kept in this browser, never in the page, and takes no undo step.
  const chev = document.createElement('button');
  chev.type = 'button'; chev.className = 'tb-autosave-more'; chev.dataset.dev = '';
  chev.setAttribute('aria-label', 'Autosave options'); chev.setAttribute('aria-haspopup', 'menu'); chev.setAttribute('aria-expanded', 'false');
  chev.innerHTML = '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 3.5l3 3 3-3"/></svg>';
  const box = document.createElement('div');
  box.className = 'tb-autosave-pop'; box.dataset.dev = ''; box.hidden = true;
  toggle.after(chev, box);
  const items = () => [...box.querySelectorAll('.as-item')];
  const close = (focusChev) => { if (box.hidden) return; box.hidden = true; chev.setAttribute('aria-expanded', 'false'); if (focusChev) chev.focus(); };
  const open = () => {
    box.innerHTML = delayListHtml(ms, leave);
    const r = chev.getBoundingClientRect();
    box.style.left = `${Math.round(r.left)}px`; box.style.top = `${Math.round(r.bottom + 4)}px`;
    box.hidden = false; chev.setAttribute('aria-expanded', 'true');
    (items().find((o) => o.getAttribute('aria-checked') === 'true') || items()[0]).focus();
  };
  const pick = (o) => {
    if (o.hasAttribute('data-leave')) { leave = !leave; write(LEAVE_KEY, leave ? '1' : '0'); }
    else { ms = Number(o.dataset.ms); write(DELAY_KEY, String(ms)); if (timer) arm(ms); }
    close(true);
  };
  chev.addEventListener('click', () => (box.hidden ? open() : close(false)));
  box.addEventListener('click', (e) => { const o = e.target.closest('.as-item'); if (o) pick(o); });
  box.addEventListener('keydown', (e) => {
    const all = items(), at = all.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') all[(at + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
    else if (e.key === 'Enter' || e.key === ' ') { if (at >= 0) pick(all[at]); }
    else if (e.key === 'Escape') close(true);
    else if (e.key === 'Tab') { close(false); return; }
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  document.addEventListener('pointerdown', (e) => { if (!box.contains(e.target) && !chev.contains(e.target)) close(false); });
  show();
  return {
    // A changed count is a new undo step: the wait starts again.
    watch(steps) { if (steps === last) return; const first = last === null; last = steps; if (!first) arm(ms); },
    // Save pressed by hand: its tip is Save's own again, and a working save clears the red mark.
    saved(kept) { saveButton.dataset.tip = TIP; if (kept) fail(false); else if (on) fail(true); },
  };
}
