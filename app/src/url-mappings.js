// Export Site's URL Mappings (ours, not read on the oracle; mirrors the site builder's URL Mappings setting): a box in the
// Export Site dialog under Site address (export-sitemap.js), one mapping a line, '/old-about -> /about 301' (or 302), kept
// in this browser. A good list makes the zip also hold _redirects (one 'from to code' line each, read by common static
// hosts) and, for hosts that read none, a small page per old path (old-about.html) that moves on by meta refresh, names
// the new address as canonical, links to it and is marked noindex, so withSitemap leaves it out of sitemap.xml. Where
// the target is in the ZIP, the fallback links to that file so it also opens from disk.
import { archiveUp, encodeFilePath, exportPathKey, isExportPath, isSiteAssetPath } from './export-paths.js';

const MAPPINGS_KEY = 'fluid-editor:url-mappings:v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const BASE = 'https://example.invalid';
const LOCAL_PATH = /^\/(?!\/)/;
const FORMAT = "write it as '/old-path -> /new-path 301'";

// A path or page file as the address it is served at: '/about/', '/about.html' and 'about/index.html' are all 'about'.
// The slashes at the end are cut by a walk back, not /\/+$/, which retries every run of slashes inside a long address.
const served = (p) => {
  const t = p.replace(/^\/+/, '');
  let end = t.length;
  while (end && t[end - 1] === '/') end--;
  return t.slice(0, end).replace(/\.html$/i, '').replace(/(^|\/)index$/i, '') || 'index';
};

// An old path's file in the zip: '/old-about' is old-about.html, '/old/' old/index.html.
function fileFor(from) {
  if (!LOCAL_PATH.test(from) || /[?#\\\s]/.test(from)) return null;
  const path = from.slice(1);
  if (path && !isExportPath(path.replace(/\/$/, ''))) return null;
  const name = !path || path.endsWith('/') ? `${path}index.html` : `${path.replace(/\.html$/i, '')}.html`;
  return isExportPath(name) && !isSiteAssetPath(name) ? name : null;
}

function redirectLoops(rows) {
  const byPath = new Map(rows.map((r) => [r.path, r]));
  const byFile = new Map(rows.map((r) => [exportPathKey(fileFor(r.path) ?? r.path), r]));
  const byServed = new Map(rows.map((r) => [served(r.path), r]));
  const next = new Map();
  for (const r of rows) {
    if (!r.target) continue;
    const key = served(r.target);
    next.set(r, key === served(r.path) ? r : byPath.get(r.target) ?? byFile.get(exportPathKey(fileFor(r.target) ?? r.target)) ?? byServed.get(key));
  }
  const loops = new Map();
  for (const row of rows) {
    const chain = new Set();
    let at = row;
    while (at && !loops.has(at) && !chain.has(at)) {
      chain.add(at);
      at = next.get(at);
    }
    const loop = chain.has(at) || loops.get(at) || false;
    for (const step of chain) loops.set(step, loop);
  }
  return { loops, next };
}

// The box's text as { mappings: [{ from, to, code }], errors: ['Line 2: ...'] }. pageNames are the exported pages' files
// ('about.html', or 'about/index.html' with Folders): an old path cannot take one of those files or another mapping's file.
// Follow local redirects without their queries or fragments to find loops. Keep the full address in the export.
// Blank lines are skipped.
export function parseUrlMappings(text, pageNames = []) {
  const pages = new Set(pageNames.flatMap((name) => [name, encodeFilePath(name)].map((path) => exportPathKey(served(path)))));
  const rows = [], errors = new Map(), seen = new Map();
  String(text || '').split('\n').forEach((raw, i) => {
    const line = raw.trim(), n = i + 1;
    if (!line) return;
    const say = (why) => errors.set(n, why);
    const at = line.indexOf('->');
    if (at < 0) return say(FORMAT);
    const from = line.slice(0, at).trim(), [to = '', code = '301', ...more] = line.slice(at + 2).trim().split(/\s+/);
    if (!from.startsWith('/') || /\s/.test(from)) return say('the old path starts with /');
    const name = fileFor(from);
    if (!name) return say(FORMAT);
    if (more.length || !/^(?:\/|https?:\/\/)/i.test(to) || /[\x00-\x1f\x7f\\]/.test(to) || !URL.canParse(to, BASE)) return say('the new address starts with / or https://');
    if (code !== '301' && code !== '302') return say('use 301 or 302');
    const path = new URL(from, BASE).pathname;
    if (pages.has(exportPathKey(served(from))) || pages.has(exportPathKey(served(path)))) return say(`${from} is an exported page's own address`);
    const file = exportPathKey(fileFor(path) ?? name), was = seen.get(file);
    if (was) return say(was.from === from ? `${from} is already mapped on line ${was.n}` : `${from} is the same file as line ${was.n}`);
    seen.set(file, { from, n });
    const target = LOCAL_PATH.test(to) ? new URL(to, BASE).pathname : null;
    rows.push({ n, path, target, mapping: { from, to, code: Number(code) } });
  });
  const { loops, next } = redirectLoops(rows), mappings = [];
  for (const r of rows) {
    if (loops.get(r)) errors.set(r.n, `${r.mapping.from} leads to ${next.get(r) === r ? 'itself' : 'a redirect loop'}`);
    else mappings.push(r.mapping);
  }
  return { mappings, errors: [...errors].sort(([a], [b]) => a - b).map(([n, why]) => `Line ${n}: ${why}`) };
}

// _redirects as static hosts read it: 'from to code', one line each.
export const redirectsFile = (list) => list.map((m) => `${m.from} ${m.to} ${m.code}\n`).join('');

// The page left at an old path: it moves on at once, names the new address and is kept out of search and the sitemap.
export function redirectPage(to) {
  const u = esc(to);
  return `<!DOCTYPE html>\n<html><head><meta charset="utf-8"><title>Moved</title>\n<meta name="robots" content="noindex">\n`
    + `<link rel="canonical" href="${u}">\n<meta http-equiv="refresh" content="0; url=${u}">\n</head>\n`
    + `<body><p>This page has moved to <a href="${u}">${u}</a>.</p></body></html>\n`;
}

// The exported files with the mappings: _redirects, then one page per old path. No mappings, the files as given.
export function withRedirects(files, list, routes = new Map()) {
  if (!list?.length) return files;
  const taken = new Set(files.map((f) => exportPathKey(f.name)));
  const paths = new Map(), aliases = new Map();
  const addPath = (path, name) => {
    paths.set(exportPathKey(path), name);
    aliases.set(exportPathKey(served(path)), name);
  };
  for (const { name } of files) {
    if (!name.endsWith('.html') || !isExportPath(name)) continue;
    addPath('/' + name, name);
    addPath('/' + encodeFilePath(name), name);
  }
  const pages = list.flatMap(({ from, to }) => {
    const name = fileFor(from);
    if (!name || taken.has(exportPathKey(name))) return [];
    taken.add(exportPathKey(name));
    addPath(from, name);
    addPath('/' + encodeFilePath(name), name);
    return [{ name, to }];
  });
  const fallback = pages.map(({ name, to }) => {
    if (!LOCAL_PATH.test(to)) return { name, text: redirectPage(to) };
    const cut = to.search(/[?#]/), path = cut < 0 ? to : to.slice(0, cut);
    const suffix = cut < 0 ? '' : to.slice(cut);
    const route = path.slice(1).replace(/\/$/, '').toLowerCase();
    const target = path === '/' ? paths.get('/index.html')
      : routes.get(route) ?? paths.get(exportPathKey(path)) ?? aliases.get(exportPathKey(served(path)));
    const href = target ? `${archiveUp(name)}${encodeFilePath(target)}${suffix}` : to;
    return { name, text: redirectPage(href) };
  });
  return [...files, { name: '_redirects', text: redirectsFile(list) }, ...fallback];
}

export const keptMappings = () => { try { return localStorage.getItem(MAPPINGS_KEY) || ''; } catch { return ''; } };
export const keepMappings = (t) => { try { if (t.trim()) localStorage.setItem(MAPPINGS_KEY, t); else localStorage.removeItem(MAPPINGS_KEY); } catch {} };
