// Edit Palette's Contrast tab, See as (ours): the palette and the page as people with colour blindness see them. The
// matrices are the full-strength ones of Machado, Oliveira and Fernandes (2009), worked on linear light; Greyscale keeps
// the WCAG luminance. The page frame takes the same matrices as an SVG filter, whose colours are linear light by default.
import { hslToRgb, rgbToHsl } from './color-math.js';
import { formatPaletteHsl, paletteHslParts } from './palette-colors.js';

export const CVD_MATRICES = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
  greyscale: [[0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722]],
};
export const SEE_AS = [['typical', 'Typical'], ['protanopia', 'Red-blind (protanopia)'], ['deuteranopia', 'Green-blind (deuteranopia)'], ['tritanopia', 'Blue-blind (tritanopia)'], ['greyscale', 'Greyscale']];

const matrixOf = (kind) => Object.hasOwn(CVD_MATRICES, kind) ? CVD_MATRICES[kind] : null;
const toLin = (x) => { const c = Math.min(255, Math.max(0, x || 0)) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const toByte = (c) => { const x = Math.min(1, Math.max(0, c)); return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); };
// One [r, g, b] colour as kind sees it; Typical, or a kind it does not know, gives it back.
export function simulate(rgb, kind) {
  const m = matrixOf(kind);
  if (!m) return [...rgb];
  const [r, g, b] = rgb, lin = [r, g, b].map(toLin);
  return m.map((row) => toByte(row.reduce((t, k, i) => t + k * lin[i], 0)));
}
const simulateHsl = (value, kind) => {
  const parts = paletteHslParts(value);
  return parts ? simulate(hslToRgb(formatPaletteHsl(parts)), kind) : null;
};
// v, a role to 'h,s%,l%', as kind sees it, in the same form.
export const seeAs = (v, kind) => Object.fromEntries(Object.entries(v).map(([k, c]) => {
  const seen = matrixOf(kind) && simulateHsl(c, kind);
  return [k, seen ? rgbToHsl(seen) : c];
}));

// CIE L*a*b* (D65) of an [r, g, b] colour.
function lab(rgb) {
  const [r, g, b] = rgb.map(toLin);
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const FIVE = [['Light', 'white'], ['Light accent', 'lightAccent'], ['Accent', 'accent'], ['Dark accent', 'darkAccent'], ['Dark', 'black']];
// The pairs of the five that kind cannot tell apart: under 10 apart in lightness (L*) and under 15 in hue and colourfulness
// (the a*b* distance), whatever their contrast reads. Each is [role, role, 'Name and Name']. Typical gives none.
export const HARD_L = 10, HARD_AB = 15;
export function hardPairs(v, kind) {
  if (!matrixOf(kind)) return [];
  const seen = Object.fromEntries(FIVE.map(([, k]) => {
    const rgb = simulateHsl(v[k], kind);
    return [k, rgb && lab(rgb)];
  }));
  const out = [];
  FIVE.forEach(([an, a], i) => FIVE.slice(i + 1).forEach(([bn, b]) => {
    if (!seen[a] || !seen[b]) return;
    const [l1, a1, b1] = seen[a], [l2, a2, b2] = seen[b];
    if (Math.abs(l1 - l2) < HARD_L && Math.hypot(a1 - a2, b1 - b2) < HARD_AB) out.push([a, b, `${an} and ${bn}`]);
  }));
  return out;
}

// The page frame drawn as kind sees it, through an SVG filter put once in the frame's document; Typical takes it off.
export function frameSeeAs(el, kind) {
  const m = matrixOf(kind);
  if (!el) return;
  if (m) {
    const doc = el.ownerDocument, id = `fe-cvd-${kind}`;
    if (!doc.getElementById(id)) {
      const values = m.map((row) => `${row.join(' ')} 0 0`).concat('0 0 0 1 0').join(' ');
      doc.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${id}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${values}"/></filter></svg>`);
    }
  }
  el.style.filter = m ? `url(#fe-cvd-${kind})` : '';
}
