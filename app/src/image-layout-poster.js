// Poster layout on an Image block (ours; the oracle's look is inferred, its rows are read). With b.layout 'poster' the
// picture fills the block and a Title, Subtitle and Button sit over it, on the canvas, in Preview, on the published page
// and in the export. Their colours are the section theme's Image Block: Poster rows (overlay-colors.js, --poster-*), their
// place Site Styles' Image Blocks > Poster rows (image-block-styles.js): Text Alignment, Content Width, Title and Button
// Separation. An empty box draws nothing; the button is a real link.
//
//   .fluid-image-container > div.fe-poster  style --poster-align, --poster-width, --poster-title-sep, --poster-button-sep
//     div.fe-poster-overlay
//     div.fe-poster-content > h2.fe-poster-title, p.fe-poster-subtitle, a.fe-poster-button
import { IMAGE_BLOCKS } from './image-block-styles.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ROWS = Object.fromEntries(IMAGE_BLOCKS.find(([h]) => h === 'Poster')[1].map(([name, value]) => [name.replace(/\s/g, ''), value]));

export const posterOn = (b) => b.layout === 'poster';

// The stored Poster rows, else the values read, as the layer's variables. A Separation step is a fifth of an em.
export function posterVars(styles) {
  const v = { ...ROWS, ...(styles?.imageBlocks?.poster || {}) }, n = (x, d) => (Number.isFinite(Number(x)) ? Number(x) : d);
  const align = ['Left', 'Center', 'Right'].includes(v.TextAlignment) ? v.TextAlignment.toLowerCase() : 'left';
  return `--poster-align:${align};--poster-width:${n(v.ContentWidth, ROWS.ContentWidth)}%;--poster-title-sep:${n(v.TitleSeparation, ROWS.TitleSeparation) / 5}em;--poster-button-sep:${n(v.ButtonSeparation, ROWS.ButtonSeparation) / 5}em`;
}

// The layer over the picture (render.js); safe is render's safeHref.
export function posterHtml(b, styles, safe) {
  if (!posterOn(b)) return '';
  const href = safe(b.posterHref || ''), title = b.posterTitle || '', sub = b.posterSubtitle || '', label = b.posterButton || '';
  const button = label ? `<a class="fe-poster-button"${href ? ` href="${esc(href)}"` : ''}>${esc(label)}</a>` : '';
  return `<div class="fe-poster" style="${posterVars(styles)}"><div class="fe-poster-overlay"></div><div class="fe-poster-content">`
    + (title ? `<h2 class="fe-poster-title">${esc(title)}</h2>` : '') + (sub ? `<p class="fe-poster-subtitle">${esc(sub)}</p>` : '') + button + '</div></div>';
}

// The Content tab's Poster boxes, under the alt text (block-panel.js); each change is one undo step (editor.js).
export function posterRowsHtml(c) {
  if (c.layout !== 'poster') return '';
  const field = (key, label, ph = '') => `<div class="bp-field"><span class="bp-flabel">${label}</span><input class="bp-text" type="text" aria-label="${label}"${ph ? ` placeholder="${ph}"` : ''} data-poster="${key}" value="${esc(c[key])}"></div>`;
  return `<div class="bp-thead"><span>Poster</span></div>${field('posterTitle', 'Title')}${field('posterSubtitle', 'Subtitle')}${field('posterButton', 'Button text')}${field('posterHref', 'Button link', '/page or https://…')}`;
}

// The Design tab's Layout row, under the oracle's rows (block-panel.js).
export function posterLayoutRowHtml(layout) {
  const seg = (v, l) => `<button type="button" role="radio" class="bp-mode${(layout || 'inline') === v ? ' is-on' : ''}" aria-checked="${(layout || 'inline') === v}" data-image-layout="${v}">${l}</button>`;
  return `<div class="sp-row"><span class="sp-label">Layout</span><span class="sp-ctl"><span class="bp-modes" role="radiogroup" aria-label="Layout" style="margin:0;width:150px">${seg('inline', 'Inline')}${seg('poster', 'Poster')}</span></span></div>`;
}
