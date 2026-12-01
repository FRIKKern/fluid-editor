// Site Styles > Custom CSS (ours): the site's own CSS, kept in siteStyles.css and written after the site's styles in
// siteStylesHead, so the canvas, Preview, the published page and the export all take it there and it wins over them.
// Text that would end the style element (a </style in any case) is broken so it cannot. A box over 100 KB is refused.
import { lookBox } from './code-look.js';
import { cssLintHtml } from './css-lint.js';

export const CSS_LIMIT = 100 * 1024;
export const cssTooBig = (text) => new TextEncoder().encode(text || '').length > CSS_LIMIT;

// The site's CSS, safe to write inside a style element: '<\/style' still reads as '</style' in CSS.
export function customCss(styles) {
  const css = styles?.css;
  if (typeof css !== 'string' || !css.trim() || cssTooBig(css)) return '';
  return css.replace(/<\/(style)/gi, '<\\/$1');
}
export const customCssHead = (styles) => { const css = customCss(styles); return css ? `<style data-fe-site-styles data-fe-custom-css>${css}</style>` : ''; };

// The view: a lead, Pick a block (css-pick.js), the code box coloured as a CSS Code block is, the note a refused box shows and its problems (css-lint.js).
export function customCssHtml(styles) {
  return `<p class="ss-lead">CSS written here applies to every page, after the site's styles.</p>
    <button type="button" class="ss-css-pick" data-ss-css-pick aria-pressed="false" style="margin-top:12px;padding:6px 12px;border:1px solid #d4d4d4;border-radius:4px;background:#fff;font:inherit;font-size:13px;cursor:pointer" title="Then press a block on the canvas; Alt+press for its section, Escape to stop">Pick a block</button>
    ${lookBox('data-ss-css', styles?.css || '', 'css', { label: 'Custom CSS', cls: ' ss-css-box' })}<p class="ss-css-note" role="status"></p><div class="ss-css-lint" aria-live="polite">${cssLintHtml(styles?.css)}</div>`;
}
