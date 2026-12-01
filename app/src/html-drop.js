// A .html or .htm file dropped on a section (text-drop.js) becomes a Text block: the page's main element, else its first
// article, else its body, read through the cleanup a paste from a web page gets (paste.js): headings, paragraphs, lists,
// quotes, bold, italic and safe links stay. The head (so the <title>) is not read; scripts, styles, forms, frames and
// inline event attributes are cut before the cleanup, so none of their words or code come through. Ours.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

// Elements whose words never belong in a Text: cut whole, with what they hold. Then the tags that have no end tag.
const CUT = ['script', 'style', 'noscript', 'template', 'title', 'head', 'form', 'select', 'textarea', 'button', 'iframe',
  'frameset', 'noframes', 'object', 'svg', 'canvas', 'video', 'audio', 'math'];
const CUT_RE = new RegExp(`<(${CUT.join('|')})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`, 'gi');
const VOID_RE = /<\/?(?:input|frame|embed|link|meta|base|source|track|param)\b[^>]*>/gi;
const EVENT_RE = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const inner = (html, tag) => new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*)<\\/${tag}\\s*>`, 'i').exec(html)?.[1];

// The Text block's html for a page file's words, '' when it has none. Without a doc (the Node checks) the cut part is
// returned before the paste cleanup.
export function htmlFileBody(doc, text) {
  let html = String(text || '').replace(/<!--[\s\S]*?-->|<!doctype[^>]*>/gi, '');
  for (let n = 0; n < 3; n++) { const cut = html.replace(CUT_RE, ''); if (cut === html) break; html = cut; } // one inside another
  html = inner(html, 'main') ?? inner(html, 'article') ?? inner(html, 'body') ?? html;
  html = html.replace(/<\/?(?:html|body)\b[^>]*>/gi, '').replace(VOID_RE, '').replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(EVENT_RE, ''));
  if (!doc) return html.trim();
  return cleanPaste(doc, html, '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}
