// Export Site's Folders choice (ours, the usual static-site layout): beside the Export Site button, kept in this browser.
// With it on, the zip holds index.html for the home page and <page>/index.html for every other page (about.html becomes
// about/index.html, a -2 name its own folder), so a static host opens them at /about/. 404.html, site.css and site.js
// stay at the top. Each file's links to the site's files (header nav, text links, Buttons, ?find links, site.css,
// site.js) are written relative to its own folder, so the site also opens from the unzipped folder.
const FOLDERS_KEY = 'fluid-editor:export-folders:v1';
const TAG = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[|<(\/?)([a-z][\w:.-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTR = /(\s+)([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g;
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title', 'iframe', 'xmp', 'noembed', 'noframes', 'noscript']);
const HEAD_TAGS = new Set(['base', 'link', 'meta', 'noscript', 'script', 'style', 'title']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const SVG_HTML = new Set(['desc', 'foreignobject', 'title']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const SITE_FILES = new Set(['site.css', 'site.js', 'search-index.js', 'llms.txt', 'sitemap.xml', 'robots.txt', 'feed.xml', '_redirects']);
const escapeHtml = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const encodeFilePath = (path) => path.split('/').map((part) => encodeURIComponent(part.toWellFormed())
  .replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)).join('/');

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

export function rewriteFileLinks(html, names, hrefOf) {
  const byName = new Map(names.map((name) => [name, name]));
  const byPath = new Map(names.map((name) => [encodeFilePath(name), name]));
  const find = (map, path) => map.get(path) ?? map.get(`${path}.html`);
  const out = [];
  let at = 0;
  for (const tag of exportTags(html, { includeTemplates: true })) {
    if (tag.close) continue;
    const text = changeExportAttributes(tag, (key, href) => {
      if (key !== 'href' && key !== 'src') return undefined;
      href = href.trim();
      if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(href)) return undefined;
      const cut = href.search(/[?#]/), suffix = cut < 0 ? '' : href.slice(cut);
      const path = (cut < 0 ? href : href.slice(0, cut)).replace(/^\.?\//, '').replace(/\/$/, '');
      const encoded = path.replace(/%[\da-f]{2}/gi, (p) => p.toUpperCase());
      const name = path ? find(byPath, encoded) ?? find(byName, path) : href.startsWith('/') ? names[0] : undefined;
      return name === undefined ? undefined : hrefOf(name, suffix, key, tag.name);
    });
    if (text === tag.text) continue;
    out.push(html.slice(at, tag.at), text);
    at = tag.at + tag.text.length;
  }
  return out.join('') + html.slice(at);
}

const ASCII_BYTE = /^[0-7][\da-f]$/i;

// Resolve nested ASCII escapes for validation without changing literal percent signs in the archive name.
function decodedPathPart(part) {
  if (!part.includes('%')) return part;
  const chars = [];
  for (let c of part) {
    while (chars.at(-2) === '%' && ASCII_BYTE.test(chars.at(-1) + c)) {
      c = String.fromCharCode(parseInt(chars.pop() + c, 16));
      chars.pop();
    }
    chars.push(c);
  }
  return chars.join('');
}

export const isExportPath = (name) => typeof name === 'string' && name.isWellFormed() && name.split('/').every((part) => {
  const decoded = decodedPathPart(part);
  return decoded.length > 0 && !/^[. ]+$|[:/\\\u0000-\u001f\u007f]/.test(decoded);
});

export const exportPathKey = (path) => path.normalize('NFC').toLowerCase();
export const isSiteAssetPath = (path) => SITE_FILES.has(exportPathKey(path.split('/', 1)[0]));

export function assertExportPaths(names) {
  const paths = new Set();
  for (const name of names) {
    if (!isExportPath(name)) throw new TypeError(`Invalid export path: ${name}`);
    const key = exportPathKey(name);
    if (paths.has(key)) throw new Error(`Duplicate export path: ${name}`);
    paths.add(key);
  }
  for (const key of paths) {
    for (let slash = key.indexOf('/'); slash >= 0; slash = key.indexOf('/', slash + 1)) {
      const folder = key.slice(0, slash);
      if (paths.has(folder)) throw new Error(`Export file also used as a folder: ${folder}`);
    }
  }
}

// A file's folder name: the first page is index.html, every other page but 404.html goes in a folder of its name.
const placeOf = (name, first) => (name === first ? 'index.html'
  : name.endsWith('.html') && name !== '404.html' ? `${name.replace(/\.html$/, '')}/index.html` : name);

// How a file in folder `from` ('' or 'about/') names `to`: a folder's index.html by its folder ('../contact/', './').
const relative = (from, to) => {
  const up = from ? '../'.repeat(from.split('/').length - 1) : '';
  const target = to === 'index.html' ? '' : to.replace(/(^|\/)index\.html$/, '$1');
  return `${up}${encodeFilePath(target)}` || './';
};

// Export Site's files [{ name, text }] (pages first) laid out as folders, each link to another of them made relative.
// Anything else (off-site addresses, #parts, pictures inside the page) is left as it is.
export function folderFiles(files) {
  const names = files.map((f) => f?.name);
  for (const name of names) if (!isExportPath(name)) throw new TypeError(`Invalid export path: ${name}`);
  const first = names.find((n) => n.endsWith('.html') && n !== '404.html');
  const paths = names.map((name) => placeOf(name, first));
  assertExportPaths(paths);
  const place = new Map(names.map((name, i) => [name, paths[i]]));
  const targets = first ? [first, ...names.filter((n) => n !== first)] : names;
  return files.map((f) => {
    const name = place.get(f.name), from = name.slice(0, name.lastIndexOf('/') + 1);
    if (typeof f.text !== 'string' || !f.name.endsWith('.html')) return { ...f, name };
    const text = rewriteFileLinks(f.text, targets, (to, suffix) => relative(from, place.get(to)) + suffix);
    return { ...f, name, text };
  });
}

// Whether the Folders box is ticked in this browser (Print Site's addresses follow it, print-site.js).
export const keptFolders = () => { try { return localStorage.getItem(FOLDERS_KEY) === '1'; } catch { return false; } };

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
  box.addEventListener('change', () => { try { if (box.checked) localStorage.setItem(FOLDERS_KEY, '1'); else localStorage.removeItem(FOLDERS_KEY); } catch {} });
  label.append(box, ' Folders');
  button.after(label);
  return () => box.checked;
}
