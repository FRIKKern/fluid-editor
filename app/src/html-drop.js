// A .html or .htm file dropped on a section (text-drop.js) becomes a Text block: the page's main element, else its first
// article, else its body, read through the paste cleanup (paste.js) so headings, paragraphs, lists, quotes, bold, italic and
// safe links come through. The head and its title, scripts, styles, forms, frames, embeds and inline event attributes are
// left out before anything is read, so a saved web page brings its article and nothing that runs. Ours, not read on the oracle.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

const DROP = ['head', 'title', 'script', 'style', 'noscript', 'template', 'iframe', 'frameset', 'frame', 'object', 'embed', 'form', 'svg', 'math', 'canvas', 'select', 'textarea', 'button'];
const inner = (html, tag) => html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}\\s*>`, 'i'))?.[1];

// The page's readable part as html, nothing in it that runs: no dropped element, no on* attribute, no comment.
function pageBody(text) {
  let html = String(text || '').replace(/<!--[\s\S]*?-->/g, '');
  for (const tag of DROP) html = html.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?</${tag}\\s*>`, 'gi'), '');
  html = html.replace(/<(?:input|link|meta|base|frame|embed)\b[^>]*>/gi, '');
  const part = inner(html, 'main') ?? inner(html, 'article') ?? inner(html, 'body') ?? html.replace(/<\/?(?:!doctype|html|body)\b[^>]*>/gi, '');
  return part.replace(/<[a-z][^>]*>/gi, (t) => t.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')).trim();
}

// The Text block's html for a dropped page, '' when it has no words. Without a DOM (node checks) it is the page's
// readable part before the paste cleanup.
export function htmlFileBody(doc, text) {
  const body = pageBody(text);
  if (!body || !doc || typeof DOMParser === 'undefined') return body;
  return cleanPaste(doc, body, '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}
