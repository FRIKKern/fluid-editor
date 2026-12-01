// Colour harmonies for Edit Palette's From Color tab (ours, past the oracle's four rows). A harmony keeps the Accent and
// turns its hue: Light accent takes the first turn, Dark accent the last, each at the lightness it had and the Accent's
// saturation; a harmony of three turns tints Light and Dark with the middle one. Light and Dark stay readable: if Dark on
// Light falls under 7:1 they become near white and near black of the Accent's hue. wheelDots places the five on a wheel.
import { contrast } from './color-math.js';

export const HARMONIES = { Triad: [120, 240], 'Split Complementary': [150, 210], Square: [90, 180, 270] };
const ROLES = [['Light', 'white'], ['Light accent', 'lightAccent'], ['Accent', 'accent'], ['Dark accent', 'darkAccent'], ['Dark', 'black']];
const trim = (x) => Number(x.toFixed(2));
const parts = (c) => String(c).split(',').map(parseFloat);
const turn = (h, d) => trim((((h + d) % 360) + 360) % 360);
const hsl = (h, s, l) => `${trim(h)},${trim(s)}%,${trim(l)}%`;

export function harmonyPalette(v, name) {
  const turns = Object.hasOwn(HARMONIES, name) ? HARMONIES[name] : null;
  if (!turns || !v?.accent) return null;
  const [h, s] = parts(v.accent), lightL = parts(v.lightAccent)[2], darkL = parts(v.darkAccent)[2];
  let white = v.white, black = v.black;
  if (turns.length === 3) {
    const m = turn(h, turns[1]), [, ws, wl] = parts(white), [, bs, bl] = parts(black);
    white = hsl(m, ws, wl); black = hsl(m, bs, bl);
  }
  if (!(contrast(black, white) >= 7)) { white = hsl(h, 20, 97); black = hsl(h, 20, 10); }
  return { white, lightAccent: hsl(turn(h, turns[0]), s, Number.isFinite(lightL) ? lightL : 90), accent: v.accent, darkAccent: hsl(turn(h, turns[turns.length - 1]), s, Number.isFinite(darkL) ? darkL : 20), black };
}

// A dot for each of the five on a wheel of 100 by 100: hue 0 at the top, turning clockwise; the further out, the more
// saturated. The Accent's dot is larger.
export function wheelDots(v) {
  return ROLES.map(([label, key]) => {
    const [h, s] = parts(v[key]), a = (((h || 0) % 360) * Math.PI) / 180, out = (Math.max(0, Math.min(100, s || 0)) / 100) * 44;
    return { key, label, color: v[key], hue: trim(((h || 0) % 360 + 360) % 360), sat: trim(s || 0), x: trim(50 + out * Math.sin(a)), y: trim(50 - out * Math.cos(a)), r: key === 'accent' ? 6 : 4 };
  });
}

const dotsSvg = (dots, attr = '') => `<g${attr}>${dots.map((d) => `<circle cx="${d.x}" cy="${d.y}" r="${d.r}" fill="hsl(${d.color})"/>`).join('')}</g>`;
// The wheel over the harmony rows: the palette's five dots, and each harmony's dots, drawn while its row is pointed at.
export function wheelHtml(v) {
  const dots = wheelDots(v);
  const name = `Colour wheel of the palette: ${dots.map((d) => `${d.label} at ${Math.round(d.hue)} degrees, ${Math.round(d.sat)}% saturation`).join('; ')}`;
  const ghosts = Object.keys(HARMONIES).map((n) => { const p = harmonyPalette(v, n); return p ? dotsSvg(wheelDots(p), ` class="ss-wheel-harm" data-harm-dots="${n}"`) : ''; }).join('');
  return `<div class="ss-wheel" role="img" aria-label="${name}"><svg viewBox="0 0 100 100" aria-hidden="true">${ghosts}${dotsSvg(dots, ' class="ss-wheel-now"')}</svg></div>`;
}
