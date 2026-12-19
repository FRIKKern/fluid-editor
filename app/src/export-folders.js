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
// ATTR's matches, read in one pass. ATTR's leading \s+ is tried again at every space of a run that no name follows
// (a tag of 20,000 spaces before its /> took seconds); a run is now skipped once. Same matches, groups and index.
const SPACE = /\s/;
const isName = (c) => !SPACE.test(c) && !'=/"\'<>'.includes(c);
const isBare = (c) => !SPACE.test(c) && !'"\'<>'.includes(c);
const readAttrs = (s) => {
  const out = [], n = s.length;
  for (let i = 0; i < n;) {
    if (!SPACE.test(s[i])) { i++; continue; }
    let j = i + 1;
    while (j < n && SPACE.test(s[j])) j++;
    // Every space of this run reaches the same first non-space: a name starts there, or no match starts in the run.
    if (j >= n || !isName(s[j])) { i = j; continue; }
    let k = j + 1;
    while (k < n && isName(s[k])) k++;
    let end = k, double, single, bare, q = k;
    while (q < n && SPACE.test(s[q])) q++;
    if (s[q] === '=') {
      let r = q + 1;
      while (r < n && SPACE.test(s[r])) r++;
      const c = s[r];
      if (c === '"' || c === "'") {
        const close = s.indexOf(c, r + 1);
        if (close >= 0) {
          if (c === '"') double = s.slice(r + 1, close); else single = s.slice(r + 1, close);
          end = close + 1;
        }
      } else if (r < n && isBare(c)) {
        end = r + 1;
        while (end < n && isBare(s[end])) end++;
        bare = s.slice(r, end);
      }
    }
    const m = [s.slice(i, end), s.slice(i, j), s.slice(j, k), double, single, bare];
    m.index = i;
    out.push(m);
    i = end;
  }
  return out;
};
// A string's (or String object's) own matchAll and replace with ATTR, as readAttrs reads them; anything else is asked as before.
const STRING_MATCH_ALL = String.prototype.matchAll, STRING_REPLACE = String.prototype.replace;
// As s.replace(ATTR, fn) does: every match found first, then fn asked for each in order.
const replaceAttrs = (s, fn) => {
  const found = readAttrs(s), parts = [];
  let copied = 0;
  for (const m of found) {
    parts.push(s.slice(copied, m.index), `${fn(m[0], m[1], m[2], m[3], m[4], m[5], m.index, s)}`);
    copied = m.index + m[0].length;
  }
  parts.push(s.slice(copied));
  return parts.join('');
};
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

// at as a global regex's lastIndex reads it: a whole number from 0 up, NaN 0 (a Symbol or BigInt throws).
const toLength = (v) => { const n = Math.trunc(+v); return n > 0 ? Math.min(n, 2 ** 53 - 1) : 0; };
const lowerAscii = (code) => (code >= 65 && code <= 90 ? code + 32 : code);

// Where a raw-text element (<style>, <textarea>, <title>...) ends: just past its first </name followed by a space, / or >
// and then a >, as /<\/name(?=[\t\n\f\r />])[^>]*>/gi from at found it. That regex read on to the text's end from every
// </name with no > after it, so a long run of '</style ' took time with the square of its length; one walk over the '</'
// does it now, and the first </name with no > after it means none after it has one either. A name that is not plain
// letters and digits is still read as that regex.
export function exportRawEnd(html, name, at) {
  if (name !== 'script') {
    const key = `${name}`;
    if (!/^[a-z\d]+$/i.test(key)) {
      const end = new RegExp(`</${key}(?=[\\t\\n\\f\\r />])[^>]*>`, 'gi');
      end.lastIndex = at;
      return end.test(html) ? end.lastIndex : html.length;
    }
    const text = `${html}`, from = toLength(at), want = key.toLowerCase(), n = want.length;
    if (from > text.length) return html.length;
    // A '<' never matches a letter or digit, so each comparison stops before the next '</': one pass in all.
    for (let p = text.indexOf('</', from); p >= 0; p = text.indexOf('</', p + 2)) {
      let k = 0;
      while (k < n && lowerAscii(text.charCodeAt(p + 2 + k)) === want.charCodeAt(k)) k++;
      if (k < n || !'\t\n\f\r />'.includes(text[p + 2 + n] || '<')) continue;
      const close = text.indexOf('>', p + 2 + n);
      return close < 0 ? html.length : close + 1;
    }
    return html.length;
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
  const last = readAttrs(attrs).at(-1);
  // An unquoted value can end in a slash of its own, as in <svg data-path=x/>.
  return !last?.[5] || last.index + last[0].length !== attrs.length;
}

// Read whole tags, including their quoted values. Template markup is inert but still needs link rewriting.
export function* exportTags(html, { includeTemplates = false } = {}) {
  // open: each element name's places in context, so a closing tag finds its opener without a search back through all
  // of context (a deep <svg> with many closing tags of no open name took time with the square of their count).
  const tags = new RegExp(TAG), context = [], open = new Map();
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
      const at = open.get(key)?.at(-1) ?? -1;
      if (at >= 0) {
        ns = context[at].ns;
        while (context.length > at) open.get(context.pop().name).pop();
      }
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
        (open.get(key) ?? open.set(key, []).get(key)).push(context.length - 1);
      }
    }
    if (!includeTemplates && !ns && key === 'template') { templates = Math.max(0, templates + (close ? -1 : 1)); continue; }
    if (templates) continue;
    yield { name: key, close: !!close, attrs, text: html.slice(match.index, tags.lastIndex), at: match.index };
  }
}

export function exportAttributes(tag) {
  const attrs = new Map();
  if (tag.attrs.matchAll === STRING_MATCH_ALL) {
    for (const [, , key, double, single, bare] of readAttrs(`${tag.attrs}`)) {
      const name = key.toLowerCase();
      if (!attrs.has(name)) attrs.set(name, decodeExportText(double ?? single ?? bare ?? ''));
    }
    return attrs;
  }
  for (const [, , key, double, single, bare] of tag.attrs.matchAll(ATTR)) {
    const name = key.toLowerCase();
    if (!attrs.has(name)) attrs.set(name, decodeExportText(double ?? single ?? bare ?? ''));
  }
  return attrs;
}

export function changeExportAttributes(tag, change) {
  const start = tag.name.length + 1;
  const swap = (attr, space, key, double, single, bare) => {
    const value = change(key.toLowerCase(), decodeExportText(double ?? single ?? bare ?? ''));
    if (value === undefined) return attr;
    return value === null ? '' : `${space}${key}="${escapeHtml(value)}"`;
  };
  const attrs = tag.attrs.replace === STRING_REPLACE ? replaceAttrs(`${tag.attrs}`, swap) : tag.attrs.replace(ATTR, swap);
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
