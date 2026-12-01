// A .html or .htm file dropped on a section (text-drop.js) becomes a Text block: its main or article element when it has
// one, else its body, so a saved web page brings its article, not its menus. The head (its <title> too), scripts, styles,
// forms, frames and inline event attributes are cut here; the rest goes through the cleanup a paste from a web page gets
// (paste.js), which keeps headings, paragraphs, lists, quotes, bold, italic and safe links. Ours, not read on the oracle.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

// Elements dropped whole, with what is inside them; a lone opening or closing tag of one is dropped too.
const GONE = 'script|style|noscript|template|title|head|form|iframe|frameset|frame|object|embed|svg|math|textarea|select|button';
const WHOLE = new RegExp(`<(${GONE})\\b[^>]*>[^]*?<\\/\\1\\s*>`, 'gi');
const LONE = new RegExp(`<\\/?(?:${GONE}|input|link|meta|base)\\b[^>]*>`, 'gi');
const EVENTS = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const inner = (html, tag) => html.match(new RegExp(`<${tag}\\b[^>]*>([^]*)<\\/${tag}\\s*>`, 'i'))?.[1] ?? null;

// The file's words as html: the main, article or body part with nothing that runs; with doc, cleaned as a paste is
// into the Text block's html ('' when it has no words).
export function htmlFileBody(doc, text) {
  let html = String(text || '').replace(/<!--[^]*?-->/g, '').replace(WHOLE, '').replace(LONE, '');
  html = inner(html, 'main') ?? inner(html, 'article') ?? inner(html, 'body') ?? html;
  html = html.replace(/<\/?(?:html|body)\b[^>]*>/gi, '').replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(EVENTS, '')).trim();
  if (!doc) return html;
  return cleanPaste(doc, html, '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}
