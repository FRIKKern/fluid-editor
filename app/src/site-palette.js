// Edit Palette and the color popover of Edit Color Theme's rows (U12, parity/findings/CAP-THEMEROWS.json).
import { contrast, hslToRgb, rgbToHex, rgbToHsv, hexOf, hexToRgb, rgbToHsl, rgbToHslParts, mapAria, hueAria } from './color-math.js';
import { PRESETS } from './theme-rows-data.js';
import { namedColor } from './color-names.js';
import { CIRCLE_ROLES, roleOfCircle } from './theme-rows.js';
import { contrastHtml } from './palette-contrast.js';
import { seeAs } from './palette-cvd.js';
import { ALL_LOCKED, allLocked, locksHtml } from './palette-locks.js';
import { paletteCopyHtml } from './palette-copy.js';
import { HARMONIES, harmonyPalette, wheelHtml } from './palette-harmony.js';
import { paletteRgb } from './palette-colors.js';

const svg = (d) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CHEV_DOWN = '<path d="M6 9l6 6 6-6"/>';
export const SWATCHES = [['Light', 'white'], ['Light accent', 'lightAccent'], ['Accent', 'accent'], ['Dark accent', 'darkAccent'], ['Dark', 'black']];
// Lighter and darker colors a From Color row makes: the accent's hue turned, fixed saturation and lightness.
export const FROM_COLOR = [['Monochrome', 0], ['Complementary', 180], ['Analogous I', 45], ['Analogous II', -45]];
const turned = (accent, d) => { const h = (((parseFloat(accent) + d) % 360) + 360) % 360; return { lightAccent: `${h},40%,94%`, darkAccent: `${h},40%,15%` }; };
export const fromColor = (accent, i) => turned(accent, FROM_COLOR[i][1]);
// Swap Light and Dark (ours): the light and dark ends of the palette trade places; Accent stays. Its button sits
// under the tab body, so the swatches, map and tabs keep the oracle's places (CAP rows in marks-check).
export const swapEnds = (v) => ({ white: v.black, lightAccent: v.darkAccent, darkAccent: v.lightAccent, black: v.white });
// Shuffle (ours): a new palette round an accent of random hue and lively saturation; Light near white and Dark near black
// take its hue, and the two accents are turned from it as a From Color row turns them. A roll is taken only when Dark on
// Light reads 7:1 and Accent on Light 3:1, else it rolls again. keepAccent keeps the Accent and rolls the rest; a kept
// Accent under 3:1 even on white waives its test. rand gives 0 to 1 (Math.random, or a seeded one); null if no roll reads.
export function shufflePalette(v, rand, keepAccent = false) {
  const n = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const testAccent = !keepAccent || contrast(v.accent, '0,0%,100%') >= 3;
  for (let i = 0; i < 200; i++) {
    const h = keepAccent ? ((Math.round(parseFloat(v.accent)) % 360) + 360) % 360 : n(0, 359);
    const accent = keepAccent ? v.accent : `${h},${n(55, 90)}%,${n(35, 55)}%`;
    const white = `${h},${n(10, 40)}%,${n(95, 98)}%`, black = `${h},${n(10, 40)}%,${n(5, 12)}%`;
    const t = fromColor(accent, n(0, FROM_COLOR.length - 1));
    if (contrast(black, white) >= 7 && (!testAccent || contrast(accent, white) >= 3)) return { white, lightAccent: t.lightAccent, accent, darkAccent: t.darkAccent, black };
  }
  return null;
}
// Paste a palette (ours): text holding two to five colours (#264653, 2a9d8f, rgb(233, 196, 106), tomato, or a palette link whose
// path is hex codes joined by dashes) sets the palette. Sorted by lightness, the lightest is Light and the darkest Dark;
// of five, the most saturated of the middle three is Accent (the middle one on a tie), the lighter of the other two
// Light accent, the darker Dark accent. Two to four fill Light, Dark, then Accent and Light accent. Else null.
// The colours in pasted text, in order, as [token, bare] (bare: a six-digit hex code or a word, with no '#'). One walk,
// the tokens and order of matchAll(/(?<![0-9a-z#])(?:rgb|hsl)a?\([^)]*\)|#[\da-f]{3,8}(?![0-9a-z])|(?<![0-9a-z#])
// ([\da-f]{6}|[a-z]{3,20})(?![0-9a-z])/gi), which retried [^)]* to the end at each 'rgb(' with no ')' after it.
const isDigit = (c) => c >= 48 && c <= 57;
const isLetter = (c) => (c | 32) >= 97 && (c | 32) <= 122;
const isAlnum = (c) => isDigit(c) || isLetter(c);
const isHex = (c) => isDigit(c) || ((c | 32) >= 97 && (c | 32) <= 102);
function colorTokens(s) {
  const out = [], n = s.length, at = (i) => (i < n ? s.charCodeAt(i) : -1);
  let close = -2; // the first ')' at or after the last place asked, -1 when there is none
  const closeFrom = (i) => {
    if (close !== -1 && close < i) close = s.indexOf(')', i);
    return close;
  };
  for (let p = 0; p < n;) {
    const c = at(p), free = p === 0 || (!isAlnum(at(p - 1)) && at(p - 1) !== 35);
    let end = -1, bare;
    if (free && n - p >= 4) {
      const a = c | 32, b = at(p + 1) | 32, d = at(p + 2) | 32;
      if ((a === 114 && b === 103 && d === 98) || (a === 104 && b === 115 && d === 108)) {
        let q = p + 3;
        if ((at(q) | 32) === 97 && at(q + 1) === 40) q++;
        if (at(q) === 40) {
          const k = closeFrom(q + 1);
          if (k !== -1) end = k + 1;
        }
      }
    }
    if (end < 0 && c === 35) {
      let k = 0;
      while (k < 9 && isHex(at(p + 1 + k))) k++;
      if (k >= 3 && k <= 8 && !isAlnum(at(p + 1 + k))) end = p + 1 + k;
    }
    if (end < 0 && free) {
      let k = 0;
      while (k < 6 && isHex(at(p + k))) k++;
      if (k === 6 && !isAlnum(at(p + 6))) end = p + 6;
      else {
        k = 0;
        while (k < 21 && isLetter(at(p + k))) k++;
        if (k >= 3 && k <= 20 && !isAlnum(at(p + k))) end = p + k;
      }
      if (end >= 0) bare = s.slice(p, end);
    }
    if (end < 0) { p++; continue; }
    out.push([s.slice(p, end), bare]);
    p = end;
  }
  return out;
}
export function paletteFromText(text) {
  const found = [];
  for (const [token, bare] of colorTokens(String(text))) {
    // paletteRgb splits on /\s*\/\s*/ and /\s*,\s*/, which retry at each space of a long run with no '/' or ','. One space
    // reads as the run did: it parts the same pieces, and a piece with space inside is no number either way.
    const rgb = bare ? hexToRgb(`#${bare}`) || namedColor(bare) : paletteRgb(token.replace(/\s+/g, ' '));
    if (rgb) found.push(rgb);
  }
  if (found.length < 2 || found.length > 5) return null;
  const c = found.map((rgb) => { const [, s, l] = rgbToHslParts(rgb); return { hsl: rgbToHsl(rgb), s, l }; }).sort((a, b) => b.l - a.l);
  const out = { white: c[0].hsl, black: c[c.length - 1].hsl }, mid = c.slice(1, -1);
  if (mid.length === 3) {
    const a = [1, 0, 2].reduce((best, i) => (mid[i].s > mid[best].s + 0.01 ? i : best), 1), rest = mid.filter((_, i) => i !== a);
    return { ...out, accent: mid[a].hsl, lightAccent: rest[0].hsl, darkAccent: rest[1].hsl };
  }
  const bySat = [...mid].sort((a, b) => b.s - a.s);
  if (bySat[0]) out.accent = bySat[0].hsl;
  if (bySat[1]) out.lightAccent = bySat[1].hsl;
  return out;
}
export const FORMATS = { Hex: ['Hex'], RGB: ['Red', 'Green', 'Blue'], HSL: ['Hue', 'Saturation', 'Lightness'] };

const strip = (colors) => `<span class="ss-strip">${colors.map((c) => `<span style="background:${c}"></span>`).join('')}</span>`;
function mapHtml(rgb, hue) {
  const [, s, v] = rgbToHsv(rgb);
  return `<div class="ss-map" data-cmap style="background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${hue},100%,50%))"><span class="ss-handle" role="slider" tabindex="0" aria-label="Color Map" ${mapAria(s, v)} style="left:${s * 100}%;top:${(1 - v) * 100}%;background:${rgbToHex(rgb)}"></span></div>`;
}
// A track's handle stops 11px short of each end.
const onTrack = (f) => `left:calc(11px + ${f} * (100% - 22px))`;
const hueHtml = (hue) => `<div class="ss-hue" data-chue><span class="ss-handle" role="slider" tabindex="0" aria-label="Hue slider" ${hueAria(hue)} style="${onTrack(hue / 360)};background:hsl(${hue},100%,50%)"></span></div>`;
function values(rgb, format) {
  if (format === 'RGB') return rgb;
  if (format === 'HSL') return rgbToHslParts(rgb).map(Math.round);
  return [rgbToHex(rgb)];
}
// The eyedropper (ours): where the browser has the EyeDropper API, a button beside the boxes takes a color from the screen.
// A cancelled pick, or a value it cannot read, gives null. open() runs at once, inside the press that asked for it.
export const canPickColor = () => typeof globalThis.EyeDropper === 'function';
export async function pickScreenColor() {
  try {
    const { sRGBHex } = await new globalThis.EyeDropper().open();
    return typeof sRGBHex === 'string' ? paletteRgb(sRGBHex.trim()) : null;
  } catch { return null; }
}
const EYE = '<path d="M14.5 6.5l3 3M4 20l1.5-.5L16 9l-1-1L4.5 18.5zM15 5l1.8-1.8a1.6 1.6 0 0 1 2.3 0l.7.7a1.6 1.6 0 0 1 0 2.3L18 8"/>';
export const eyeButtonHtml = (attr = 'data-ceye', cls = 'ss-eye') => (canPickColor() ? `<button type="button" class="${cls}" ${attr} aria-label="Pick a color from the screen" title="Pick a color from the screen">${svg(EYE)}</button>` : '');
const eyeHtml = () => eyeButtonHtml();
function formatRow(rgb, format, open, extra = '') {
  const inputs = FORMATS[format].map((n, i) => `<label class="ss-hex-in"><input type="text" data-cformat="${format}" aria-label="${n}" value="${values(rgb, format)[i]}"></label>`).join('');
  return `<div class="ss-hex is-${format}"><button type="button" class="ss-format" role="combobox" aria-label="Color format" aria-expanded="${!!open}" data-cformat-open><span>${format}</span>${svg(CHEV_DOWN)}</button>${inputs}${extra}${eyeHtml()}${open ? `<div class="ss-format-list" role="listbox">${Object.keys(FORMATS).map((f) => `<button type="button" role="option" aria-selected="${f === format}" data-cformat-pick="${f}">${f}</button>`).join('')}</div>` : ''}</div>`;
}

// Saved palettes (ours, not read on the oracle): Save current palette keeps the five colours as they stand, newest first,
// twelve at most. Kept in browser storage under their own key, never in the page, so every page and site edited here sees
// them; a storage that throws reads as none and Save is hidden.
const SAVED_KEY = 'fe-saved-palettes', SAVED_MAX = 12;
const fiveOf = (p) => Object.fromEntries(SWATCHES.map(([, k]) => [k, p[k]]));
const samePal = (a, b) => SWATCHES.every(([, k]) => a[k] === b[k]);
export const savedPalettes = {
  usable() { try { localStorage.getItem(SAVED_KEY); return true; } catch { return false; } },
  list() {
    try { const v = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); return Array.isArray(v) ? v.filter((p) => p && SWATCHES.every(([, k]) => typeof p[k] === 'string')).slice(0, SAVED_MAX) : []; } catch { return []; }
  },
  write(list) { try { localStorage.setItem(SAVED_KEY, JSON.stringify(list.slice(0, SAVED_MAX))); } catch {} },
  add(p) { const five = fiveOf(p); savedPalettes.write([five, ...savedPalettes.list().filter((x) => !samePal(x, five))]); },
  remove(i) { savedPalettes.write(savedPalettes.list().filter((_, j) => j !== i)); },
};
const savedHtml = (v) => {
  const rows = savedPalettes.list().map((p, i) => {
    const on = samePal(p, v);
    return `<div class="ss-pal-saved${on ? ' is-on' : ''}"><button type="button" class="ss-pal-mine" data-pal-saved="${i}" aria-label="Saved palette ${i + 1}${on ? ', in use' : ''}"${on ? ' aria-current="true"' : ''}>${strip(SWATCHES.map(([, k]) => `hsl(${p[k]})`))}</button><button type="button" class="ss-pal-rm" data-pal-saved-rm="${i}" aria-label="Remove saved palette ${i + 1}">Remove</button></div>`;
  }).join('');
  return rows ? `<div class="ss-from-l ss-pal-saved-h">Saved</div>${rows}` : '';
};

const DROP = '<svg class="ss-drop-i" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="16" cy="16" r="15"/><path d="M16 24V9M10 15l6-6 6 6"/></svg><span class="ss-drop-t">Drop an image here, or click to browse.</span>';
export function paletteHtml(v, pal, five) {
  const now = v[pal.swatch], rgb = hslToRgb(now), hue = parseFloat(now);
  const tabs = ['Presets', 'From Image', 'From Color'].map((t) => `<button type="button" class="ss-tab${pal.tab === t ? ' is-on' : ''}" role="tab" aria-selected="${pal.tab === t}" data-pal-tab="${t}" aria-label="${t}">${t}</button>`).join('')
    // Contrast (ours): an icon tab with its own class, so the oracle's three tabs keep their places and count.
    + `<button type="button" class="ss-ctab${pal.tab === 'Contrast' ? ' is-on' : ''}" role="tab" aria-selected="${pal.tab === 'Contrast'}" data-pal-tab="Contrast" aria-label="Contrast" title="Contrast">${svg('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>')}</button>`;
  let body = '';
  // The Saved group heads the Presets tab once it holds a row; its Save button sits under the tab body, as Swap does, so
  // with none saved the presets keep the oracle's places.
  if (pal.tab === 'Presets') body = savedHtml(v) + PRESETS.map((p, i) => `<button type="button" class="ss-pal-row" data-pal-preset="${i}" aria-label="Palette with accent ${p[2]}">${strip(p)}</button>`).join('');
  else if (pal.tab === 'Contrast') body = contrastHtml(v, pal.pair, pal.see);
  else if (pal.tab === 'From Color') body = FROM_COLOR.map(([name], i) => { const t = fromColor(v.accent, i); return `<div class="ss-from-l">${name}</div><button type="button" class="ss-pal-row" data-pal-from="${i}" aria-label="${name}">${strip([v.white, t.lightAccent, v.accent, t.darkAccent, v.black].map((c) => `hsl(${c})`))}</button>`; }).join('')
    // Harmonies (ours, palette-harmony.js): past the oracle's four rows, so theirs keep their places; the wheel heads them.
    + `<div class="ss-harm">${wheelHtml(v)}${Object.keys(HARMONIES).map((name) => `<div class="ss-harm-l">${name}</div><button type="button" class="ss-pal-row" data-pal-harm="${name}" aria-label="${name}">${strip(SWATCHES.map(([, k]) => `hsl(${(harmonyPalette(v, name) || v)[k]})`))}</button>`).join('')}</div>`;
  else {
    // From Image (ours): a press picks a file and a drop takes one; the palette rows follow the picture, as From Color's do.
    const img = pal.image;
    body = `<label class="ss-drop${img ? ' has-img' : ''}" data-pal-drop>${img ? `<img class="ss-drop-img" alt="" src="${img.src}">` : DROP}<input type="file" accept="image/*" hidden data-pal-image aria-label="Image for a palette"></label>${(img?.rows || []).map((p, i) => `<div class="ss-from-l">Image palette ${i + 1}</div><button type="button" class="ss-pal-row" data-pal-img="${i}" aria-label="Image palette ${i + 1}">${strip(SWATCHES.map(([, k]) => `hsl(${p[k]})`))}</button>`).join('')}`;
  }
  // See as (palette-cvd.js): on the Contrast tab the five swatches show as that eye sees them.
  if (pal.tab === 'Contrast' && pal.see && pal.see !== 'typical') five = Object.fromEntries(Object.entries(seeAs(v, pal.see)).map(([k, c]) => [k, `hsl(${c})`]));
  return `<div class="ss-swatches">${SWATCHES.map(([n, k]) => `<button type="button" class="ss-swatch${pal.swatch === k ? ' is-on' : ''}" role="checkbox" aria-checked="${pal.swatch === k}" data-pal-swatch="${k}" aria-label="${n} ${hexOf(v[k])}" style="background:${five[k]}"></button>`).join('')}${locksHtml(pal.locks)}</div>
    ${mapHtml(rgb, hue)}${hueHtml(hue)}${formatRow(rgb, pal.format, pal.list)}<div class="ss-tabs" role="tablist" aria-label="Palette source">${tabs}</div>${body}${pal.tab === 'Presets' && savedPalettes.usable() ? '<button type="button" class="ss-swap" data-pal-save>Save current palette</button>' : ''}<button type="button" class="ss-swap" data-pal-swap>Swap Light and Dark</button>${allLocked(pal.locks) ? `<button type="button" class="ss-swap" data-pal-shuffle disabled aria-describedby="ss-lock-note">Shuffle</button><p class="ss-lock-note" id="ss-lock-note">${ALL_LOCKED}</p>` : '<button type="button" class="ss-swap" data-pal-shuffle title="Shift+press keeps the Accent; locked colours stay">Shuffle</button>'}${paletteCopyHtml(v)}`;
}

// The small popover: the five palette circles, Custom color and the opacity track. Custom color adds the map, hue,
// a sixth circle and the number boxes. A row this theme changed adds Reset row at the foot (ours), which puts it back
// to the theme's own colour.
const RESET_ROW = '<button type="button" class="ss-dot-reset" data-dot-reset>Reset row</button>';
export function dotPopHtml(value, dot, v, changed = false) {
  const rgb = value.rgb || hslToRgb(v[value.role]), a = value.a ?? 1, hue = rgbToHslParts(rgb)[0];
  const circle = (c) => { const role = roleOfCircle(c), hex = hexOf(v[role]), on = !value.rgb && value.role === role; return `<label class="ss-circle${on ? ' is-on' : ''}"><input type="checkbox" data-dot-role="${role}" aria-label="Color ${hex}"${on ? ' checked' : ''}><span style="background:${hex}"></span></label>`; };
  const circles = CIRCLE_ROLES.map(circle).join('');
  const opacity = `<div class="ss-alpha" data-calpha style="--c:${rgb.join(',')}"><span class="ss-handle" role="slider" tabindex="0" aria-label="Opacity slider" aria-valuenow="${Number(a.toFixed(2))}" aria-valuemin="0" aria-valuemax="1" aria-valuetext="${Math.round(a * 100)}%" style="${onTrack(a)};background:rgba(${rgb.join(',')},${a})"></span></div>`;
  const reset = changed ? RESET_ROW : '';
  if (!dot.custom) return `<div class="ss-circles">${circles}<button type="button" class="ss-plus" data-dot-custom aria-label="Custom color">${svg('<path d="M12 5v14M5 12h14"/>')}</button></div>${opacity}${reset}`;
  const sixth = `<label class="ss-circle${value.rgb ? ' is-on' : ''}"><input type="checkbox" aria-label="Color rgb(${rgb.join(', ')})"${value.rgb ? ' checked' : ''} data-dot-custom><span style="background:${rgbToHex(rgb)}"></span></label>`;
  const alphaBox = `<label class="ss-hex-in ss-hex-a"><input type="text" data-calpha-in aria-label="Alpha" value="${Math.round(a * 100)}%"></label>`;
  return `${mapHtml(rgb, hue)}<div class="ss-circles ss-circles-6">${circles}${sixth}</div>${hueHtml(hue)}${opacity}${formatRow(rgb, dot.format, dot.list, alphaBox)}${reset}`;
}
// Measured: both popovers center on their row. Reset row adds its own height (ours).
export const DOT_POP_HEIGHT = { small: 117, custom: 430, reset: 36 };
export const dotPopHeight = (custom, changed = false) => (custom ? DOT_POP_HEIGHT.custom : DOT_POP_HEIGHT.small) + (changed ? DOT_POP_HEIGHT.reset : 0);
export function dotPopTop(rowCenter, custom, windowHeight, changed = false) {
  const h = dotPopHeight(custom, changed);
  return Math.max(8, Math.min(rowCenter - h / 2, windowHeight - h - 8));
}
