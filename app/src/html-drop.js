// A .html or .htm file dropped on a section (text-drop.js) becomes a Text block: its main element, else its first to last
// article, else its body, read through the web-page paste cleanup (paste.js), so headings, paragraphs, lists, quotes, bold,
// italic and safe links come through. The head and its <title> stay out, and so do scripts, styles, forms, frames, embeds
// and inline event attributes: they are cut from the source first, so a saved web page brings its article, not its menus.
// Ours, not read on the oracle.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

const CUT = 'head|title|script|style|template|noscript|iframe|frameset|object|svg|canvas|math|form|button|select|textarea';
const LONE = /<\/?(?:frame|embed|input|link|meta|base)\b[^>]*>/gi;
const EVENT = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const inner = (src, tag) => src.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*)</${tag}\\s*>`, 'i'))?.[1];

// The file's article as html with the cut parts gone; Node has no DOM, so with no doc this is what a check reads.
function articleHtml(text) {
  let src = String(text || '').replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  const cut = new RegExp(`<(${CUT})\\b[^>]*>[\\s\\S]*?</\\1\\s*>`, 'gi');
  for (let before = ''; before !== src;) { before = src; src = src.replace(cut, ''); }
  src = src.replace(new RegExp(`</?(?:${CUT})\\b[^>]*>`, 'gi'), '').replace(LONE, '').replace(EVENT, '');
  return (inner(src, 'main') ?? inner(src, 'article') ?? inner(src, 'body') ?? src).trim();
}

// The Text block's html for a dropped page, '' when it has no words.
export function htmlFileBody(doc, text) {
  const html = articleHtml(text);
  if (!doc) return html;
  return cleanPaste(doc, html, '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}
