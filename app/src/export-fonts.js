// Export HTML puts the page's fonts inside the file (ours, as export-media.js puts uploaded videos there): each font-service
// stylesheet the page links (Poppins, the Site Styles fonts, any picked from the font list) is read, its Latin @font-face
// rules kept, and every font file they name written in as a data: address, in a <style> where the <link> stood. A link
// whose stylesheet or files cannot be fetched stays a link and is named; so do links that would take the fonts past
// MAX_FONT_BYTES in all. `get(url)` resolves to a Response; the editor passes fetch, a check fakes it.
import { usedStyles, keptRules, stylesNote } from './export-font-weights.js';

export const MAX_FONT_BYTES = 8 * 1024 * 1024;

const LINK = /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="(https:\/\/fonts\.googleapis\.com\/[^"]*)"[^>]*>/g;
const MIME = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf' };

const unescape = (s) => s.replace(/&amp;/g, '&');
// The family names a font-service address asks for: css2 may name several (family=A&family=B), css one or more (A|B).
export function linkFamilies(href) {
  const out = [];
  for (const m of unescape(href).matchAll(/[?&]family=([^&]*)/g)) {
    for (const f of m[1].split('|')) out.push(decodeURIComponent(f.split(':')[0].replace(/\+/g, ' ')));
  }
  return out.filter(Boolean);
}

// Every font-service stylesheet link of the HTML: { tag, href, families }.
export function fontLinks(html) {
  return [...html.matchAll(LINK)].map((m) => ({ tag: m[0], href: unescape(m[1]), families: linkFamilies(m[1]) }));
}

// The stylesheet's @font-face rules for the Latin subset. A stylesheet that names no subsets keeps all its rules.
export function latinRules(css) {
  const rules = [...css.matchAll(/(?:\/\*\s*([\w-]+)\s*\*\/\s*)?@font-face\s*\{[^}]*\}/g)];
  const named = rules.some((m) => m[1]);
  return rules.filter((m) => !named || m[1] === 'latin').map((m) => m[0].replace(/^\/\*[^*]*\*\/\s*/, ''));
}

function base64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
async function fetched(get, url, as) {
  const r = await get(url);
  if (!r || r.ok === false) throw new Error(`could not fetch ${url}`);
  return as === 'text' ? r.text() : new Uint8Array(await r.arrayBuffer());
}

const URLS = /url\(\s*['"]?(https?:\/\/[^'")\s]+)['"]?\s*\)/g;
// The size of a file left out, for the note: asked with HEAD, 0 when the service does not say.
async function sizeOf(get, url) {
  try {
    const r = await get(url, { method: 'HEAD' });
    return Number(r?.headers?.get?.('content-length')) || (r?.arrayBuffer ? (await r.arrayBuffer()).byteLength : 0);
  } catch { return 0; }
}

// One link's rules with their files inside, and their size in bytes; only the styles the page uses (export-font-weights.js).
// kept and all count the Latin styles; saved is the bytes of those left out.
async function inlineLink(href, get, used) {
  const all = latinRules(await fetched(get, href, 'text'));
  if (!all.length) throw new Error('no Latin fonts');
  const rules = keptRules(all, used);
  let bytes = 0, saved = 0;
  for (const rule of all.filter((r) => !rules.includes(r))) for (const [, url] of rule.matchAll(URLS)) saved += await sizeOf(get, url);
  const out = [];
  for (const rule of rules) {
    let next = rule;
    for (const [whole, url] of rule.matchAll(URLS)) {
      const data = await fetched(get, url, 'bytes');
      bytes += data.length;
      const ext = (/\.(\w+)(?:[?#]|$)/.exec(url) || [])[1]?.toLowerCase();
      next = next.replace(whole, `url(data:${MIME[ext] || 'font/woff2'};base64,${base64(data)})`);
    }
    out.push(next);
  }
  return { css: out.join('\n'), bytes, kept: rules.length, all: all.length, saved };
}

// The HTML with its font-service links replaced by data: @font-face rules. fonts: the families put inside; left: those
// kept as links; full: true when a link stayed because the fonts would pass MAX_FONT_BYTES; kept, all, saved: the styles
// put in, those the links offered, and the bytes left out. extraCss: a stylesheet the page links (Export Site's site.css).
export async function embedFonts(html, get, extraCss = '') {
  const fonts = [], left = [], used = usedStyles(html, extraCss);
  let total = 0, full = false, out = html, kept = 0, all = 0, saved = 0;
  const done = new Map(); // a stylesheet linked twice is read once; its second link just goes
  for (const link of fontLinks(html)) {
    if (done.has(link.href)) { if (done.get(link.href)) out = out.replace(link.tag, ''); continue; }
    let got = null;
    try { got = await inlineLink(link.href, get, used); } catch { got = null; }
    if (got && total + got.bytes > MAX_FONT_BYTES) { full = true; got = null; }
    done.set(link.href, got);
    if (got) { total += got.bytes; kept += got.kept; all += got.all; saved += got.saved; fonts.push(...link.families); out = out.replace(link.tag, () => `<style data-fe-fonts>\n${got.css}\n</style>`); }
    else left.push(...link.families);
  }
  return { html: out, fonts: [...new Set(fonts)], left: [...new Set(left)], full, kept, all, saved };
}

// The words after 'Exported page.html': how many fonts went in, how many of their styles, and those left as links.
export const fontsNote = ({ fonts, left, full, kept = 0, all = 0, saved = 0 }) =>
  (fonts.length ? ` with ${fonts.length} font${fonts.length === 1 ? '' : 's'} inside${stylesNote(kept, all, saved)}` : '')
  + (left.length ? `; fonts left as links: ${left.join(', ')}${full ? ' (the fonts would pass 8 MB in all)' : ''}` : '');
