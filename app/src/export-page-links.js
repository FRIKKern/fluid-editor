// Name HTML files from page titles and use the same names for links between standalone downloads.
import { keyFor } from './model-key.js';
import { fileName } from './page-file.js';
import { madePages, sitePages } from './page-list.js';
import { postHtmlTemplate } from './form-post-html.js';

// Number colliding titles in page order.
// A model's own file (Page Not Found is 404.html) is reserved before any title is named, so a page titled 404 gets
// 404-2.html, never the real 404.html.
export function pageNames(models) {
  const seen = new Set(), own = models.map((m) => (m.file && !seen.has(m.file) ? (seen.add(m.file), m.file) : null));
  return models.map((m, i) => {
    if (own[i]) return own[i];
    const base = (m.file || fileName(m.title, 'html')).replace(/\.html$/, '');
    let name = `${base}.html`;
    for (let n = 2; seen.has(name); n++) name = `${base}-${n}.html`;
    seen.add(name);
    return name;
  });
}

function savedTitle(name, store) {
  try { return JSON.parse(store?.getItem(keyFor(name)) ?? 'null')?.title; } catch { return undefined; }
}

export function exportPageFiles(model, current) {
  let store = null;
  try { store = globalThis.localStorage ?? null; } catch { /* storage off */ }
  const pages = new Map([...sitePages(), ...madePages(store)].map(({ name, title }) => [
    name ?? '', { title: savedTitle(name, store) ?? title },
  ]));
  // Use the open page's title, including any unsaved rename. The demo (null) and /home have separate files.
  if (current !== '') pages.set(current ?? '', { title: model.title });
  const names = pageNames([...pages.values()]);
  return new Map([...pages.keys()].map((slug, i) => [slug, names[i]]));
}

// Match whole tags so quoted attributes are read as a unit and markup inside raw text or comments is left alone.
const TAG = /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea|title|iframe|xmp)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>([\s\S]*?(?:<\/\1\s*>|$))|<template data-fe-post-source><textarea>\n([\s\S]*?)<\/textarea><\/template>|<([a-z][\w:.-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTR = /(\s+[^\s=/"'<>]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'<>]+))?/g;

// Rewrite link attributes in the page and in the separately encoded post-submit source.
export function rewriteExportLinkAttributes(html, linkTo) {
  const rewrite = (tag, raw, rawAttrs, body, _postSource, name, attrs) => {
    const element = raw ?? name;
    if (!element) return tag;
    const mapped = (rawAttrs ?? attrs).replace(ATTR, (attr, key, equals, value) => {
      const attribute = key.trim().toLowerCase();
      if (!equals || (attribute !== 'href' && attribute !== 'src')) return attr;
      const quote = /^["']/.test(value) ? value[0] : '';
      const href = (quote ? value.slice(1, -1) : value).trim();
      const next = linkTo(href, attribute, element.toLowerCase());
      return next == null ? attr : `${key}${equals}${quote}${next}${quote}`;
    });
    return `<${element}${mapped}>${body ?? ''}`;
  };
  return html.replace(TAG, (tag, raw, rawAttrs, body, postSource, name, attrs) => {
    if (postSource === undefined) return rewrite(tag, raw, rawAttrs, body, postSource, name, attrs);
    const source = postSource.replace(/&lt;|&amp;/g, (entity) => entity === '&lt;' ? '<' : '&');
    return postHtmlTemplate(source.replace(TAG, rewrite));
  });
}

export function rewriteExportPageLinks(html, files) {
  return rewriteExportLinkAttributes(html, (href, attribute, element) => {
    if (element !== 'a' || attribute !== 'href') return null;
    const [path] = href.split(/[?#]/, 1);
    const slug = path === '/' ? '' : /^(?:\.?\/)?([a-z0-9-]+)\/?$/i.exec(path)?.[1].toLowerCase();
    const file = files.get(slug);
    return file ? `${file}${href.slice(path.length)}` : null;
  });
}
