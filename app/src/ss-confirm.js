// The one question box (#ss-confirm) that Site Styles and the social links share.
// Each question starts clean, takes the focus on Cancel, closes on Escape as Cancel,
// and gives the focus back to the button that asked.
let asker = null;

const parts = (root) => ({ box: root.querySelector('.ss-confirm-box'), yes: root.querySelector('#ss-confirm-reset'), cancel: root.querySelector('.ss-confirm-row button:not(#ss-confirm-reset)') });

export function askConfirm(root, { title, body, yes, plain = false, tall = false, social = false }) {
  const p = parts(root);
  root.querySelector('#ss-confirm-title').textContent = title;
  root.querySelector('#ss-confirm-body').textContent = body;
  p.yes.textContent = yes;
  p.yes.classList.toggle('is-plain', plain);
  p.box.classList.toggle('is-tall', tall);
  root.classList.toggle('is-social', social);
  if (root.hidden) asker = root.ownerDocument.activeElement;
  root.hidden = false;
  p.cancel.focus({ preventScroll: true });
}

export function closeConfirm(root) {
  const p = parts(root), was = !root.hidden, back = asker;
  root.hidden = true;
  root.classList.remove('is-social');
  p.box.classList.remove('is-tall');
  p.yes.classList.remove('is-plain');
  asker = null;
  if (was && back?.isConnected && back !== root.ownerDocument.body) back.focus({ preventScroll: true });
}

// Escape answers Cancel before any other Escape handler closes the menus behind.
// Tab and Shift+Tab stay inside the box, moving between Cancel and the yes button.
export function watchConfirmEscape(root) {
  root.ownerDocument.defaultView.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Tab') {
      const p = parts(root);
      e.preventDefault();
      e.stopImmediatePropagation();
      const next = root.ownerDocument.activeElement === p.cancel ? p.yes : p.cancel;
      next.focus({ preventScroll: true });
      return;
    }
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    parts(root).cancel.click();
  }, true);
}
