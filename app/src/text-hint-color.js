// The colour of an empty Text's 'Write here...' hint (ours; editor-frame.css, editor.js markEmptyText). The oracle draws it
// in rgb(183, 183, 183) whatever it sits on (CAP-TEXTEMPTY.json): about 2:1 on white and less on a grey or a light accent.
// Ours meets WCAG 1.4.3 instead, at least 4.5:1 against the colour under it: the Text's own colour at 60% over that
// colour, made stronger only where 60% falls short. A text colour that is itself under 4.5:1 there (a custom theme
// row) gives way to black or white, whichever stands out more, at the same strength; one of them always reaches 4.58:1.
export const HINT_MIN = 4.5;
export const HINT_STRENGTH = 0.6;
export const ORACLE_HINT = 'rgb(183, 183, 183)';

// 'rgb(1, 2, 3)', 'rgba(1, 2, 3, 0.5)' or 'color(srgb 0.1 0.2 0.3 / 0.5)', as getComputedStyle gives them: [r, g, b, a].
export function parseColor(text) {
  const s = String(text ?? '').trim();
  let m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(s);
  if (m) return [+m[1], +m[2], +m[3], alpha(m[4])];
  m = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i.exec(s);
  if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, alpha(m[4])];
  return null;
}
const alpha = (a) => (a === undefined ? 1 : a.endsWith('%') ? parseFloat(a) / 100 : +a);
// c over base (both [r, g, b, a?]; base taken as opaque).
export const over = (c, base) => { const a = c[3] ?? 1; return [0, 1, 2].map((i) => c[i] * a + base[i] * (1 - a)); };
const lum = (rgb) => rgb.slice(0, 3).map((x) => { const c = x / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0);
// WCAG contrast of two opaque [r, g, b], 1 to 21.
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const css = (rgb) => `rgb(${rgb.map((v) => Math.round(v)).join(', ')})`;

// ink: the Text's colour, back: the opaque colour under it, each [r, g, b, a?] or a computed CSS colour.
// Gives the hint's colour as 'rgb(r, g, b)'.
export function hintColor(ink, back) {
  const b = (typeof back === 'string' ? parseColor(back) : back)?.slice(0, 3) ?? [255, 255, 255];
  const i0 = typeof ink === 'string' ? parseColor(ink) : ink;
  const i = i0 ? over(i0, b) : [0, 0, 0];
  const base = ratio(i, b) >= HINT_MIN ? i : ratio([0, 0, 0], b) >= ratio([255, 255, 255], b) ? [0, 0, 0] : [255, 255, 255];
  for (let s = HINT_STRENGTH; s < 1; s += 0.01) {
    const c = base.map((v, k) => Math.round(v * s + b[k] * (1 - s)));
    if (ratio(c, b) >= HINT_MIN) return css(c);
  }
  return css(base);
}
