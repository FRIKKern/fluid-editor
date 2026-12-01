// Site Styles > Links (ours): how a text link looks sitewide. Underline Always, On hover or Never, its thickness and
// offset, and a hover colour from the palette's five roles. Stored as styles.links = { underline, thick, offset, hover };
// only the rows set are written, so a site that never opened the view keeps the theme's look. The link's own colour
// stays the section theme's. Text, Quote, accordion, form message and Markdown text only: buttons, menus and the
// header are left alone.
export const LINK_DEFAULTS = { underline: 'Always', thick: 1, offset: 0, hover: 'None' };
export const LINK_UNDERLINES = ['Always', 'On hover', 'Never'];
export const LINK_HOVERS = { None: null, White: 'white', 'Light Accent': 'lightAccent', Accent: 'accent', 'Dark Accent': 'darkAccent', Black: 'black' };
const PARTS = ['.sqs-html-content', '.sqs-quote-block-contents', '.accordion-item__description', '.form-submission-text', '.sqs-block-markdown'];
const sel = (pseudo = '') => PARTS.map((p) => `${p} a:not(.sqs-block-button-element)${pseudo}`).join(', ');

export function linkStylesCss(styles) {
  const l = styles?.links;
  if (!l) return '';
  const line = { Always: 'underline', 'On hover': 'none', Never: 'none' }[l.underline];
  const rule = [line ? `text-decoration-line: ${line};` : '', l.thick != null ? `text-decoration-thickness: ${l.thick}px;` : '', l.offset != null ? `text-underline-offset: ${l.offset}px;` : ''].join(' ').trim();
  let css = rule ? `${sel()} { ${rule} }\n` : '';
  if (l.underline === 'On hover') css += `${sel(':hover')}, ${sel(':focus-visible')} { text-decoration-line: underline; }\n`;
  const role = LINK_HOVERS[l.hover];
  if (role) css += `${sel(':hover')} { color: hsla(var(--${role}-hsl), 1); }\n`;
  return css;
}

// The view's rows, with the panel's own list and slider rows (site-styles.js).
export function linksHtml(styles, { slide, select }) {
  const v = (n) => styles?.links?.[n] ?? LINK_DEFAULTS[n];
  return `<p class="ss-lead">Set how text links look sitewide. Buttons and menus keep their own styles.</p>
    ${select('links.underline', 'Underline', v('underline'), LINK_UNDERLINES)}${slide('links.thick', 'Thickness', v('thick'), 1, 6, 1, 'px')}${slide('links.offset', 'Offset', v('offset'), 0, 10, 1, 'px')}
    ${select('links.hover', 'Hover Color', v('hover'), Object.keys(LINK_HOVERS))}
    <button type="button" class="ss-reset ss-reset-links" data-ss-links-reset>Reset Links</button>`;
}
