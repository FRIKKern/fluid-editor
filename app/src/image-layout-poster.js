// An Image block's Poster layout: the picture fills the block and its Title, Subtitle and Button lie over it.
// The look comes from the rows already stored: Site Styles > Image Blocks > Poster (image-block-styles.js) and the
// theme's Image Block: Poster colours (overlay-colors.js gives them as --poster-* on the theme's sections).
// Empty boxes draw nothing; the button is a real link when it has one.
import { IMAGE_BLOCKS } from './image-block-styles.js';

const ROWS = IMAGE_BLOCKS.find(([head]) => head === 'Poster')[1];
// A stored row of Site Styles' Poster view, or its default as read.
const row = (styles, name) => styles?.imageBlocks?.poster?.[name.replace(/\s/g, '')] ?? ROWS.find(([n]) => n === name)[1];
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);

// The content box's style: Text Alignment places it and its lines, Content Width is its share of the block.
export function posterCss(styles) {
  const align = String(row(styles, 'Text Alignment')).toLowerCase(), at = { left: 'flex-start', center: 'center', right: 'flex-end' }[align] || 'flex-start';
  return `position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:center;align-items:${at};padding:6%;box-sizing:border-box;pointer-events:none;text-align:${at === 'flex-start' ? 'left' : at === 'flex-end' ? 'right' : 'center'}`;
}

// What lies over the picture; '' for an Inline block. esc and safeHref are render.js's own.
export function posterHtml(b, styles, esc, safeHref) {
  if (b.imageLayout !== 'poster') return ''; // b.layout is the block's place on the grid
  const width = num(row(styles, 'Content Width'), 70), titleGap = num(row(styles, 'Title Separation'), 5), buttonGap = num(row(styles, 'Button Separation'), 6);
  const title = b.posterTitle ? `<h2 class="image-title" style="margin:0 0 ${titleGap * 0.2}em;color:var(--poster-title, #fff)">${esc(b.posterTitle)}</h2>` : '';
  const sub = b.posterSubtitle ? `<p class="image-subtitle" style="margin:0;color:var(--poster-subtitle, #fff)">${esc(b.posterSubtitle)}</p>` : '';
  const href = safeHref(b.posterHref);
  const button = b.posterButton ? `<div class="image-button-wrapper" style="margin-top:${buttonGap * 0.2}em"><a class="image-button sqs-block-button-element--small sqs-button-element--primary sqs-block-button-element"${href ? ` href="${esc(href)}"` : ''} style="pointer-events:auto;display:inline-block;background:var(--poster-button-bg, #fff);color:var(--poster-button-text, #000)">${esc(b.posterButton)}</a></div>` : '';
  const overlay = '<div class="image-poster-overlay" style="position:absolute;inset:0;z-index:1;pointer-events:none;background:var(--poster-overlay, rgba(0, 0, 0, 0.25))"></div>';
  return `${overlay}<div class="image-card-wrapper image-poster" style="${posterCss(styles)}"><div class="image-card" style="width:${width}%">${title}${sub}${button}</div></div>`;
}

// The Content tab's Poster boxes: Title, Subtitle, Button text and its link. text(key, label, value) is the tab's own field.
export function posterFieldsHtml(c, text) {
  if (c.layout !== 'poster') return '';
  return text('posterTitle', 'Title', c.posterTitle) + text('posterSubtitle', 'Subtitle', c.posterSubtitle) + text('posterButton', 'Button', c.posterButton) + text('posterHref', 'Button link', c.posterHref);
}
