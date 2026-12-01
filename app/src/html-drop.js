// A .html or .htm file dropped from the computer on a section becomes a Text block (text-drop.js does the drop). Its page is
// cut to the part worth keeping: the head and its <title> go, scripts, styles, forms, frames, menus and inline event
// attributes go, and the page's <main>, else its one <article>, else its body is kept. The words left are cleaned as a
// paste from a web page is (paste.js): headings, paragraphs, lists, quotes, bold, italic and safe links. Ours.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

// Elements dropped with all they hold, and tags dropped alone (no closing tag, or left open). A form loses its tag and
// its controls, not its words: some sites wrap the whole page in one.
const GONE = 'script|style|noscript|template|iframe|frameset|frame|object|embed|button|select|textarea|svg|math|canvas|nav|head|title';
const WITH_CONTENT = new RegExp(`<(${GONE})\\b[^>]*>[^]*?<\\/\\1\\s*>`, 'gi');
const LONE = new RegExp(`<\\/?(?:${GONE}|form|fieldset|legend|input|option|link|meta|base)\\b[^>]*>`, 'gi');
const EVENTS = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

// The part of the page kept: its <main>, else its one <article>, else its body.
function part(html) {
  const inside = (tag) => html.match(new RegExp(`<${tag}\\b[^>]*>([^]*)<\\/${tag}\\s*>`, 'i'))?.[1];
  const main = inside('main');
  if (main != null) return main;
  if ((html.match(/<article\b/gi) || []).length === 1) { const a = inside('article'); if (a != null) return a; }
  return html.match(/<body\b[^>]*>([^]*?)(?:<\/body\s*>|$)/i)?.[1] ?? html;
}

// The page's kept html, with no script, style, form, frame, menu, head or event attribute left in it.
export function htmlFilePart(text) {
  let html = String(text || '').replace(/<!--[^]*?-->/g, '');
  html = html.replace(/<!doctype[^>]*>/gi, '').replace(WITH_CONTENT, '');
  html = part(html).replace(WITH_CONTENT, '').replace(LONE, '').replace(/<\/?(?:html|body)\b[^>]*>/gi, '');
  return html.replace(/<[a-z][^>]*>/gi, (tag) => tag.replace(EVENTS, ''));
}

// The Text block's html for a dropped page, '' when it has no words. Without a document (a check run outside a browser)
// the kept part is given as it is, uncleaned.
export function htmlFileBody(doc, text) {
  const html = htmlFilePart(text);
  if (!doc || typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, '').trim() ? html.trim() : '';
  return cleanPaste(doc, html, '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('');
}
