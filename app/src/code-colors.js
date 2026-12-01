// The Code Editor view's colour swatch (ours, not read on the oracle). With the caret in a colour written in CSS (CSS
// mode, or an HTML style tag or style attribute) a swatch of it shows by the status line; a press opens the colour
// picker, and the picked colour goes into the code in the form it was written: #abc or #aabbcc in the same case, rgb()
// and rgba() with their alpha, hsl() as hsl(). One edit, so one undo takes it back (code-keys.js write).
import { fullOf, realOf } from './code-fold.js';
import { write } from './code-keys.js';

const HEX = /#(?:[\da-f]{6}|[\da-f]{3})(?![\w-])/gi, FN = /\b(rgba?|hsla?)\(([^()]*)\)/gi;
const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
const channel = (s) => (/%$/.test(s) ? clamp(parseFloat(s) * 2.55) : clamp(parseFloat(s)));

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)].map((x) => clamp(x * 255));
}
function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((h * 60 + 360) % 360), Math.round(s * 100), Math.round(l * 100)];
}

// One written colour: its place, its rgb and the form it was written in, or null.
function readHex(word, from) {
  const d = word.slice(1), long = d.length === 6 ? d : d.replace(/./g, '$&$&');
  return { from, to: from + word.length, rgb: [0, 2, 4].map((i) => parseInt(long.slice(i, i + 2), 16)), form: d.length === 3 ? 'hex3' : 'hex6', upper: /[A-F]/.test(d) && !/[a-f]/.test(d) };
}
function readFn(name, args, from, to) {
  const [main, slash] = args.split('/'), parts = main.trim().split(/\s*,\s*|\s+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4 || (slash != null && parts.length !== 3)) return null;
  if (parts.slice(0, 3).some((p) => !/^-?[\d.]+(?:%|deg)?$/.test(p))) return null;
  const alpha = slash != null ? slash.trim() : parts[3] ?? null, hsl = name.toLowerCase().startsWith('hsl');
  const rgb = hsl ? hslToRgb(parseFloat(parts[0]), parseFloat(parts[1]), parseFloat(parts[2])) : parts.slice(0, 3).map(channel);
  return { from, to, rgb, form: hsl ? 'hsl' : 'rgb', name, alpha, comma: args.includes(',') };
}
function colourIn(text, a, b, at) {
  const s = text.slice(a, b);
  for (const m of s.matchAll(HEX)) {
    const from = a + m.index, to = from + m[0].length;
    if (at < from || at > to) continue;
    const next = /[{};]/.exec(s.slice(m.index + m[0].length));
    if (next?.[0] !== '{') return readHex(m[0], from); // before a { it is a selector's id
  }
  for (const m of s.matchAll(FN)) {
    const from = a + m.index, to = from + m[0].length;
    if (at >= from && at <= to) return readFn(m[1], m[2], from, to);
  }
  return null;
}

// The colour the offset sits in (either end counts), in CSS, or in HTML's style tags and style attributes.
export function colourAt(text, offset, lang) {
  text = String(text);
  if (lang === 'css') return colourIn(text, 0, text.length, offset);
  if (lang !== 'html') return null;
  for (const m of text.matchAll(/<style\b[^>]*>([\s\S]*?)(?:<\/style|$)/gi)) {
    const a = m.index + m[0].length - m[1].length - (/<\/style$/i.test(m[0]) ? 7 : 0), b = a + m[1].length;
    if (offset >= a && offset <= b) return colourIn(text, a, b, offset);
  }
  for (const m of text.matchAll(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi)) {
    const v = m[2] ?? m[3], a = m.index + m[0].length - 1 - v.length, b = a + v.length;
    if (offset >= a && offset <= b) return colourIn(text, a, b, offset);
  }
  return null;
}

const hexOf = (rgb) => `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
// The picked #rrggbb written as the colour c was.
export function recolour(c, picked) {
  const rgb = [1, 3, 5].map((i) => parseInt(picked.slice(i, i + 2), 16));
  if (c.form === 'hex3' || c.form === 'hex6') {
    let h = hexOf(rgb);
    if (c.form === 'hex3' && h[1] === h[2] && h[3] === h[4] && h[5] === h[6]) h = `#${h[1]}${h[3]}${h[5]}`;
    return c.upper ? h.toUpperCase() : h;
  }
  const [x, y, z] = c.form === 'hsl' ? ((v) => [v[0], `${v[1]}%`, `${v[2]}%`])(rgbToHsl(rgb)) : rgb;
  if (c.comma) return `${c.name}(${x}, ${y}, ${z}${c.alpha != null ? `, ${c.alpha}` : ''})`;
  return `${c.name}(${x} ${y} ${z}${c.alpha != null ? ` / ${c.alpha}` : ''})`;
}

// Beside the status line: a label holding the picker, so a press on the swatch opens it.
export const swatchHtml = () => '<label class="code-swatch" title="Pick a colour" hidden><input type="color" aria-label="Colour" data-code-swatch></label>';

const fieldOf = (modal) => modal.querySelector('.bp-code textarea');
const caretColour = (f) => {
  const s = realOf(f, f.selectionStart), e = realOf(f, f.selectionEnd);
  return s === e ? { at: s, c: colourAt(fullOf(f), s, f.closest('.bp-code')?.dataset.lang) } : { at: s, c: null };
};
// Run with the status line on every caret move (code-goto.js).
export function paintSwatch(modal) {
  const box = modal.querySelector('.code-swatch'), f = fieldOf(modal);
  if (!box || !f) return;
  const pick = box.querySelector('input');
  if (document.activeElement === pick) return; // the picker is open: the caret has not moved
  const { c } = caretColour(f);
  box.hidden = !c;
  if (!c) return;
  box.style.backgroundColor = `rgb(${c.rgb.join(', ')})`;
  pick.value = hexOf(c.rgb);
}

if (typeof document !== 'undefined') {
  document.addEventListener('change', (e) => {
    if (!e.target.matches?.('#code-modal [data-code-swatch]')) return;
    const modal = e.target.closest('#code-modal'), f = fieldOf(modal);
    if (!f) return;
    const { at, c } = caretColour(f), v = fullOf(f);
    if (!c || !/^#[\da-f]{6}$/i.test(e.target.value)) return;
    const put = recolour(c, e.target.value.toLowerCase());
    if (put === v.slice(c.from, c.to)) return;
    const caret = Math.min(at, c.from + put.length);
    f.focus();
    write(f, { value: v.slice(0, c.from) + put + v.slice(c.to), start: caret, end: caret }, 'none');
    paintSwatch(modal);
  }, true);
}
