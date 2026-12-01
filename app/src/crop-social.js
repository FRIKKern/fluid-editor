// Edit image's Social sizes (ours, not read on the oracle): Crop sets its frame to one of these shapes, centred on the
// picture's focal area, and Save writes exactly that many pixels when the crop holds them; a smaller crop saves as it is.
export const SOCIAL_SIZES = [
  { name: 'Instagram post', w: 1080, h: 1350 },
  { name: 'Instagram story', w: 1080, h: 1920 },
  { name: 'Facebook cover', w: 820, h: 312 },
  { name: 'X header', w: 1500, h: 500 },
  { name: 'YouTube thumbnail', w: 1280, h: 720 },
  { name: 'LinkedIn banner', w: 1584, h: 396 },
];
export const socialOf = (name) => SOCIAL_SIZES.find((s) => s.name === name) || null;

// The biggest box of the size's shape inside a W by H picture, its middle as near the focal point [fx, fy] (fractions
// from the top left) as the picture's edges let it. A box is [x, y, w, h] in fractions, as ratioBox gives.
export function socialBox(size, W, H, [fx, fy] = [0.5, 0.5]) {
  const r = size.w / size.h, fw = Math.min(1, (H * r) / W), fh = Math.min(1, W / r / H);
  const at = (f, s) => Math.max(0, Math.min(1 - s, (Number.isFinite(f) ? f : 0.5) - s / 2));
  return [at(fx, fw), at(fy, fh), fw, fh];
}
// The pixels Save writes for a crop of [w, h] picture pixels: the size itself, or the crop when it is smaller.
export const socialOut = (size, [w, h]) => (w >= size.w - 0.5 && h >= size.h - 0.5 ? [size.w, size.h] : [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))]);
// The line under the size: empty when the crop holds the size.
export function socialNote(size, crop) {
  const [w, h] = socialOut(size, crop);
  return w === size.w && h === size.h ? '' : `Smaller than ${size.w} x ${size.h}: will be saved at ${w} x ${h}`;
}
// True while a crop of [w, h] picture pixels still has the size's shape (a turn of the picture breaks it).
export const socialFits = (size, [w, h]) => Math.abs(w / h / (size.w / size.h) - 1) < 0.01;

// The list under its button in the panel; pick(name) makes the undo step. Gives back close(), true when it was open.
export function openSocial({ button, pick }) {
  const menu = document.createElement('div');
  menu.className = 'ie-pmenu ie-social';
  menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Social sizes');
  menu.style.top = `${button.offsetTop + button.offsetHeight + 2}px`;
  menu.innerHTML = SOCIAL_SIZES.map((s, i) => `<button type="button" role="menuitem" tabindex="${i ? -1 : 0}" style="display:block;width:100%;text-align:left" data-ie-social="${s.name}">${s.name} <span style="color:#757575">${s.w} x ${s.h}</span></button>`).join('');
  const away = (e) => { if (!menu.contains(e.target) && !button.contains(e.target)) close(); };
  function close() {
    document.removeEventListener('pointerdown', away, true);
    if (!menu.isConnected) return false;
    menu.remove(); button.setAttribute('aria-expanded', 'false');
    return true;
  }
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ie-social]');
    if (!b) return;
    e.stopPropagation();
    close(); pick(b.dataset.ieSocial);
  });
  button.parentElement.append(menu); button.setAttribute('aria-expanded', 'true');
  document.addEventListener('pointerdown', away, true);
  menu.firstElementChild.focus({ preventScroll: true });
  return close;
}
// The arrows, Home and End move along the list (the editor catches its keys first, so it calls this).
export function socialMove(item, key) {
  const all = [...item.parentElement.querySelectorAll('[data-ie-social]')], i = all.indexOf(item), n = all.length;
  const to = all[key === 'Home' ? 0 : key === 'End' ? n - 1 : (i + (key === 'ArrowDown' ? 1 : n - 1)) % n];
  for (const b of all) b.tabIndex = b === to ? 0 : -1;
  to.focus({ preventScroll: true });
}
