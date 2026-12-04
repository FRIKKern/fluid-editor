// Copy (ours): Edit Palette's menu beside Shuffle puts the five colours on the clipboard, light to dark, as CSS variables,
// a hex list or JSON, to use outside the site. The hexes come from the palette as drawn, so a changed palette copies its new
// colours. Copying changes nothing: no undo step. Where the clipboard is refused, a box shows the text selected to copy by hand.
import { hexOf, hexToRgb, rgbToHsl } from './color-math.js';

// [label, palette key, CSS variable, JSON key], light to dark, as Edit Palette's swatches.
const FIVE = [['Light', 'white', 'light', 'light'], ['Light accent', 'lightAccent', 'light-accent', 'lightAccent'], ['Accent', 'accent', 'accent', 'accent'], ['Dark accent', 'darkAccent', 'dark-accent', 'darkAccent'], ['Dark', 'black', 'dark', 'dark']];
const hex = (v, k) => hexOf(v[k]).toLowerCase();
export const paletteCss = (v) => `:root {\n${FIVE.map(([, k, css]) => `  --${css}: ${hex(v, k)};`).join('\n')}\n}`;
export const paletteHexList = (v) => FIVE.map(([n, k]) => `${hexOf(v[k])} ${n}`).join('\n');
export const paletteJson = (v) => JSON.stringify(Object.fromEntries(FIVE.map(([, k, , j]) => [j, hex(v, k)])), null, 2);
const COPY_FORMATS = [['css', 'CSS variables', paletteCss], ['hex', 'Hex list', paletteHexList], ['json', 'JSON', paletteJson]];

// The menu's markup: the five hexes ride on it, so a press reads the palette as it was drawn.
export const paletteCopyHtml = (v) => `<div class="ss-pal-copy" data-pal-copy="${FIVE.map(([, k]) => hexOf(v[k])).join(' ')}"><button type="button" class="ss-swap" data-pal-copy-open aria-haspopup="menu" aria-expanded="false">Copy</button><div class="ss-pal-copy-menu" role="menu" aria-label="Copy palette as" hidden>${COPY_FORMATS.map(([id, label]) => `<button type="button" role="menuitem" tabindex="-1" data-pal-copy-as="${id}">${label}</button>`).join('')}</div></div>`;
const drawn = (wrap) => { const h = wrap.dataset.palCopy.split(' '); return Object.fromEntries(FIVE.map(([, k], i) => [k, h[i]])); };
// The drawn hexes stand in for the palette's hsl values; hexOf gives each hex back.
const asHsl = (hexes) => Object.fromEntries(Object.entries(hexes).map(([k, h]) => [k, rgbToHsl(hexToRgb(h))]));
const copyTextOf = (wrap, id) => COPY_FORMATS.find((f) => f[0] === id)?.[2](asHsl(drawn(wrap))) ?? '';

export function bindPaletteCopy(root) {
  const doc = root.ownerDocument, win = doc.defaultView;
  const items = (wrap) => [...wrap.querySelectorAll('[data-pal-copy-as]')];
  const setOpen = (wrap, open, focus) => {
    const btn = wrap.querySelector('[data-pal-copy-open]'), menu = wrap.querySelector('.ss-pal-copy-menu');
    menu.hidden = !open; btn.setAttribute('aria-expanded', String(open));
    if (open && focus) items(wrap)[focus === 'last' ? 2 : 0].focus();
    if (!open && focus) btn.focus();
  };
  const openWrap = () => root.querySelector('.ss-pal-copy [data-pal-copy-open][aria-expanded="true"]')?.closest('.ss-pal-copy');
  const byHand = (wrap, text) => {
    wrap.querySelector('.ss-pal-copy-box')?.remove();
    wrap.insertAdjacentHTML('beforeend', '<div class="ss-pal-copy-box" role="group" aria-label="Copy the palette by hand"><textarea readonly rows="7" aria-label="Palette text"></textarea><button type="button" data-pal-copy-close>Close</button></div>');
    const box = wrap.querySelector('.ss-pal-copy-box textarea');
    box.value = text; box.focus(); box.select();
  };
  const copy = (wrap, id) => {
    const text = copyTextOf(wrap, id), btn = wrap.querySelector('[data-pal-copy-open]');
    setOpen(wrap, false, true);
    const done = () => { btn.textContent = 'Copied'; win.setTimeout(() => { btn.textContent = 'Copy'; }, 2000); };
    const clip = win.navigator.clipboard;
    if (!clip?.writeText) { byHand(wrap, text); return; }
    Promise.resolve().then(() => clip.writeText(text)).then(done, () => byHand(wrap, text));
  };
  root.addEventListener('click', (e) => {
    const wrap = e.target.closest?.('.ss-pal-copy');
    if (!wrap) return;
    if (e.target.closest('[data-pal-copy-open]')) { const open = wrap.querySelector('.ss-pal-copy-menu').hidden; setOpen(wrap, open, open && e.detail === 0 ? 'first' : null); return; }
    const as = e.target.closest('[data-pal-copy-as]');
    if (as) { copy(wrap, as.dataset.palCopyAs); return; }
    if (e.target.closest('[data-pal-copy-close]')) { wrap.querySelector('.ss-pal-copy-box')?.remove(); wrap.querySelector('[data-pal-copy-open]').focus(); }
  });
  // Keys: ArrowDown or ArrowUp on Copy opens the menu; in it the arrows, Home and End move, Escape closes it and Tab leaves it.
  // Capture on the panel, so the palette's own arrow keys and the editor's Escape never see them.
  root.addEventListener('keydown', (e) => {
    const wrap = e.target.closest?.('.ss-pal-copy');
    if (!wrap) return;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.target.closest('.ss-pal-copy-box')) { if (e.key === 'Escape') { stop(); wrap.querySelector('.ss-pal-copy-box').remove(); wrap.querySelector('[data-pal-copy-open]').focus(); } else e.stopPropagation(); return; }
    if (e.target.matches('[data-pal-copy-open]')) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); setOpen(wrap, true, e.key === 'ArrowUp' ? 'last' : 'first'); }
      else if (e.key === 'Escape' && !wrap.querySelector('.ss-pal-copy-menu').hidden) { stop(); setOpen(wrap, false, true); }
      return;
    }
    const list = items(wrap), i = list.indexOf(e.target);
    if (i < 0) return;
    if (e.key === 'Tab') { setOpen(wrap, false); return; }
    const to = { ArrowDown: (i + 1) % list.length, ArrowUp: (i + list.length - 1) % list.length, Home: 0, End: list.length - 1 }[e.key];
    if (to !== undefined) { stop(); list[to].focus(); return; }
    if (e.key === 'Escape') { stop(); setOpen(wrap, false, true); }
  }, true);
  // A press anywhere else closes an open menu.
  doc.addEventListener('pointerdown', (e) => { const wrap = openWrap(); if (wrap && !wrap.contains(e.target)) setOpen(wrap, false); }, true);
}
