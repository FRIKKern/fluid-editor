// Color conversions for the palette and theme rows. Colors reach the oracle's page as hsl strings, so
// a pressed or typed color goes through whole-number rgb first, as its readings do (#C6B4F2 gives 257.42).
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const trim = (v) => Number(v.toFixed(2));

export function hslToRgb(value) {
  const [t, s, l] = String(value).split(',').map(parseFloat);
  const h = ((t % 360) + 360) % 360; // a typed or turned hue may be negative or past 360
  const a = (s / 100) * Math.min(l, 100 - l) / 100;
  const part = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [part(0), part(8), part(4)];
}
export function rgbToHslParts([r, g, b]) {
  const R = r / 255, G = g / 255, B = b / 255, max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min, l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h * 60, s * 100, l * 100];
}
export const rgbToHsl = (rgb) => { const [h, s, l] = rgbToHslParts(rgb); return `${trim(h)},${trim(s)}%,${trim(l)}%`; };
export const rgbToHex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
export const hexOf = (value) => rgbToHex(hslToRgb(value));
// WCAG contrast of two 'h,s%,l%' colours, 1 to 21.
const lum = (rgb) => rgb.map((x) => { const c = x / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a, b) => { const x = lum(hslToRgb(a)), y = lum(hslToRgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// What the oracle takes: # and three or six digits. Anything else changes nothing.
export function hexToRgb(text) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(text).trim());
  if (!m) return null;
  const x = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16));
}
export function rgbToHsv([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return [rgbToHslParts([r, g, b])[0], max ? (max - min) / max : 0, max / 255];
}
export function hsvToRgb(h, s, v) {
  const part = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [part(5), part(3), part(1)];
}
export const hueToRgb = (h, s, l) => hslToRgb(`${h},${s}%,${l}%`);
export const clampByte = (v) => clamp(Math.round(Number(v)), 0, 255);
// Perceived brightness, 0 to 1: the measure the oracle's safe colors fit (parity/findings/CAP-THEMEROWS.json).
export const brightness = (value) => { const [r, g, b] = hslToRgb(value); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
// What a screen reader hears on a color map handle (saturation, brightness as text) and a hue handle.
export const mapAria = (s, v) => `aria-valuenow="${Math.round(s * 100)}" aria-valuemin="0" aria-valuemax="100" aria-valuetext="Saturation ${Math.round(s * 100)}%, Brightness ${Math.round(v * 100)}%"`;
export const hueAria = (h) => `aria-valuenow="${Math.round(h)}" aria-valuemin="0" aria-valuemax="360"`;
