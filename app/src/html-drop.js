// A .html or .htm file dropped on a section (text-drop.js) becomes a Text block: its scripts, styles, forms, frames, head and
// title are cut out here, the page's main element taken when it has one, else its article, else its body, so a saved web page
// brings its article and not its menus; then it goes through the cleanup a paste from a web page gets (paste.js): headings,
// paragraphs, lists, quotes, bold, italic, safe links, and no event attributes. Ours, not read on the oracle.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

const GONE = ['script', 'style', 'noscript', 'template', 'head', 'title', 'form', 'iframe', 'frameset', 'frame', 'object', 'svg', 'math', 'select', 'textarea', 'button'];
const RAW = ['script', 'style', 'title', 'textarea'];
const VOID = /<(?:input|embed|link|meta|base|frame)\b[^>]*>/gi;
const inner = (html, tag) => {
  const open = html.match(new RegExp(`<${tag}\\b[^>]*>`, 'i'));
  if (!open) return null;
  const from = open.index + open[0].length, end = html.toLowerCase().lastIndexOf(`</${tag}`);
  return html.slice(from, end > from ? end : html.length);
};

// The page's words as html with nothing a Text block may not hold; with doc, the cleaned blocks' html as a Text block keeps it.
export function htmlFileBody(doc, text) {
  let html = String(text || '').replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  // A script, style, title or textarea left open runs to the end, as a browser reads it; any other left open loses its tag only.
  for (const tag of GONE) {
    const end = RAW.includes(tag) ? `(?:</${tag}\\s*>|$)` : `</${tag}\\s*>`;
    html = html.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?${end}`, 'gi'), '').replace(new RegExp(`</?${tag}\\b[^>]*>`, 'gi'), '');
  }
  html = html.replace(VOID, '');
  html = inner(html, 'main') ?? inner(html, 'article') ?? inner(html, 'body') ?? html;
  html = html.replace(/<\/?(?:html|body)\b[^>]*>/gi, '')
    .replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, ''));
  if (!doc) return html.trim();
  return cleanPaste(doc, html.trim() || ' ', '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}
