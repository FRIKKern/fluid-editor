// Dark Mode's contrast (ours, ss-dark-mode.js): a section Dark Mode switches to a dark theme keeps its text readable.
// For each dark theme the map sends a section to, its headings and paragraphs are read against its background by the
// WCAG formula of Edit Color Theme's marks (contrastOf): Heading 1 to 3 need 3:1, Heading 4 and Paragraph 1 to 3 need
// 4.5:1, and a link row the author set needs 4.5:1. When the palette's own colours fall short (the starter palette
// puts white on its purple Dark accent at 3.43:1), the switched sections get a derived background: the same hue and
// saturation at the nearest lightness that reads at the line, drawn only while Dark Mode holds ([data-dark-set]), so
// the light page and a section the author set to a dark theme stay as they are. If no background lightness can
// carry every row, the palette's heading, paragraph and header colours go to white or black on that background. A row the
// author set in Edit Color Theme is never changed: when one still falls short, Site Styles shows a warning instead.
import { rowValue, rowCss, contrastOf, SECTION_BG, ROW_NAMES, THEME_KEYS } from './theme-rows.js';
import { VARS, BASE_VARS, resolveSiteStyles } from './site-style-packs.js';
import { follows, darkMap, darkTheme } from './ss-dark-mode.js';
import { hslToRgb, rgbToHex, rgbToHslParts } from './color-math.js';

const at = (name) => ROW_NAMES.indexOf(name);
const HEADS = [['Heading 1', 3], ['Heading 2', 3], ['Heading 3', 3], ['Heading 4', 4.5]].map(([n, line]) => [at(n), line, 'heading']);
const BODY = [['Paragraph 1', 4.5], ['Paragraph 2', 4.5], ['Paragraph 3', 4.5]].map(([n, line]) => [at(n), line, 'body']);
// The header sits on the first section and takes its theme (CAP-HEADERTHEME.json): its title and links count too.
const HEADER = [['Site Title', 3], ['Navigation Links', 4.5]].map(([n, line]) => [at(n), line, 'header']);
// Links draw in the paragraph's colour until the author sets their row (site.css), so they count only then.
const LINKS = [['Text Links', 4.5], ['Heading Links', 4.5]].map(([n, line]) => [at(n), line, 'link']);
const INK = { heading: '--heading-color', body: '--section-ink' };
const WHITE = { rgb: [255, 255, 255], a: 1 }, BLACK = { rgb: [0, 0, 0], a: 1 };

// The dark themes Dark Mode sends a section to, each once, in the order of the theme list.
const targets = (styles) => {
  const map = darkMap(styles);
  return [...new Set(Object.keys(THEME_KEYS).map((n) => darkTheme(n, map)).filter((to, i) => to !== Object.keys(THEME_KEYS)[i]))];
};
const hex = (v, vars) => rgbToHex(v.rgb || hslToRgb(vars[v.role] || '0,0%,0%'));
const fmt = (r) => (Math.floor(r * 100) / 100).toFixed(2);

// One dark theme read with its rows: { theme, key, bg, bgOwn, css, rows, low }, each row { name, line, ratio, own, color }.
export function darkThemeContrast(styles, theme) {
  const { vars, picked } = resolveSiteStyles(styles);
  const v = Object.fromEntries(VARS.map((k, i) => [k, (vars || BASE_VARS)[i]]));
  const own = styles?.themeRows?.[theme] || {}, val = (i) => rowValue(styles, picked, theme, i);
  const checked = [...HEADS, ...BODY, ...HEADER, ...LINKS.filter(([i]) => own[i])];
  const bg0 = val(SECTION_BG), bgOwn = !!own[SECTION_BG];
  const ratios = (bg, ink = {}) => checked.map(([i, line, kind]) => { const fg = !own[i] && ink[kind] ? ink[kind] : val(i); return { i, line, kind, own: !!own[i], fg, ratio: contrastOf(fg, bg, v) }; });
  let bg = bg0, ink = {}, rows = ratios(bg0);
  if (!bgOwn && rows.some((r) => !r.own && r.ratio < r.line)) {
    // The background's hue and saturation, at the lightness nearest its own where every row the author left reads at
    // its line. When no lightness does, the headings first take the paragraphs' colour, then both take the palette's
    // Light or Dark, then plain white or black; the first that some lightness carries wins.
    const [h, s, l] = rgbToHslParts(hslToRgb(v[bg0.role] || '0,0%,0%')), from = Math.round(l * 10);
    const tone = (t) => ({ rgb: hslToRgb(`${h},${s}%,${t / 10}%`), a: 1 });
    const nearest = (inks) => {
      for (let d = 0; d <= 1000; d++) for (const t of [from - d, from + d]) if (t >= 0 && t <= 1000 && ratios(tone(t), inks).every((r) => r.own || r.ratio >= r.line)) return t;
      return null;
    };
    const body = own[BODY[1][0]] ? null : val(BODY[1][0]), both = (c) => ({ heading: c, body: c, header: c });
    const tries = [{}, ...(body ? [{ heading: body, header: body }] : []), both({ role: 'white', a: 1 }), both({ role: 'black', a: 1 }), both(WHITE), both(BLACK)];
    for (const inks of tries) { const t = nearest(inks); if (t !== null) { bg = tone(t); ink = inks; break; } }
    rows = ratios(bg, ink);
  }
  const key = THEME_KEYS[theme];
  const derived = bg !== bg0 ? ` --section-bg: ${rgbToHex(bg.rgb)};` : '';
  const inks = Object.entries(ink).filter(([kind]) => INK[kind]).map(([kind, c]) => ` ${INK[kind]}: ${rowCss(c)};`).join('');
  const css = (derived || inks ? `.page-section[data-dark-set="${key}"] {${derived}${inks} }\n` : '') + (ink.header ? `.site-header[data-dark-set="${key}"] { color: ${rowCss(ink.header)}; }\n` : '');
  const low = rows.filter((r) => r.ratio < r.line);
  return {
    theme, key, bg: rgbToHex(bg.rgb || hslToRgb(v[bg.role] || '0,0%,0%')), bgOwn, css,
    rows: rows.map((r) => ({ name: ROW_NAMES[r.i], line: r.line, ratio: r.ratio, own: r.own, color: hex(r.fg, v) })),
    low: low.map((r) => ({ name: ROW_NAMES[r.i], line: r.line, ratio: r.ratio, own: r.own, color: hex(r.fg, v) })),
  };
}

// Every dark theme Dark Mode uses; empty when Dark Mode is Off.
export const darkContrast = (styles) => (follows(styles) ? targets(styles).map((t) => darkThemeContrast(styles, t)) : []);

// The page's rules: the derived backgrounds and inks, for the switched sections only.
export const darkContrastCss = (styles) => darkContrast(styles).map((r) => r.css).join('');

// Site Styles' one warning, or '' when every switched section reads at its lines. It names each short row with its
// colour, its background and its ratio, then the fix.
export function darkContrastWarning(styles) {
  const short = darkContrast(styles).filter((r) => r.low.length);
  if (!short.length) return '';
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // One line per colour: the rows that share it, what they read and the most any of them needs.
  const items = short.flatMap((r) => {
    const by = new Map();
    for (const x of r.low) { const k = `${x.color}|${fmt(x.ratio)}`; by.set(k, [...(by.get(k) || []), x]); }
    return [...by.values()].map((xs) => `<li>${esc(r.theme)}: ${xs.map((x) => esc(x.name)).join(', ')} ${xs[0].color} on ${r.bgOwn ? 'your background ' : ''}${r.bg} ${xs.length > 1 ? 'read' : 'reads'} ${fmt(xs[0].ratio)}:1, ${xs.length > 1 ? 'need' : 'needs'} ${Math.max(...xs.map((x) => x.line))}:1</li>`);
  });
  const themes = short.map((r) => esc(r.theme)).join(' and ');
  return `<div class="ss-dark-warn" role="note"><p><strong>Low contrast in dark mode.</strong> Colours you set in ${themes} are hard to read for visitors in dark mode:</p><ul>${items.join('')}</ul><p>To fix it, open Colors, then ${themes}, and make those rows${short.some((r) => r.bgOwn) ? ' or the Section Background' : ''} lighter or darker, or pick another dark theme below.</p></div>`;
}
