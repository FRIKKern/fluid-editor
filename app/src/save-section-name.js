// Save Section's name box (ours: what the oracle's Save Section does was not pressed, decision 0005). The card's Save
// Section opens a small dialog under the button: a box holding the name the section would get (its first five words,
// else 'Blank section'), selected, with Save and Cancel. Enter or Save keeps the section under the typed name (an empty
// box falls back to the first words); Escape, Cancel or a press outside saves nothing, and Escape and Cancel give the
// focus back to the button (its new copy when the chrome was drawn again). A name a saved section already has
// (taken(name), saved-replace.js) asks first: 'A saved section is called Hero' with Replace and Keep Both.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

let box = null;
export const saveNameOpen = () => !!box;

export function closeSaveName(back = false) {
  if (!box) return;
  const { el, opener, again } = box;
  box = null;
  el.remove();
  document.removeEventListener('pointerdown', outside, true);
  if (!back) return;
  const to = opener?.isConnected ? opener : again?.();
  to?.focus?.({ preventScroll: true });
}
function outside(e) { if (box && !box.el.contains(e.target)) closeSaveName(false); }

// opener: the pressed button; name: the name the section gets today; save(name): keeps it; again(): the button's
// copy now in the page, for the focus after a redraw. taken(name): a saved section has that name; then save(name, how)
// with how 'replace' or 'both'.
export function openSaveName({ opener, name, save, again, taken }) {
  closeSaveName(false);
  const el = document.createElement('div');
  el.className = 'save-name';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Save Section');
  el.innerHTML = `<label class="save-name-label">Name<input type="text" class="save-name-input" value="${esc(name)}" spellcheck="false" autocomplete="off"></label><div class="save-name-row"><button type="button" class="save-name-cancel" data-save-name="cancel">Cancel</button><button type="button" class="save-name-save" data-save-name="save">Save</button></div>`;
  document.body.append(el);
  const r = opener.getBoundingClientRect();
  el.style.left = `${Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8))}px`;
  el.style.top = `${r.bottom + 8}px`;
  box = { el, opener, again };
  const input = el.querySelector('input');
  let asked = null;
  const finish = (typed, how) => { closeSaveName(true); save(typed, how); };
  const ask = (typed) => {
    asked = typed;
    el.innerHTML = `<p class="save-name-ask" role="status">A saved section is called ${esc(typed).replace(/>/g, '&gt;')}</p><div class="save-name-row"><button type="button" class="save-name-cancel" data-save-name="cancel">Cancel</button><button type="button" class="save-name-cancel" data-save-name="both">Keep Both</button><button type="button" class="save-name-save" data-save-name="replace">Replace</button></div>`;
    el.querySelector('[data-save-name="replace"]').focus({ preventScroll: true });
  };
  const done = () => { const typed = input.value.trim() || name; if (taken?.(typed)) ask(typed); else finish(typed); };
  // Keys typed here stay here: Backspace must not remove the selected block, nor a letter reach the editor's keys.
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); closeSaveName(true); }
    else if (e.key === 'Enter' && e.target === input) { e.preventDefault(); done(); }
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-save-name]');
    if (b?.dataset.saveName === 'save') done();
    else if (asked != null && (b?.dataset.saveName === 'replace' || b?.dataset.saveName === 'both')) finish(asked, b.dataset.saveName);
    else if (b) closeSaveName(true);
  });
  document.addEventListener('pointerdown', outside, true);
  input.focus({ preventScroll: true });
  input.select();
}
