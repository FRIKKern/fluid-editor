// The developer menu (#dev-toggle, #dev-pop) opens and closes on its button, and closes on a press anywhere outside
// .dev-menu (the editor or the page canvas, which is an iframe and so needs its own listener) or on Escape, which moves
// the focus to the button when it was inside the menu.
// aria-expanded on the button always says whether #dev-pop is open. Picture storage's row and panel: picture-store.js.
import { bindPictureStorage } from './picture-store.js';

const toggle = document.getElementById('dev-toggle');
const pop = document.getElementById('dev-pop');
const frame = document.getElementById('site-frame');

function setOpen(open) {
  pop.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
}
const close = () => { if (!pop.hidden) setOpen(false); };
const pressAway = (e) => { if (!e.target.closest?.('.dev-menu')) close(); };
// Escape with the focus on a menu item hands it back to the button, so it does not stay on a hidden item.
const escape = (e) => {
  if (e.key !== 'Escape' || pop.hidden) return;
  const inside = pop.contains(document.activeElement);
  close();
  if (inside) toggle.focus();
};

toggle.addEventListener('click', () => setOpen(pop.hidden));
document.addEventListener('pointerdown', pressAway, true);
document.addEventListener('keydown', escape);
function bindFrame() {
  const d = frame?.contentDocument;
  if (!d || d.__devMenuBound) return;
  d.__devMenuBound = true;
  d.addEventListener('pointerdown', close, true);
  d.addEventListener('keydown', escape);
}
frame?.addEventListener('load', bindFrame);
bindFrame();
bindPictureStorage(pop);
