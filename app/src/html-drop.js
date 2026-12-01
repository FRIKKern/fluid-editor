// A .html or .htm file dropped from the computer on a section (text-drop.js) becomes a Text block. Its <title> and head are
// left out; its main element is taken when it has one, else its articles, else its body, so a saved web page brings its
// article, not its menus. Scripts, styles, forms, frames and inline event attributes are cut out as text first, then the rest
// goes through the cleanup a paste from a web page gets (paste.js): headings, paragraphs, lists, quotes, bold, italic, safe
// links. Ours, not read on the oracle.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

const DROP = 'script|style|noscript|template|title|head|iframe|frame|frameset|object|embed|form|select|textarea|button|svg|math|canvas|audio|video';
const span = (s, tag) => {
  const open = s.search(new RegExp(`<${tag}\\b[^>]*>`, 'i'));
  const close = s.toLowerCase().lastIndexOf(`</${tag}`);
  if (open < 0) return null;
  const start = s.indexOf('>', open) + 1;
  return s.slice(start, close > start ? close : s.length);
};

// The file's article as html with the unsafe parts cut out; with a document, the Text block's html (cleaned as a paste).
export function htmlFileBody(doc, text) {
  let s = String(text || '').replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  for (let k = 0; k < 3; k++) s = s.replace(new RegExp(`<(${DROP})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`, 'gi'), ''); // nested ones peel in turns
  s = s.replace(new RegExp(`<\\/?(?:${DROP}|input|link|meta|base)\\b[^>]*>`, 'gi'), ''); // unclosed ones and strays
  s = span(s, 'main') ?? span(s, 'article') ?? span(s, 'body') ?? s;
  s = s.replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')).trim();
  if (!doc) return s;
  return s ? cleanPaste(doc, s, '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('') : '';
}
