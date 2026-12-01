// With Text blocks selected and none written in, Cmd+Alt with a digit (Ctrl+Alt off a Mac), or Cmd+Alt+M, sets every
// paragraph of each picked Text to that style, as the same keys do inside one Text (text-format.js setStyle). A list keeps
// its list and takes the style inside. Ours, not read on the oracle.
import { STYLES, retag } from './text-format.js';

// The oracle's text shortcuts, by e.code (Option changes e.key on macOS): 6..3 Heading 1..4, 2..0 Paragraph 1..3, M Monospace.
export const STYLE_KEYS = { Digit6: 'h1', Digit5: 'h2', Digit4: 'h3', Digit3: 'h4', Digit2: 'p.sqsrte-large', Digit1: 'p', Digit0: 'p.sqsrte-small', KeyM: 'pre' };

// The style a key press picks, or null when it is not one of these keys.
export const styleKey = (e) => ((e.metaKey || e.ctrlKey) && e.altKey && !e.shiftKey && STYLE_KEYS[e.code]) || null;

export const styleName = (style) => STYLES.find(([, v]) => v === style)?.[0] || style;

// A Text's stored html with every paragraph, heading and monospace block in it set to `style`.
export function styleHtml(html, style) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const blocks = [...doc.body.querySelectorAll('h1, h2, h3, h4, p, pre')].filter((e) => !e.parentElement.closest('pre') && !e.querySelector('h1, h2, h3, h4, p, pre'));
  const [tag, cls] = style.split('.');
  const has = (el) => el.tagName.toLowerCase() === tag && (tag !== 'p' || (cls ? el.classList.contains(cls) : !el.classList.contains('sqsrte-large') && !el.classList.contains('sqsrte-small')));
  for (const el of blocks) if (!has(el)) retag(doc, el, style);
  return doc.body.innerHTML;
}
