// Edit Palette's From Image (ours): five colors from a picture's pixels. Pure, so a node test can feed it pixels.
// The pixels fall into buckets of 16 levels per channel; the most common buckets are the picture's colors. The lightest
// and darkest of them are Light and Dark, a vivid common one is the Accent, and the lightest and darkest of the rest
// on either side of it are the two accents. Each row tries the next vivid color as its Accent.
import { rgbToHslParts, rgbToHsl } from './color-math.js';

const trim = (v) => Number(v.toFixed(2));
const hsl = (h, s, l) => `${trim(h)},${trim(s)}%,${trim(l)}%`;

// RGBA bytes (canvas ImageData.data) to the picture's main colors, most common first: { rgb, n, h, s, l }.
export function imageColors(data, most = 8) {
  const buckets = new Map();
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const b = buckets.get(key) || buckets.set(key, [0, 0, 0, 0]).get(key);
    b[0] += data[i]; b[1] += data[i + 1]; b[2] += data[i + 2]; b[3]++;
  }
  const all = [...buckets.values()].sort((a, b) => b[3] - a[3]);
  const total = all.reduce((t, b) => t + b[3], 0);
  // A bucket under 1% of the picture is noise, unless it is all there is.
  const kept = all.filter((b, i) => i === 0 || b[3] >= total / 100).slice(0, most);
  return kept.map(([r, g, b, n]) => {
    const rgb = [r, g, b].map((v) => Math.round(v / n));
    const [h, s, l] = rgbToHslParts(rgb);
    return { rgb, n, h, s, l };
  });
}

// One palette: the five hsl strings, the variant-th vivid color as the Accent.
export function paletteFromColors(colors, variant = 0) {
  if (!colors.length) return null;
  const byL = [...colors].sort((a, b) => b.l - a.l);
  const light = byL[0], dark = byL.at(-1);
  const middle = colors.filter((c) => c !== light && c !== dark);
  const ranked = (middle.length ? middle : colors).slice().sort((a, b) => b.s * Math.sqrt(b.n) - a.s * Math.sqrt(a.n));
  if (variant >= ranked.length) return null;
  const accent = ranked[variant];
  const rest = middle.filter((c) => c !== accent);
  const lighter = rest.filter((c) => c.l > accent.l).sort((a, b) => b.l - a.l)[0];
  const darker = rest.filter((c) => c.l < accent.l).sort((a, b) => a.l - b.l)[0];
  return {
    white: rgbToHsl(light.rgb),
    lightAccent: lighter ? rgbToHsl(lighter.rgb) : hsl(accent.h, Math.min(accent.s, 40), 90),
    accent: rgbToHsl(accent.rgb),
    darkAccent: darker ? rgbToHsl(darker.rgb) : hsl(accent.h, Math.min(accent.s, 40), 18),
    black: rgbToHsl(dark.rgb),
  };
}

// Up to three different palettes from a picture's RGBA bytes.
export function palettesFromPixels(data, most = 3) {
  const colors = imageColors(data);
  const out = [];
  for (let i = 0; out.length < most && i < colors.length; i++) {
    const p = paletteFromColors(colors, i);
    if (!p) break;
    if (!out.some((q) => JSON.stringify(q) === JSON.stringify(p))) out.push(p);
  }
  return out;
}
