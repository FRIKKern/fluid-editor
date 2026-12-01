// An Image block's Poster layout (Design > Layout: Inline or Poster). Poster draws the picture over the whole block with
// its Title, Subtitle and Button over it, in the section theme's Image Block: Poster rows (theme-rows-data.js: Title,
// Subtitle, Image Overlay, Title Background, Button Background, Button Text) and Site Styles' Image Blocks > Poster rows
// (image-block-styles.js: Text Alignment, Content Width, Title Separation, Button Separation). What each value draws
// is ours, inferred: Content Width is a share of the block's width, a Separation step is 0.25rem, and the overlay
// lies at half its colour so the picture shows. Empty boxes draw nothing; the button is a real link.
import { ROW_GROUPS } from './theme-rows-data.js';
import { THEME_KEYS, rowValue, rowCss, sections } from './theme-rows.js';
import { IMAGE_BLOCKS } from './image-block-styles.js';

export const POSTER_FIELDS = [['posterTitle', 'Title'], ['posterSubtitle', 'Subtitle'], ['posterButton', 'Button text'], ['posterHref', 'Button link']];
export const isPoster = (b) => b?.type === 'image' && b.layout === 'poster' && !b.empty;

// Over the picture: overlay, then the words. esc escapes text, href gives a safe address or ''.
export function posterHtml(b, esc, href) {
  if (!isPoster(b)) return '';
  const title = b.posterTitle ? `<h2 class="fe-poster-title">${esc(b.posterTitle)}</h2>` : '';
  const sub = b.posterSubtitle ? `<p class="fe-poster-subtitle">${esc(b.posterSubtitle)}</p>` : '';
  const to = href(b.posterHref);
  const button = b.posterButton ? `<a class="fe-poster-button"${to ? ` href="${esc(to)}"` : ''}>${esc(b.posterButton)}</a>` : '';
  return `<div class="fe-poster-overlay"></div>${title || sub || button ? `<div class="fe-poster"><div class="fe-poster-content">${title}${sub}${button ? `<div class="fe-poster-actions">${button}</div>` : ''}</div></div>` : ''}`;
}

// The Poster group's rows by name, as indexes into the theme's table.
const ROWS = (() => {
  let i = 0;
  for (const [g, rows] of ROW_GROUPS) { if (g === 'Image Block: Poster') return Object.fromEntries(rows.map((n, k) => [n, i + k])); i += rows.length; }
  return {};
})();
const VARS = [['Title', '--poster-title'], ['Subtitle', '--poster-subtitle'], ['Image Overlay', '--poster-overlay'], ['Title Background', '--poster-title-bg'], ['Button Background', '--poster-button-bg'], ['Button Text', '--poster-button-ink']];
const ALIGN = { Left: ['left', 'flex-start'], Center: ['center', 'center'], Right: ['right', 'flex-end'] };

export function posterCss(styles, picked = false) {
  const own = styles?.imageBlocks?.poster || {};
  const row = (name) => { const at = IMAGE_BLOCKS.find(([h]) => h === 'Poster')[1].find(([n]) => n === name); const v = own[name.replace(/\s/g, '')] ?? at[1]; return typeof at[1] === 'number' ? Math.min(at[3], Math.max(at[2], Number(v) || 0)) : v; };
  const [text, side] = ALIGN[row('Text Alignment')] || ALIGN.Left;
  let css = Object.entries(THEME_KEYS).map(([theme, key]) => `${sections(key).join(', ')} { ${VARS.map(([n, v]) => `${v}: ${rowCss(rowValue(styles, picked, theme, ROWS[n]))};`).join(' ')} }\n`).join('');
  const P = '.sqs-block-image.image-layout-poster';
  css += `${P} .fe-poster-overlay { position: absolute; inset: 0; background: var(--poster-overlay); opacity: 0.5; pointer-events: none; }\n`
    + `${P} .fe-poster { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: ${side}; padding: 6%; box-sizing: border-box; pointer-events: none; }\n`
    + `${P} .fe-poster-content { width: ${row('Content Width')}%; text-align: ${text}; pointer-events: auto; }\n`
    + `${P} .fe-poster h2.fe-poster-title { margin: 0 0 ${row('Title Separation') * 0.25}rem; color: var(--poster-title); background: var(--poster-title-bg); }\n`
    + `${P} .fe-poster p.fe-poster-subtitle { margin: 0; color: var(--poster-subtitle); }\n`
    + `${P} .fe-poster .fe-poster-actions { margin-top: ${row('Button Separation') * 0.25}rem; }\n`
    + `${P} .fe-poster a.fe-poster-button { display: inline-block; padding: 1em 2em; background: var(--poster-button-bg); color: var(--poster-button-ink); text-decoration: none; }\n`;
  return css;
}
