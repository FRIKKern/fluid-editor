// Site Styles > Fonts > Type Sheet (ours): every text style of the site on one sheet, each line drawn in its font on the
// first section's theme, with its size in px at the canvas's width, its font name and weight. A line opens the view that
// sets it; the sheet writes nothing. Sizes follow site.css's size formula, as the Fonts card's sample follows the styles in force.
import { TYPE_DEFAULTS, resolveSiteStyles, baseSize, fontName, fontFamilyCss } from './site-style-packs.js';
import { fontInRow } from './font-list.js';
import { formFont, formFontRem, formFontStyle } from './form-rows.js';

// site.css: a phone in portrait scales with the height, else with the width, capped where the page reaches its max width.
export function fluidPx(v, width, height, rem, maxWidth) {
  if (width <= 767 && height >= width) return (v - 1) * 0.012 * Math.min(height, 900) + rem;
  return Math.min((v - 1) * 0.012 * width + rem, Math.max((v - 1) * 0.012 * maxWidth + rem, v * rem));
}

// The 14 lines: { name, size (whole px), font, family, weight, view }.
export function sheetRows(styles, width, height = 0) {
  const pack = resolveSiteStyles(styles).font, t = styles?.type || {}, rem = baseSize(styles), maxW = styles?.space?.width ?? 1400;
  const fluid = (v) => fluidPx(v, width, height, rem, maxW);
  const hv = (n) => t.h?.[`s${n}`] ?? (n === 1 ? pack?.sz?.h1 : null) ?? TYPE_DEFAULTS.h[`s${n}`];
  const pv = (n) => t.p?.[`s${n}`] ?? (n === 2 ? pack?.sz?.p : null) ?? TYPE_DEFAULTS.p[`s${n}`];
  const hw = t.h?.weight ?? pack?.hw ?? 400, pw = t.p?.weight ?? pack?.pw ?? 400;
  const row = (name, px, font, weight, view) => ({ name, size: Math.round(px), font: fontName(font), family: fontFamilyCss(font), weight: Number(weight), view });
  const rows = [
    ...[1, 2, 3, 4].map((n) => row(`Heading ${n}`, fluid(hv(n)), fontInRow(styles, 'h'), hw, 'Headings')),
    ...[1, 2, 3].map((n) => row(`Paragraph ${n}`, fluid(pv(n)), fontInRow(styles, 'p'), pw, 'Paragraphs')),
    // site.css draws a Monospace block in Poppins 500 at 1rem; Miscellaneous holds the site's other small type.
    row('Monospace', rem, 'Poppins', 500, 'FontMisc'),
    row('Text link', fluid(pv(2)), fontInRow(styles, 'p'), pw, 'Paragraphs'),
  ];
  for (const k of ['primary', 'secondary', 'tertiary']) {
    const s = t[k]?.size ?? pack?.sz?.btn, px = s != null ? (s - 1) * 0.012 * width + rem : 16;
    rows.push(row(`${k[0].toUpperCase()}${k.slice(1)} button`, px, fontInRow(styles, k), t[k]?.weight ?? pack?.sz?.bw ?? pack?.pw ?? 500, 'FontButtons'));
  }
  // A form row takes its size name's value (form-rows.js fontSize); a Heading style takes the Headings font.
  const named = { 'Paragraph 1': pv(1), 'Paragraph 2': pv(2), 'Paragraph 3': pv(3), 'Heading 1': hv(1), 'Heading 2': hv(2), 'Heading 3': hv(3), 'Heading 4': hv(4), Miscellaneous: t.misc?.size ?? pv(2) };
  for (const r of ['Input', 'Caption']) {
    const size = formFont(styles, r), head = formFontStyle(styles, r) === 'Heading';
    rows.push(row(`Form ${r}`, size === 'Custom' ? formFontRem(styles, r) * rem : fluid(named[size] ?? 1), fontInRow(styles, head ? 'h' : 'p'), head ? hw : pw, 'FormFonts'));
  }
  return rows;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// theme: { bg, ink } of the first section. A sample is drawn no larger than 34px so a line fits the panel; its label says the true size.
export function typeSheetHtml(styles, { width = 1200, height = 900, theme } = {}) {
  const bg = theme?.bg || '#fff', ink = theme?.ink || '#000';
  return `<p class="ss-lead">Every text style of the site, at the canvas's width. Press one to set it.</p><div class="ss-ts" style="background:${bg};color:${ink}">${sheetRows(styles, width, height).map((r) => `<button type="button" class="ss-ts-line" data-ss-view="${r.view}" data-ss-sheet aria-label="${r.name}, ${r.size}px, ${esc(r.font)} ${r.weight}" style="font-family:${esc(r.family)};font-weight:${r.weight}"><span class="ss-ts-s" style="font-size:${Math.min(r.size, 34)}px${r.name === 'Text link' ? ';text-decoration:underline' : ''}">${r.name}</span><span class="ss-ts-m"><span class="ss-ts-px">${r.size}px</span> · ${esc(r.font)} ${r.weight}</span></button>`).join('')}</div>`;
}
