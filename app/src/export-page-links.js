// Name HTML files from page titles and use the same names for links between standalone downloads.
import { keyFor } from './model-key.js';
import { fileName } from './page-file.js';
import { madePages, sitePages } from './page-list.js';
import { exportPathKey, isExportPath, isSiteAssetPath } from './export-folders.js';

function preferredPath(file) {
  if (!isExportPath(file)) return null;
  const stem = file.replace(/\.html$/i, '');
  // A page needs a safe path in either layout. Markdown sidecars and site assets have their own names.
  if (/\.md$/i.test(file) || !isExportPath(stem) || isSiteAssetPath(file) || isSiteAssetPath(stem)) return null;
  return stem === file ? file : `${stem}.html`;
}

// Number colliding titles in page order.
// A model's own file (Page Not Found is 404.html) is reserved before any title is named, so a page titled 404 gets
// 404-2.html, never the real 404.html. Invalid or reserved explicit paths fall back to the page title.
export function pageNames(models) {
  const preferred = models.map(({ file }) => preferredPath(file));
  const missing = models.findLastIndex(({ file }) => file === '404.html');
  const seen = new Set(missing < 0 ? [] : ['404.html']);
  const own = preferred.map((name, i) => {
    if (i === missing) return name;
    if (!name) return null;
    const key = exportPathKey(name);
    if (seen.has(key)) return null;
    seen.add(key);
    return name;
  });
  return models.map((m, i) => {
    if (own[i]) return own[i];
    const base = (preferred[i] || fileName(m.title, 'html')).replace(/\.html$/, '');
    let name = `${base}.html`;
    for (let n = 2; seen.has(exportPathKey(name)); n++) name = `${base}-${n}.html`;
    seen.add(exportPathKey(name));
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
const TAG = /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea|title|iframe|xmp)(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>[\s\S]*?(?:<\/\1\s*>|$)|<([a-z][\w:.-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTR = /(\s+[^\s=/"'<>]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'<>]+))?/g;

export function rewriteExportPageLinks(html, files) {
  return html.replace(TAG, (tag, _raw, name, attrs) => {
    if (name?.toLowerCase() !== 'a') return tag;
    return `<${name}${attrs.replace(ATTR, (attr, key, equals, value) => {
      if (!equals || key.trim().toLowerCase() !== 'href') return attr;
      const quote = /^["']/.test(value) ? value[0] : '';
      const href = (quote ? value.slice(1, -1) : value).trim();
      const [path] = href.split(/[?#]/, 1);
      const slug = path === '/' ? '' : /^(?:\.?\/)?([a-z0-9-]+)\/?$/i.exec(path)?.[1].toLowerCase();
      const file = files.get(slug);
      return file ? `${key}${equals}${quote}${file}${href.slice(path.length)}${quote}` : attr;
    })}>`;
  });
}
