// After Move Section Up, Move Section Down or Duplicate Section (ours, not read on the oracle: the U10 reads cover the
// swap, not the scroll). The moved or new section is scrolled into the canvas's view only when it has left it: fully in
// view, or covering the whole view, counts as in view. A taller section goes to the view's top, a shorter one to the
// nearest edge. A press from the keyboard leaves the focus on the same button of the chrome drawn again, or on Move
// Up/Down's neighbour once the pressed one is off (the first or last section), so the key can be pressed again.
export function sectionInView(r, h) {
  return (r.top >= -1 && r.bottom <= h + 1) || (r.top <= 1 && r.bottom >= h - 1);
}
export function keepSectionInView(el, win) {
  if (!el || !win) return false;
  const r = el.getBoundingClientRect(), h = win.innerHeight;
  if (sectionInView(r, h)) return false;
  win.scrollBy({ top: r.top < 0 || r.height > h ? r.top : r.bottom - h, behavior: 'instant' });
  return true;
}
const OTHER = { up: 'down', down: 'up' };
export function refocusChrome(chrome, act) {
  const on = (a) => { const b = a && chrome.querySelector(`button[data-sc="${a}"]`); return b && !b.classList.contains('is-off') ? b : null; };
  const b = on(act) || on(OTHER[act]);
  b?.focus({ preventScroll: true });
  return b;
}
