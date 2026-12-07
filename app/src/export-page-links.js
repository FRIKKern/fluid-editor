// Export HTML downloads each page under its title. Use those names for links between the downloaded files.
import { keyFor } from './model-key.js';
import { fileName } from './page-file.js';
import { madePages, sitePages } from './page-list.js';

function savedTitle(name, store) {
  try { return JSON.parse(store?.getItem(keyFor(name)) ?? 'null')?.title; } catch { return undefined; }
}

function pageFiles(model, current) {
  let store = null;
  try { store = globalThis.localStorage ?? null; } catch { /* storage off */ }
  const files = new Map([...sitePages(), ...madePages(store)].map(({ name, title }) => [
    name ?? '', fileName(savedTitle(name, store) ?? title, 'html'),
  ]));
  // Use the open page's title, including any unsaved rename. The demo (null) and /home have separate files.
  if (current !== '') files.set(current ?? '', fileName(model.title, 'html'));
  return files;
}

// Match whole tags so quoted attributes are read as a unit and markup inside raw text or comments is left alone.
const TAG = /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea|title|iframe|xmp)(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>[\s\S]*?(?:<\/\1\s*>|$)|<([a-z][\w:.-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTR = /(\s+[^\s=/"'<>]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'<>]+))?/g;

export function rewriteExportPageLinks(html, model, current) {
  const files = pageFiles(model, current);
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
