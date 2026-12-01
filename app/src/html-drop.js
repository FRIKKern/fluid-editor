// A .html or .htm file dropped on a section becomes a Text block (text-drop.js). The page's main element is taken when it has
// one, else its article, else its body, so a saved web page brings its article, not its menus; the <title> and the head stay
// out, as do scripts, styles, forms, frames and inline event attributes. What is left goes through a paste's cleanup
// (paste.js): headings, paragraphs, lists, quotes, bold, italic and safe links come through. Ours, not read on the oracle.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

// Elements whose content never reaches the page, closed and void ones.
const GONE = ['head', 'title', 'script', 'style', 'noscript', 'template', 'form', 'iframe', 'frameset', 'frame', 'object', 'svg', 'math', 'select', 'textarea', 'button', 'canvas', 'video', 'audio'];
const GONE_CLOSED = new RegExp(`<(${GONE.join('|')})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`, 'gi');
const GONE_VOID = /<\/?(?:script|style|link|meta|base|input|embed|frame|iframe|source|track|param)\b[^>]*>/gi;
const ON_ATTR = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

const inner = (text, tag) => {
  const open = new RegExp(`<${tag}\\b[^>]*>`, 'i').exec(text);
  if (!open) return null;
  const from = open.index + open[0].length, to = text.toLowerCase().lastIndexOf(`</${tag}`);
  return to > from ? text.slice(from, to) : text.slice(from);
};

// The file's markup with its main part picked and what never shows taken out; no DOM needed.
export function htmlFileSource(text) {
  let s = String(text || '').replace(/<!--[\s\S]*?-->/g, '');
  for (let k = 0, was = ''; k < 4 && was !== s; k++) { was = s; s = s.replace(GONE_CLOSED, ''); } // nested ones peel a layer a pass
  s = s.replace(GONE_VOID, '');
  s = inner(s, 'main') ?? inner(s, 'article') ?? inner(s, 'body') ?? s;
  return s.replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(ON_ATTR, ''));
}

// The Text block's html for a dropped page's words, '' when it has none. Without a DOM (node checks) the picked markup.
export function htmlFileBody(doc, text) {
  const src = htmlFileSource(text);
  if (!doc || typeof DOMParser === 'undefined') return src.replace(/<[^>]*>/g, '').trim() ? src.trim() : '';
  return cleanPaste(doc, src, '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}
