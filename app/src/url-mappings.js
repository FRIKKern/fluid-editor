// Export Site's URL Mappings (ours, not read on the oracle; mirrors the site builder's URL Mappings setting): a box in the
// Export Site dialog under Site address (export-sitemap.js), one mapping a line, '/old-about -> /about 301' (or 302), kept
// in this browser. A good list makes the zip also hold _redirects (one 'from to code' line each, read by common static
// hosts) and, for hosts that read none, a small page per old path (old-about.html) that moves on by meta refresh, names
// the new address as canonical, links to it and is marked noindex, so withSitemap leaves it out of sitemap.xml.
import { exportPathKey, isExportPath, isSiteAssetPath } from './export-folders.js';

const MAPPINGS_KEY = 'fluid-editor:url-mappings:v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// A path or page file as the address it is served at: '/about/', '/about.html' and 'about/index.html' are all 'about'.
const served = (p) => p.replace(/^\/+/, '').replace(/\/+$/, '').replace(/\.html$/i, '').replace(/(^|\/)index$/i, '') || 'index';

// The box's text as { mappings: [{ from, to, code }], errors: ['Line 2: ...'] }. pageNames are the exported pages' files
// ('about.html', or 'about/index.html' with Folders): an old path that is one of them is refused, as is a line that leads
// to its own address ('/old -> /old/') and an old path whose page file another line already takes ('/old' and '/old.html').
// Blank lines are skipped.
export function parseUrlMappings(text, pageNames = []) {
  const pages = new Set(pageNames.map((name) => exportPathKey(served(name)))), mappings = [], errors = [], seen = new Map();
  String(text || '').split('\n').forEach((raw, i) => {
    const line = raw.trim(), n = i + 1;
    if (!line) return;
    const say = (why) => errors.push(`Line ${n}: ${why}`);
    const at = line.indexOf('->');
    if (at < 0) return say("write it as '/old-path -> /new-path 301'");
    const from = line.slice(0, at).trim(), [to = '', code = '301', ...more] = line.slice(at + 2).trim().split(/\s+/);
    if (!from.startsWith('/') || /\s/.test(from)) return say('the old path starts with /');
    if (!to || more.length || !/^(\/|https?:\/\/)/.test(to)) return say('the new address starts with / or https://');
    if (code !== '301' && code !== '302') return say('use 301 or 302');
    if (pages.has(exportPathKey(served(from)))) return say(`${from} is an exported page's own address`);
    if (to.startsWith('/') && served(to.replace(/[?#].*$/, '')) === served(from)) return say(`${from} leads to itself`);
    const file = exportPathKey(fileFor(from) || from), was = seen.get(file);
    if (was) return say(was.from === from ? `${from} is already mapped on line ${was.n}` : `${from} is the same file as line ${was.n}`);
    seen.set(file, { from, n });
    mappings.push({ from, to, code: Number(code) });
  });
  return { mappings, errors };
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

// An old path's file in the zip: '/old-about' is old-about.html, '/old/' old/index.html.
const fileFor = (from) => {
  if (/[?#]/.test(from)) return null;
  const p = from.replace(/^\/+/, '');
  if (p && !isExportPath(p.replace(/\/$/, ''))) return null;
  const name = !p || p.endsWith('/') ? `${p}index.html` : `${p.replace(/\.html$/i, '')}.html`;
  return isExportPath(name) && !isSiteAssetPath(name) ? name : null;
};

// The exported files with the mappings: _redirects, then one page per old path. No mappings, the files as given.
export function withRedirects(files, list) {
  if (!list?.length) return files;
  const taken = new Set(files.map((f) => exportPathKey(f.name)));
  const pages = list.flatMap(({ from, to }) => {
    const name = fileFor(from);
    if (!name || taken.has(exportPathKey(name))) return [];
    taken.add(exportPathKey(name));
    return [{ name, text: redirectPage(to) }];
  });
  return [...files, { name: '_redirects', text: redirectsFile(list) }, ...pages];
}

export const keptMappings = () => { try { return localStorage.getItem(MAPPINGS_KEY) || ''; } catch { return ''; } };
export const keepMappings = (t) => { try { if (t.trim()) localStorage.setItem(MAPPINGS_KEY, t); else localStorage.removeItem(MAPPINGS_KEY); } catch {} };
