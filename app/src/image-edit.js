// The image editor's arithmetic (T4, parity/findings/IMAGEEDITOR.json). Runs in the browser and in Node.
// The numbers are fitted to what the oracle's editor drew on its picture, with each slider read alone.
import { FILTERS } from './image-filters.js';
import { WARMTH_ROWS, warmPixel } from './image-warmth.js';
import { VIGNETTE_ROWS, vignetteGrain } from './image-vignette.js';

export const ADJUST = [['Brightness', -100, 100], ['Contrast', -100, 100], ['Saturation', -100, 100], ['Sharpness', 0, 100], ['Blur', 0, 100], ['Highlights', -100, 100], ['Shadows', -100, 100], ...WARMTH_ROWS, ...VIGNETTE_ROWS];
export const RATIOS = { '2:3': 2 / 3, '3:4': 3 / 4, '4:5': 4 / 5, '9:16': 9 / 16, '1:1': 1, '3:2': 3 / 2, '4:3': 4 / 3, '5:4': 5 / 4, '16:9': 16 / 9 };
export const SWAP_RATIO = { '2:3': '3:2', '3:2': '2:3', '3:4': '4:3', '4:3': '3:4', '4:5': '5:4', '5:4': '4:5', '9:16': '16:9', '16:9': '9:16', '1:1': '1:1' };

export const startState = () => ({ adjust: Object.fromEntries(ADJUST.map(([n]) => [n, 0])), ratio: 'Original', box: [0, 0, 1, 1], rot: 0, flipX: false, flipY: false, straighten: 0, filter: null, strength: 100, marks: [] });

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const SHADOWS = [[0, 0], [16, 5.6], [48, 18.1], [80, 24.5], [112, 29.3], [144, 30.7], [176, 30.9], [208, 21.7], [240, 8.4], [255, 0]];
const shadowAt = (x) => { for (let i = 1; i < SHADOWS.length; i++) if (x <= SHADOWS[i][0]) { const [a, va] = SHADOWS[i - 1], [b, vb] = SHADOWS[i]; return va + ((vb - va) * (x - a)) / (b - a); } return 0; };
// What Brightness, Contrast, Highlights and Shadows do to one channel value. Read at full slider, which
// a press lands on as 97, and in between each moved in step with its slider.
export function toneOf(x, a) {
  const contrast = -21.5 * Math.sin((2 * Math.PI * x) / 255);
  return x + (a.Brightness * 49 + a.Contrast * contrast + a.Highlights * 0.00186 * x * x + a.Shadows * shadowAt(x)) / 97;
}
// Auto (ours): Contrast spreads the darkest and lightest 1 percent toward black and white, Brightness moves the
// middle tone toward mid grey, both through toneOf. Ends within 3 levels count as there, so a picture already spread
// end to end gets 0 and 0. pixels: RGBA; fully clear pixels are not read.
export function autoAdjust(pixels) {
  const hist = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3]) { hist[Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2])]++; n++; }
  if (!n) return { Brightness: 0, Contrast: 0 };
  const at = (share) => { let sum = 0; for (let x = 0; x < 256; x++) if ((sum += hist[x]) >= share * n) return x; return 255; };
  const lo = at(0.01), hi = at(0.99), mid = at(0.5), TOL = 3, wave = (x) => -21.5 * Math.sin((2 * Math.PI * x) / 255);
  const gap = Math.max(0, lo - TOL) + Math.max(0, 255 - TOL - hi), widen = (wave(hi) - wave(lo)) / 97; // levels added per Contrast step
  const fit = (v) => Math.max(-100, Math.min(100, Math.round(v))) + 0;
  const Contrast = gap && widen ? fit(gap / widen) : 0;
  const off = 127.5 - mid, want = Math.sign(off) * Math.max(0, Math.abs(off) - TOL);
  const Brightness = want ? fit(((want - (Contrast * wave(mid)) / 97) * 97) / 49) : 0;
  return { Brightness, Contrast };
}
// Saturation pulls each channel to the pixel's brightest one, not to a luminance: -100 read as max(r, g, b).
export const saturationFactor = (v) => (v >= 0 ? 1 + v * 0.00786 : 1 + v / 100);
export const blurSigma = (v, pictureWidth) => (v * 0.32 * pictureWidth) / 655;
export const sharpenAmount = (v) => 1.24 * (v / 98) ** 0.67;

const curveAt = (t, x) => { const f = (x / 255) * (t.length - 1), i = Math.min(t.length - 2, Math.floor(f)); return t[i] + (t[i + 1] - t[i]) * (f - i); };
const luts = {};
function filterLuts(name) {
  if (luts[name]) return luts[name];
  const c = FILTERS[name].curves;
  luts[name] = c ? c.map((t) => Uint8ClampedArray.from({ length: 256 }, (_, x) => Math.round(curveAt(t, x)))) : null;
  return luts[name];
}
// One pixel through a filter at 100%.
export function filterPixel(name, r, g, b) {
  const f = FILTERS[name], l = filterLuts(name);
  if (f.matrix) [r, g, b] = f.matrix.map((m) => clamp(m[0] * 255 + m[1] * r + m[2] * g + m[3] * b));
  if (f.gray) { const x = Math.max(r, g, b); r = g = b = x; }
  return l ? [l[0][Math.round(r)], l[1][Math.round(g)], l[2][Math.round(b)]] : [r, g, b];
}

// Three box blurs make a Gaussian. Edges repeat their last pixel.
function blurInto(src, w, h, sigma) {
  const out = new Float32Array(src.length);
  const size = Math.max(3, Math.round(Math.sqrt(4 * sigma * sigma + 1)) | 1), rad = (size - 1) / 2;
  let a = Float32Array.from(src), b = out;
  const pass = (from, to, n, lines, stepAlong, stepAcross) => {
    for (let c = 0; c < 4; c++) for (let line = 0; line < lines; line++) {
      const base = line * stepAcross * 4 + c;
      let sum = 0;
      for (let i = -rad; i <= rad; i++) sum += from[base + Math.max(0, Math.min(n - 1, i)) * stepAlong * 4];
      for (let i = 0; i < n; i++) {
        to[base + i * stepAlong * 4] = sum / size;
        sum += from[base + Math.min(n - 1, i + rad + 1) * stepAlong * 4] - from[base + Math.max(0, i - rad) * stepAlong * 4];
      }
    }
  };
  for (let k = 0; k < 3; k++) { pass(a, b, w, h, 1, w); pass(b, a, h, w, w, 1); }
  return a;
}

// Blur and Sharpness first, then the tone, Saturation, Warmth and Tint, the filter, and last Vignette and Grain over
// the picture as drawn (the crop, on Adjust and in Save). The order is ours: each was read alone.
export function applyColor(px, w, h, st, pictureWidth) {
  const a = st.adjust;
  if (a.Blur > 0) { const s = blurInto(px, w, h, blurSigma(a.Blur, pictureWidth)); for (let i = 0; i < px.length; i++) px[i] = s[i]; }
  if (a.Sharpness > 0) {
    const s = blurInto(px, w, h, Math.max(0.6, pictureWidth / 655)), k = sharpenAmount(a.Sharpness);
    for (let i = 0; i < px.length; i += 4) for (let c = 0; c < 3; c++) px[i + c] = clamp(px[i + c] + k * (px[i + c] - s[i + c]));
  }
  const tone = a.Brightness || a.Contrast || a.Highlights || a.Shadows ? Uint8ClampedArray.from({ length: 256 }, (_, x) => Math.round(toneOf(x, a))) : null;
  const sat = saturationFactor(a.Saturation), warm = a.Warmth || a.Tint, mix = st.filter ? st.strength / 100 : 0;
  for (let i = 0; i < px.length; i += 4) {
    let r = px[i], g = px[i + 1], b = px[i + 2];
    if (tone) { r = tone[r]; g = tone[g]; b = tone[b]; }
    if (sat !== 1) { const m = Math.max(r, g, b); r = clamp(m + (r - m) * sat); g = clamp(m + (g - m) * sat); b = clamp(m + (b - m) * sat); }
    if (warm) [r, g, b] = warmPixel(r, g, b, a.Warmth || 0, a.Tint || 0);
    if (mix) { const f = filterPixel(st.filter, r, g, b); r += (f[0] - r) * mix; g += (f[1] - g) * mix; b += (f[2] - b) * mix; }
    px[i] = r; px[i + 1] = g; px[i + 2] = b;
  }
  if (a.Vignette || a.Grain) vignetteGrain(px, w, h, a.Vignette || 0, a.Grain || 0);
}

// ---- Geometry. A box is [x, y, w, h] in fractions of the picture as it stands after turning. ----
export const turned = (w, h, rot) => (rot % 180 ? [h, w] : [w, h]);
// The biggest box of that ratio inside the picture, in the middle (read at nine ratios). r: a width over height of
// its own, as Fit to block gives.
export function ratioBox(name, W, H, r = RATIOS[name]) {
  if (!r) return [0, 0, 1, 1];
  const fw = Math.min(1, (H * r) / W), fh = Math.min(1, W / r / H);
  return [(1 - fw) / 2, (1 - fh) / 2, fw, fh];
}
// A corner or an edge of the frame dragged by dx, dy (fractions). lock keeps w / h at aspect, the shorter of the two
// sizes winning; centre moves the opposite side by as much, so the box grows round its middle and stops on both
// sides when one meets the picture's edge. floor: the smallest [w, h], the drag's 40 px.
export function dragBox([x, y, w, h], hd, dx, dy, { lock = false, centre = false, aspect = w / h, floor = [0, 0] } = {}) {
  const side = (lo, hi, d, low, high, least) => {
    if (!low && !high) return [lo, hi];
    if (centre) { const g = Math.max((least - (hi - lo)) / 2, Math.min(lo, 1 - hi, high ? d : -d)); return [lo - g, hi + g]; }
    return low ? [Math.max(0, Math.min(hi - least, lo + d)), hi] : [lo, Math.min(1, Math.max(lo + least, hi + d))];
  };
  let [l, r] = side(x, x + w, dx, hd.includes('w'), hd.includes('e'), floor[0]);
  let [t, b] = side(y, y + h, dy, hd.includes('n'), hd.includes('s'), floor[1]);
  if (lock) {
    const nw = Math.min(r - l, (b - t) * aspect), nh = nw / aspect;
    if (centre) { const cx = (l + r) / 2, cy = (t + b) / 2; l = cx - nw / 2; r = cx + nw / 2; t = cy - nh / 2; b = cy + nh / 2; } else {
      if (hd.includes('w')) l = r - nw; else r = l + nw;
      if (hd.includes('n')) t = b - nh; else b = t + nh;
    }
  }
  return [l, t, r - l, b - t];
}
// The saved picture's size in pixels: the frame over the turned picture, its long side kept to 1600.
// Straighten grows the picture inside the frame, so it never changes this.
export function savedSize(NW, NH, st) {
  const [W, H] = turned(NW, NH, st.rot), w = st.box[2] * W, h = st.box[3] * H, k = Math.min(1, 1600 / Math.max(w, h));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), w / h];
}
// A Custom frame typed to w x h pixels of the turned picture, resized from its centre and kept inside it.
// least: the smallest box, in fractions (the drag's 40 px floor). A value that is not a number keeps that side.
export function boxForSize(NW, NH, st, w, h, least = [0, 0]) {
  const [W, H] = turned(NW, NH, st.rot), [x, y, bw, bh] = st.box;
  const fit = (v, n, lo, was) => (Number.isFinite(v) ? Math.max(Math.min(1, Math.max(lo, 1 / n)), Math.min(1, Math.round(v) / n)) : was);
  const nw = fit(w, W, least[0], bw), nh = fit(h, H, least[1], bh);
  const at = (c, s) => Math.max(0, Math.min(1 - s, c - s / 2));
  return [at(x + bw / 2, nw), at(y + bh / 2, nh), nw, nh];
}
// Pressing 90 turns the box with the picture.
export const turnBox = ([x, y, w, h], d) => (d === 90 ? [1 - y - h, x, h, w] : [y, 1 - x - w, h, w]);
// How much a straightened picture grows so that no corner shows empty.
export function coverScale(deg, W, H) {
  const t = Math.abs((deg * Math.PI) / 180), c = Math.cos(t), s = Math.sin(t);
  return Math.max(c + (H / W) * s, c + (W / H) * s);
}
