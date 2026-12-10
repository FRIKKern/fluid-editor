// File names used in site archives and their links.
const SITE_FILES = new Set(['site.css', 'site.js', 'search-index.js', 'llms.txt', 'sitemap.xml', 'robots.txt', 'feed.xml', '_redirects']);

export const encodeFilePath = (path) => path.split('/').map((part) => encodeURIComponent(part.toWellFormed())
  .replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)).join('/');

export function siteRootPath(address) {
  const path = new URL(address).pathname.replace(/\/?$/, '/');
  // A site mounted at a path starting with // still needs a same-origin link.
  return path.startsWith('//') ? `/.${path}` : path;
}

export const archiveUp = (name) => '../'.repeat(name.split('/').length - 1);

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
