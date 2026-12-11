// Save Section's name box (ours: what the oracle's Save Section does was not pressed, decision 0005). The card's Save
// Section opens a small dialog under the button: a box holding the name the section would get (its first five words,
// else 'Blank section'), selected, with Save and Cancel. Enter or Save keeps the section under the typed name (an empty
// box falls back to the first words); Escape, Cancel or a press outside saves nothing, and Escape and Cancel give the
// focus back to the button (its new copy when the chrome was drawn again). The focus leaving the box (Tab, or a press in
// the canvas) closes it too, saving nothing; a name typed there is in the box again when Save Section on the same name is
// pressed next. A name already in Saved is asked about first:
// 'A saved section is called Hero' with Keep Both and Replace (saved-replace.js); Enter then is Replace, and a change to
// the name asks again.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

let box = null, kept = null; // kept: { name, typed }, the words in a box the focus left
export const saveNameOpen = () => !!box;

// keep: the box was left, not cancelled, so its typed words wait for the next Save Section on the same name.
export function closeSaveName(back = false, keep = false) {
  if (!box) return;
  const { el, opener, again, name, frames } = box;
  box = null;
  const typed = el.querySelector('.save-name-input')?.value;
  kept = keep && typed != null && typed !== name ? { name, typed } : null;
  el.remove();
  document.removeEventListener('pointerdown', outside, true);
  for (const d of frames) d.removeEventListener('pointerdown', outside, true);
  if (!back) return;
  const to = opener?.isConnected ? opener : again?.();
  to?.focus?.({ preventScroll: true });
}
function outside(e) { if (box && !box.el.contains(e.target)) closeSaveName(false, true); }
// The canvas is a frame: a press there reaches its own document, not this one.
const frameDocs = () => [...document.querySelectorAll('iframe')].flatMap((f) => { try { return f.contentDocument ? [f.contentDocument] : []; } catch { return []; } });

// opener: the pressed button; name: the name the section gets today; save(name, how): keeps it, how 'replace' or 'keep'
// after the question; taken(name): true when Saved has that name; again(): the button's copy now in the page, for the
// focus after a redraw.
export function openSaveName({ opener, name, save, again, taken = () => false }) {
  closeSaveName(false);
  const el = document.createElement('div');
  el.className = 'save-name';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Save Section');
  const start = kept?.name === name ? kept.typed : name;
  kept = null;
  el.innerHTML = `<label class="save-name-label">Name<input type="text" class="save-name-input" value="${esc(start)}" spellcheck="false" autocomplete="off"></label><div class="save-name-row"><button type="button" class="save-name-cancel" data-save-name="cancel">Cancel</button><button type="button" class="save-name-save" data-save-name="save">Save</button></div>`;
  document.body.append(el);
  const r = opener.getBoundingClientRect();
  el.style.left = `${Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8))}px`;
  el.style.top = `${r.bottom + 8}px`;
  box = { el, opener, again, name, frames: frameDocs() };
  const input = el.querySelector('input');
  const row = el.querySelector('.save-name-row'), plain = row.innerHTML;
  let asked = null; // the name the question is about
  const ask = (typed) => {
    asked = typed;
    const p = document.createElement('p');
    p.className = 'save-name-ask';
    p.setAttribute('role', 'status');
    p.textContent = `A saved section is called ${typed}`;
    row.before(p);
    const pressed = row.contains(document.activeElement);
    row.innerHTML = '<button type="button" class="save-name-keep" data-save-name="keep">Keep Both</button><button type="button" class="save-name-save" data-save-name="replace">Replace</button>';
    // Save pressed: its place is Replace now, so the focus stays in the box rather than falling to the page.
    if (pressed) row.querySelector('[data-save-name="replace"]').focus({ preventScroll: true });
  };
  const unask = () => { if (asked == null) return; asked = null; el.querySelector('.save-name-ask')?.remove(); row.innerHTML = plain; };
  const done = (how) => {
    const typed = input.value.trim() || name;
    if (!how && asked !== typed) { unask(); if (taken(typed)) { ask(typed); return; } }
    closeSaveName(true); save(typed, how || (asked === typed ? 'replace' : undefined));
  };
  input.addEventListener('input', unask);
  // Keys typed here stay here: Backspace must not remove the selected block, nor a letter reach the editor's keys.
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); closeSaveName(true); }
    else if (e.key === 'Enter' && e.target === input) { e.preventDefault(); done(); }
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-save-name]');
    if (b?.dataset.saveName === 'save') done();
    else if (b?.dataset.saveName === 'replace' || b?.dataset.saveName === 'keep') done(b.dataset.saveName);
    else if (b) closeSaveName(true);
  });
  // The focus leaving the box closes it. Read a beat later, after the move: a window switch leaves the focus on the box,
  // a press in the canvas puts it on the frame, and a removed button's focus that falls to the page is caught by ask.
  el.addEventListener('focusout', (e) => {
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;
    setTimeout(() => { if (box?.el === el && !el.contains(document.activeElement)) closeSaveName(false, true); }, 0);
  });
  document.addEventListener('pointerdown', outside, true);
  for (const d of box.frames) d.addEventListener('pointerdown', outside, true);
  input.focus({ preventScroll: true });
  input.select();
}
