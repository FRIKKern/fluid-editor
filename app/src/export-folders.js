// Export Site's Folders choice (ours, the usual static-site layout): beside the Export Site button, kept in this browser.
// With it on, the zip holds index.html for the home page and <page>/index.html for every other page (about.html becomes
// about/index.html, a -2 name its own folder), so a static host opens them at /about/. 404.html, site.css and site.js
// stay at the top. A ZIP without a site address links directly to each index.html for browsing from disk. With a site
// address, Folders uses directory URLs and 404.html links from the site root, wherever the host serves the error page.
import { rewriteExportLinkAttributes } from './export-page-links.js';
import { archiveUp, assertExportPaths, encodeFilePath, siteRootPath } from './export-paths.js';

export { assertExportPaths, encodeFilePath, exportPathKey, isExportPath, isSiteAssetPath } from './export-paths.js';

const FOLDERS_KEY = 'fluid-editor:export-folders:v1';
const TAG = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[|<(\/?)([a-z][\w:.-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTR = /(\s+)([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g;
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title', 'iframe', 'xmp', 'noembed', 'noframes', 'noscript']);
const HEAD_TAGS = new Set(['base', 'link', 'meta', 'noscript', 'script', 'style', 'title']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const SVG_HTML = new Set(['desc', 'foreignobject', 'title']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function decodeExportText(text) {
  return text.replace(/&(?:#(?:(\d+)|x([\da-f]+));?|([a-z]+);)/gi, (all, dec, hex, name) => {
    if (name) {
      const key = name.toLowerCase();
      return Object.hasOwn(ENTITIES, key) ? ENTITIES[key] : all;
    }
    const cp = dec ? Number(dec) : parseInt(hex, 16);
    return cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff) ? '\ufffd' : String.fromCodePoint(cp);
  });
}

export function exportRawEnd(html, name, at) {
  if (name !== 'script') {
    const end = new RegExp(`</${name}(?=[\\t\\n\\f\\r />])[^>]*>`, 'gi');
    end.lastIndex = at;
    return end.test(html) ? end.lastIndex : html.length;
  }
  // In <!--...--> a nested <script> makes the next </script> part of the script's text.
  const markers = /<!--|-->|<\/?script(?=[\t\n\f\r />])/gi;
  markers.lastIndex = at;
  let escaped = false, nested = false;
  for (let match; (match = markers.exec(html));) {
    switch (match[0].toLowerCase()) {
      case '<!--': escaped = true; markers.lastIndex -= 2; break;
      case '-->': escaped = nested = false; break;
      case '<script': nested = escaped; break;
      case '</script': {
        if (nested) { nested = false; break; }
        const end = html.indexOf('>', markers.lastIndex);
        return end < 0 ? html.length : end + 1;
      }
    }
  }
  return html.length;
}

function foreignSelfClosing(attrs) {
  if (!attrs.endsWith('/')) return false;
  const last = [...attrs.matchAll(ATTR)].at(-1);
  // An unquoted value can end in a slash of its own, as in <svg data-path=x/>.
  return !last?.[5] || last.index + last[0].length !== attrs.length;
}

// Read whole tags, including their quoted values. Template markup is inert but still needs link rewriting.
export function* exportTags(html, { includeTemplates = false } = {}) {
  const tags = new RegExp(TAG), context = [];
  let templates = 0;
  for (let match; (match = tags.exec(html));) {
    const [, close, name, attrs] = match;
    const parent = context.at(-1);
    if (!name) {
      if (match[0].startsWith('<![')) {
        const end = parent?.ns && match[0] === '<![CDATA[' ? ']]>' : '>';
        const at = html.indexOf(end, tags.lastIndex);
        tags.lastIndex = at < 0 ? html.length : at + end.length;
      }
      continue;
    }
    const key = name.toLowerCase();
    let ns;
    if (close) {
      const at = context.findLastIndex((el) => el.name === key);
      if (at >= 0) { ns = context[at].ns; context.length = at; }
    } else {
      const mathChild = parent?.ns === 'math' && (key === 'mglyph' || key === 'malignmark');
      ns = parent?.htmlChildren && !mathChild ? undefined : parent?.ns;
      if (!ns && (key === 'svg' || key === 'math')) ns = key;
      if (ns === 'math' && parent?.name === 'annotation-xml' && key === 'svg') ns = 'svg';
      if (!ns && RAW_TEXT.has(key)) tags.lastIndex = exportRawEnd(html, key, tags.lastIndex);
      else if ((ns || parent) && !(ns ? foreignSelfClosing(attrs) : VOID.has(key))) {
        const encoding = ns === 'math' && key === 'annotation-xml' ? exportAttributes({ attrs }).get('encoding') : '';
        const htmlChildren = ns === 'svg' ? SVG_HTML.has(key)
          : ns === 'math' && (MATH_TEXT.has(key) || /^(?:text\/html|application\/xhtml\+xml)$/i.test(encoding || ''));
        context.push({ name: key, ns, htmlChildren });
      }
    }
    if (!includeTemplates && !ns && key === 'template') { templates = Math.max(0, templates + (close ? -1 : 1)); continue; }
    if (templates) continue;
    yield { name: key, close: !!close, attrs, text: html.slice(match.index, tags.lastIndex), at: match.index };
  }
}

export function exportAttributes(tag) {
  const attrs = new Map();
  for (const [, , key, double, single, bare] of tag.attrs.matchAll(ATTR)) {
    const name = key.toLowerCase();
    if (!attrs.has(name)) attrs.set(name, decodeExportText(double ?? single ?? bare ?? ''));
  }
  return attrs;
}

export function changeExportAttributes(tag, change) {
  const start = tag.name.length + 1;
  const attrs = tag.attrs.replace(ATTR, (attr, space, key, double, single, bare) => {
    const value = change(key.toLowerCase(), decodeExportText(double ?? single ?? bare ?? ''));
    if (value === undefined) return attr;
    return value === null ? '' : `${space}${key}="${escapeHtml(value)}"`;
  });
  return tag.text.slice(0, start) + attrs + tag.text.slice(start + tag.attrs.length);
}

export function exportHead(html) {
  let explicit = false;
  const tags = [];
  for (const tag of exportTags(html)) {
    if (tag.name === 'html') continue;
    if (tag.name === 'body') break;
    if (tag.name === 'head') {
      if (tag.close) return { end: tag.at, tags };
      explicit = true;
      continue;
    }
    if (!explicit && !HEAD_TAGS.has(tag.name)) break;
    if (!tag.close) tags.push(tag);
  }
  return { end: null, tags };
}

export function rewriteFileLinks(html, names, hrefOf, { home = names[0], routes } = {}) {
  const byName = new Map(names.map((name) => [name, name]));
  const byPath = new Map(names.map((name) => [encodeFilePath(name), name]));
  const find = (map, path) => map.get(path) ?? map.get(`${path}.html`);
  return rewriteExportLinkAttributes(html, (href, key, tag) => {
    if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(href)) return undefined;
    const cut = href.search(/[?#]/), suffix = cut < 0 ? '' : href.slice(cut);
    const path = (cut < 0 ? href : href.slice(0, cut)).replace(/^\.?\//, '').replace(/\/$/, '');
    const encoded = path.replace(/%[\da-f]{2}/gi, (p) => p.toUpperCase());
    if (!path) return href.startsWith('/') && home !== undefined ? hrefOf(home, suffix, key, tag) : undefined;
    const route = routes?.get(path.toLowerCase());
    const file = find(byPath, encoded) ?? find(byName, path);
    // Bare index is the page route when it exists. / and index.html name the home entry.
    const target = href.startsWith('/') || path.toLowerCase() === 'index' ? route ?? file : file ?? route;
    const name = target ?? routes?.get(path.replace(/\.html$/i, '').toLowerCase());
    return name === undefined ? undefined : hrefOf(name, suffix, key, tag);
  }, { normalize: true });
}

// Folders keeps the home, 404 and shared assets at the root.
const folderPath = (name, home) => (name === home ? 'index.html'
  : name.endsWith('.html') && name !== '404.html' ? `${name.replace(/\.html$/, '')}/index.html` : name);

// Rewrite links after names and layout are known. Relative paths climb only back to the archive root.
export function layoutFiles(files, { folders = false, routes, address = '' } = {}) {
  const names = files.map((f) => f?.name);
  assertExportPaths(names);
  const home = names.includes('index.html') ? 'index.html' : names.find((n) => n.endsWith('.html') && n !== '404.html');
  const paths = folders ? names.map((name) => folderPath(name, home)) : names;
  if (folders) assertExportPaths(paths);
  const place = new Map(names.map((name, i) => [name, paths[i]]));
  return files.map((f) => {
    const name = place.get(f.name);
    if (typeof f.text !== 'string' || !f.name.endsWith('.html')) return { ...f, name };
    const prefix = address && name === '404.html' ? siteRootPath(address) : archiveUp(name);
    const text = rewriteFileLinks(f.text, names, (to, suffix) => {
      const path = place.get(to);
      const target = folders && address ? path.replace(/(^|\/)index\.html$/, '$1') : path;
      return (prefix + encodeFilePath(target) || './') + suffix;
    }, { home, routes });
    return { ...f, name, text };
  });
}

export const folderFiles = (files) => layoutFiles(files, { folders: true });

// Whether the Folders box is ticked in this browser (Print Site's addresses follow it, print-site.js).
export const keptFolders = () => { try { return localStorage.getItem(FOLDERS_KEY) === '1'; } catch { return false; } };
// Keeps the Folders choice (the developer menu's box and the Export dialog's, export-dialog.js, are the one setting).
export const keepFolders = (on) => { try { if (on) localStorage.setItem(FOLDERS_KEY, '1'); else localStorage.removeItem(FOLDERS_KEY); } catch {} };

// Export Site's page file names (pages first, the home page first of all) as Folders lays them out: index.html, about/index.html.
export const folderNames = (names) => folderFiles(names.map((name) => ({ name }))).map((f) => f.name);

// The Folders box after the Export Site button; returns on(): whether it is ticked now.
export function bindFolders(button = document.getElementById('export-site')) {
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Export Site puts each page in a folder of its own (about/index.html), so it opens at /about/ on a static host';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'export-folders';
  try { box.checked = localStorage.getItem(FOLDERS_KEY) === '1'; } catch {}
  box.addEventListener('change', () => keepFolders(box.checked));
  label.append(box, ' Each page in its own folder (about/index.html)');
  button.after(label);
  return () => box.checked;
}
