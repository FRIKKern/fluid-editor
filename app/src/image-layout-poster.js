// An image block's Layout (ours): Inline is the picture alone, as before; Poster draws the picture over the whole block with a
// Title, Subtitle and Button over it. Its places are Site Styles > Image Blocks > Poster (image-block-styles.js), its colours
// Edit Color Theme's Image Block: Poster rows for the section's theme (theme-rows-data.js), each theme from the table, a changed
// row winning. Empty boxes draw nothing; the button is a real link. How a row's value draws was not read, so the sizes are inferred.
import { ROW_GROUPS } from './theme-rows-data.js';
import { THEME_KEYS, rowValue, rowCss, sections } from './theme-rows.js';
import { IMAGE_BLOCKS } from './image-block-styles.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const isPoster = (b) => b?.imageLayout === 'poster';

// The words over the picture; `link` is the page's safe link (render.js safeHref), so a refused address gives no href.
export function posterHtml(b, link) {
  const href = b.posterButton ? link(b.posterHref) : '';
  const parts = (b.posterTitle ? `<h2 class="fe-poster-title">${esc(b.posterTitle)}</h2>` : '')
    + (b.posterSubtitle ? `<p class="fe-poster-subtitle">${esc(b.posterSubtitle)}</p>` : '')
    + (b.posterButton ? `<a class="fe-poster-button sqs-block-button-element sqs-block-button-element--medium sqs-button-element--primary"${href ? ` href="${esc(href)}"` : ''}>${esc(b.posterButton)}</a>` : '');
  return parts ? `<div class="fe-poster-content"><div class="fe-poster-inner">${parts}</div></div>` : '';
}

// The Poster colour rows, by their place in the Image Block: Poster group.
const rowAt = (name) => { let i = 0; for (const [g, rows] of ROW_GROUPS) { if (g === 'Image Block: Poster') return i + rows.indexOf(name); i += rows.length; } return -1; };
const COLORS = [['Title', '--poster-title'], ['Subtitle', '--poster-subtitle'], ['Title Background', '--poster-title-bg'], ['Button Background', '--poster-button-bg'], ['Button Text', '--poster-button-ink']].map(([n, v]) => [rowAt(n), v]);
const OVERLAY = rowAt('Image Overlay');
const DEFAULTS = Object.fromEntries(IMAGE_BLOCKS.find(([h]) => h === 'Poster')[1].map(([n, v]) => [n.replace(/\s/g, ''), v]));
const SIDE = { left: 'flex-start', center: 'center', right: 'flex-end' };
const P = '.page-section .image-layout-poster';

// The rules for every Poster block: the stored Site Styles rows, then each theme's colours. The block's own Overlay, when on,
// takes the Image Overlay row at half its opacity (inferred: the row is solid, and the Image Block row's own default is half).
export function posterCss(styles, picked = false) {
  const row = (k) => styles?.imageBlocks?.poster?.[k] ?? DEFAULTS[k], num = (k) => (Number.isFinite(Number(row(k))) ? Number(row(k)) : DEFAULTS[k]);
  const align = String(row('TextAlignment')).toLowerCase(), side = SIDE[align] || 'flex-start';
  let css = `${P} .fluid-image-component-root { position: relative; }\n`
    + `${P} .fe-poster-content { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: ${side}; padding: 6%; box-sizing: border-box; pointer-events: none; }\n`
    + `${P} .fe-poster-inner { display: flex; flex-direction: column; align-items: ${side}; width: ${num('ContentWidth')}%; }\n`
    + `${P} .fe-poster-inner > * { text-align: ${SIDE[align] ? align : 'left'}; }\n`
    + `${P} .fe-poster-title { margin: 0; color: var(--poster-title); background: var(--poster-title-bg); }\n`
    + `${P} .fe-poster-subtitle { margin: 0; color: var(--poster-subtitle); }\n`
    + `${P} .fe-poster-title + * { margin-top: ${num('TitleSeparation') / 4}rem; }\n`
    + `${P} .fe-poster-button { --tier-bg: var(--poster-button-bg); --tier-ink: var(--poster-button-ink); width: auto; height: auto; padding: 1.2em 2.6em; pointer-events: auto; }\n`
    + `${P} .fe-poster-inner > .fe-poster-button:not(:first-child) { margin-top: ${num('ButtonSeparation') / 4}rem; }\n`;
  for (const [theme, key] of Object.entries(THEME_KEYS)) {
    const v = (i) => rowValue(styles, picked, theme, i), shade = v(OVERLAY);
    css += `${sections(key).map((s) => `${s} .image-layout-poster`).join(', ')} {${COLORS.map(([i, name]) => ` ${name}: ${rowCss(v(i))};`).join('')} --image-overlay: ${rowCss({ ...shade, a: (shade.a ?? 1) / 2 })}; }\n`;
  }
  return css;
}

// The Design tab's Layout row, under the oracle's rows, drawn as Fit, Fill and Shape but not one of them (.bp-modes is theirs);
// the Content tab's boxes, only in Poster.
export const layoutRowHtml = (layout) => `<div class="bp-thead"><span>Layout</span></div><div class="bp-image-layout bp-modes-2" role="radiogroup" aria-label="Layout">${[['inline', 'Inline'], ['poster', 'Poster']].map(([k, l]) => `<button type="button" role="radio" class="bp-mode${layout === k ? ' is-on' : ''}" aria-checked="${layout === k}" aria-label="${l}" data-image-layout="${k}">${l}</button>`).join('')}</div>`;
const BOXES = [['posterTitle', 'Title', ''], ['posterSubtitle', 'Subtitle', ''], ['posterButton', 'Button Text', 'Learn More'], ['posterHref', 'Button Link', '/page or https://…']];
export const posterBoxesHtml = (p) => (!p ? '' : BOXES.map(([k, l, ph]) => `<div class="bp-field"><span class="bp-flabel">${l}</span><input class="bp-text" type="text" aria-label="${l}"${ph ? ` placeholder="${esc(ph)}"` : ''} data-content="${k}" value="${esc(p[k] || '')}"></div>`).join(''));

// set(change, label) changes the selected block as one undo step and redraws it (editor.js setShape).
export function bindPoster(panel, set) {
  panel.addEventListener('click', (e) => {
    const a = e.target.closest('[data-image-layout]');
    if (!a || a.classList.contains('is-on')) return;
    const k = a.dataset.imageLayout;
    set((b) => { if (k === 'poster') b.imageLayout = 'poster'; else delete b.imageLayout; }, `Layout ${k}`);
  });
  panel.addEventListener('change', (e) => {
    const f = e.target.closest(BOXES.map(([k]) => `input[data-content="${k}"]`).join(', '));
    if (!f) return;
    const k = f.dataset.content, v = f.value.trim();
    f.blur();
    set((b) => { if (v) b[k] = v; else delete b[k]; }, `${BOXES.find((x) => x[0] === k)[1]} changed`);
  });
}
