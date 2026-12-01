// Site Styles > Fonts > Type Sheet (ours): every text style of the site on one sheet, in its own font, weight and size at the
// canvas's width, on the first section's colours. A line opens the view that sets it; the sheet stores nothing.
// Sizes follow site.css's formula (the canvas's h1 to h4, .sqsrte-large and -small, body), the theme's sizes and the type rows,
// as siteStylesCss writes them; a form's Input is 16px and its Caption Paragraph 3 until Forms > Fonts sets them (form-rows.js).
import { TYPE_DEFAULTS, SPACE_DEFAULTS, resolveSiteStyles, baseSize, fontName, fontFamilyCss } from './site-style-packs.js';
import { fontInRow } from './font-list.js';
import { formFont, formFontRem, formFontStyle } from './form-rows.js';

// One size value in px: the page's own formula at this canvas (phones in portrait scale with the height).
export function sizePx(value, { width = 1280, height = 800, base = 16, maxWidth = SPACE_DEFAULTS.width } = {}) {
  if (width < 768 && height > width) return (value - 1) * 0.012 * Math.min(height, 900) + base;
  return Math.min((value - 1) * 0.012 * width + base, Math.max((value - 1) * 0.012 * maxWidth + base, value * base));
}

// The sheet's lines: { name, size (px, rounded), font, weight, view }. canvas: { width, height } of the canvas page.
export function sheetRows(styles, canvas = {}) {
  const font = resolveSiteStyles(styles).font, z = font?.sz || {}, type = styles?.type || {};
  const at = { ...canvas, base: baseSize(styles), maxWidth: styles?.space?.width ?? SPACE_DEFAULTS.width };
  const px = (v) => sizePx(v, at);
  const h = (n) => type.h?.[`s${n}`] ?? (n === 1 ? z.h1 : null) ?? TYPE_DEFAULTS.h[`s${n}`];
  const p = (n) => type.p?.[`s${n}`] ?? (n === 2 ? z.p : null) ?? TYPE_DEFAULTS.p[`s${n}`];
  const head = { font: fontInRow(styles, 'h'), weight: type.h?.weight ?? font?.hw ?? TYPE_DEFAULTS.h.weight, italic: type.h?.style === 'Italic' };
  const para = { font: fontInRow(styles, 'p'), weight: type.p?.weight ?? font?.pw ?? TYPE_DEFAULTS.p.weight, italic: type.p?.style === 'Italic' };
  // A form size by its name in Forms > Fonts.
  const named = (name, rem) => {
    if (name === 'Custom') return rem * at.base;
    if (name === 'Miscellaneous') return px(type.misc?.size ?? p(2));
    const [kind, n] = name.split(' ');
    return px(kind === 'Heading' ? h(Number(n)) : p(Number(n)));
  };
  const form = (row, fallback) => ({ ...(formFontStyle(styles, row) === 'Heading' ? head : para), size: styles?.forms?.fonts?.[row] ? named(formFont(styles, row), formFontRem(styles, row)) : fallback, view: 'FormFonts' });
  const button = (k, name) => {
    const t = type[k] || {}, size = t.size ?? z.btn;
    return { name, font: fontInRow(styles, k), weight: t.weight ?? z.bw ?? font?.pw ?? TYPE_DEFAULTS.button.weight, italic: t.style === 'Italic', size: size != null ? (size - 1) * 0.012 * (at.width ?? 1280) + at.base : px(p(2)), view: 'FontButtons' };
  };
  const rows = [
    ...[1, 2, 3, 4].map((n) => ({ name: `Heading ${n}`, ...head, size: px(h(n)), view: 'Headings' })),
    ...[1, 2, 3].map((n) => ({ name: `Paragraph ${n}`, ...para, size: px(p(n)), view: 'Paragraphs' })),
    { name: 'Monospace', font: 'monospace', weight: 400, italic: false, size: at.base, view: 'FontMisc' },
    { name: 'Text link', ...para, size: px(p(2)), view: 'Paragraphs', link: true },
    button('primary', 'Primary Button'), button('secondary', 'Secondary Button'), button('tertiary', 'Tertiary Button'),
    { name: 'Input', ...form('Input', 16) },
    { name: 'Caption', ...form('Caption', px(p(3))) },
  ];
  return rows.map((r) => ({ ...r, size: Math.round(r.size) }));
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
// The view: theme { bg, ink } is the first section's colour theme. A line draws at its size up to 40px, its real size beside it.
export function typeSheetHtml(styles, { canvas, theme } = {}) {
  const bg = theme?.bg || '#fff', ink = theme?.ink || '#000';
  const line = (r) => {
    const family = r.font === 'monospace' ? 'monospace' : fontFamilyCss(r.font), meta = `${r.size}px · ${fontName(r.font)} ${r.weight}`;
    const look = `font-family:${esc(family)};font-weight:${r.weight};font-style:${r.italic ? 'italic' : 'normal'};font-size:${Math.min(r.size, 40)}px;line-height:1.2;${r.link ? 'text-decoration:underline;' : ''}white-space:nowrap;overflow:hidden;text-overflow:ellipsis`;
    return `<button type="button" class="ss-ts-line" data-ss-view="${r.view}" data-ss-sheet aria-label="${esc(`${r.name}, ${meta}`)}" style="display:block;width:100%;margin:0;padding:8px 10px;border:0;border-bottom:1px solid currentColor;background:none;color:inherit;text-align:left;cursor:pointer"><span class="ss-ts-s" style="display:block;${look}">${r.name}</span><span class="ss-ts-m" style="display:block;margin-top:2px;font:12px/16px 'Helvetica Neue',Helvetica,Arial,sans-serif;opacity:.75"><b class="ss-ts-px" style="font-weight:500">${r.size}px</b> · ${esc(fontName(r.font))} ${r.weight}</span></button>`;
  };
  return `<p class="ss-lead">Every text style of the site at the canvas's width. Press one to change it.</p><div class="ss-ts" style="width:276px;background:${esc(bg)};color:${esc(ink)}">${sheetRows(styles, canvas).map(line).join('')}</div>`;
}
