// An Image block's Poster layout (ours, inferred from the rows the oracle stores): the picture fills the block and the
// Title, Subtitle and Button sit over it. Its colours are the section theme's Image Block: Poster rows (theme-rows-data.js),
// its place the Poster rows of Site Styles' Image Blocks view (image-block-styles.js). Empty boxes draw nothing.
// What a separation's step is, and the overlay's opacity, are not read: a step is 0.2em, the overlay 0.4.
import { ROW_GROUPS } from './theme-rows-data.js';
import { THEME_KEYS, rowValue, rowCss, sections } from './theme-rows.js';
import { IMAGE_BLOCKS } from './image-block-styles.js';

let start = 0;
for (const [g, rows] of ROW_GROUPS) { if (g === 'Image Block: Poster') break; start += rows.length; }
const ROW = (name) => start + ROW_GROUPS.find(([g]) => g === 'Image Block: Poster')[1].indexOf(name);
const VARS = [['Title', '--poster-title'], ['Subtitle', '--poster-subtitle'], ['Image Overlay', '--poster-overlay'], ['Button Background', '--poster-btn-bg'], ['Button Text', '--poster-btn-text']];
const ROWS = Object.fromEntries(IMAGE_BLOCKS.find(([h]) => h === 'Poster')[1].map(([name, value]) => [name.replace(/\s/g, ''), value]));
const FLEX = { Left: 'flex-start', Center: 'center', Right: 'flex-end' };

// The words over the picture. esc and href are render.js's escapeHtml and safeHref.
export function posterHtml(b, { esc, href }) {
  const to = href(b.posterHref);
  const title = b.posterTitle ? `<h2 class="image-poster-title">${esc(b.posterTitle)}</h2>` : '';
  const sub = b.posterSubtitle ? `<p class="image-poster-subtitle">${esc(b.posterSubtitle)}</p>` : '';
  const btn = b.posterButton ? `<div class="image-poster-button-wrap"><a class="sqs-block-button-element image-poster-button"${to ? ` href="${esc(to)}"` : ''}>${esc(b.posterButton)}</a></div>` : '';
  return `<div class="image-poster-overlay" aria-hidden="true"></div><div class="image-poster-content"><div class="image-poster-inner">${title}${sub}${btn}</div></div>`;
}

// The Content tab's boxes, under the picture's, in Poster only. text(key, label, value) is the tab's own text box.
export const posterContentHtml = (c, text) => text('posterTitle', 'Title', c.posterTitle) + text('posterSubtitle', 'Subtitle', c.posterSubtitle)
  + text('posterButton', 'Button Text', c.posterButton) + text('posterHref', 'Button Link', c.posterHref);

export function posterCss(styles, picked = false) {
  const own = { ...ROWS, ...(styles?.imageBlocks?.poster || {}) }, num = (k) => Number(own[k]) || 0;
  const align = FLEX[own.TextAlignment] ? own.TextAlignment : 'Left';
  const P = '.sqs-block-image.image-layout-poster';
  let css = `${P} .fluid-image-component-root, ${P} .sqs-image.sqs-block-alignment-wrapper { position: relative; width: 100%; height: 100%; }\n`
    + `${P} .fluid-image-container { width: 100%; height: 100%; aspect-ratio: auto; clip-path: none; }\n`
    + `${P} .image-poster-overlay { position: absolute; inset: 0; background: var(--poster-overlay); opacity: 0.4; pointer-events: none; }\n`
    + `${P} .image-poster-content { position: absolute; inset: 0; box-sizing: border-box; padding: 6%; display: flex; flex-direction: column; justify-content: center; align-items: ${FLEX[align]}; pointer-events: none; }\n`
    + `${P} .image-poster-inner { width: ${num('ContentWidth')}%; text-align: ${align.toLowerCase()}; pointer-events: auto; }\n`
    + `${P} .image-poster-title { color: var(--poster-title); margin: 0 0 ${+(num('TitleSeparation') * 0.2).toFixed(2)}em; }\n`
    + `${P} .image-poster-subtitle { color: var(--poster-subtitle); margin: 0; }\n`
    + `${P} .image-poster-button-wrap { margin-top: ${+(num('ButtonSeparation') * 0.2).toFixed(2)}em; }\n`
    + `${P} .image-poster-button { display: inline-block; width: auto; height: auto; min-width: 0; padding: 1em 2em; background: var(--poster-btn-bg); color: var(--poster-btn-text); }\n`;
  for (const [theme, key] of Object.entries(THEME_KEYS)) {
    css += `${sections(key).map((s) => `${s} ${P}`).join(', ')} { ${VARS.map(([row, v]) => `${v}: ${rowCss(rowValue(styles, picked, theme, ROW(row)))};`).join(' ')} }\n`;
  }
  return css;
}
