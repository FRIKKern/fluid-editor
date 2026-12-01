// A .html or .htm file dropped on a section becomes a Text block (text-drop.js): its main or article element when it has one,
// else its body, read through the cleanup a paste from a web page gets (paste.js): headings, paragraphs, lists, quotes, bold,
// italic, safe links. The head (so the <title>), scripts, styles, forms, frames, embeds and every on* attribute are taken out
// first, as text, so the words of none of them reach the block. Ours, not read on the oracle.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

const GONE = 'head|script|style|noscript|template|form|iframe|frameset|frame|object|embed|svg|math|canvas|select|textarea|button|dialog';
const PAIRED = new RegExp(`<(${GONE})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`, 'gi');
const LONE = new RegExp(`<\\/?(?:${GONE}|input|title|meta|link|base)\\b[^>]*>`, 'gi');
const EVENTS = /(<[a-z][^>]*?)\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

// The part of the page a reader came for: its main, else its articles, else its body, else the whole text.
const part = (html) => {
  for (const tag of ['main', 'article', 'body']) {
    const m = html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*)<\\/${tag}\\s*>`, 'i'))
      || html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*)$`, 'i'));
    if (m) return m[1];
  }
  return html;
};

// The page's kept html. With doc (a document), the Text block's html, its empty blocks dropped, '' when it has no words;
// without one, the kept markup before the paste cleanup.
export function htmlFileBody(doc, text) {
  let html = String(text || '').replace(/<!--[\s\S]*?-->/g, '');
  let prev;
  do { prev = html; html = html.replace(PAIRED, ''); } while (html !== prev);
  html = part(html.replace(LONE, ''));
  do { prev = html; html = html.replace(EVENTS, '$1'); } while (html !== prev);
  html = html.trim();
  if (!doc) return html;
  return cleanPaste(doc, html, '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}
