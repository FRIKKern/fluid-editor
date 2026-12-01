// Export HTML puts the page's fonts inside the file (ours, as export-media.js puts uploaded videos there): each font-service
// stylesheet the page links (Poppins, the Site Styles fonts, any picked from the font list) is read, its Latin @font-face
// rules kept, and every font file they name written in as a data: address, in a <style> where the <link> stood. A link
// whose stylesheet or files cannot be fetched stays a link and is named; so do links that would take the fonts past
// MAX_FONT_BYTES in all. `get(url)` resolves to a Response; the editor passes fetch, a check fakes it.
// Only the @font-face rules for weights and styles the page's own CSS uses go in (export-font-weights.js); the files of
// the rest are fetched just to count the bytes saved, and one that cannot be fetched counts nothing.
import { usedStyles, keepRule, stylesNote } from './export-font-weights.js';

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

const URL_IN = /url\(\s*['"]?(https?:\/\/[^'")\s]+)['"]?\s*\)/g;
// The bytes of the files the left-out rules name.
async function droppedBytes(rules, get) {
  let n = 0;
  for (const rule of rules) for (const [, url] of rule.matchAll(URL_IN)) n += await fetched(get, url, 'bytes').then((d) => d.length, () => 0);
  return n;
}

// One link's rules used by the page (all when it uses none of them) with their files inside, their size in bytes, how
// many styles went in of how many, and the bytes of those left out.
async function inlineLink(href, get, used) {
  const all = latinRules(await fetched(get, href, 'text'));
  if (!all.length) throw new Error('no Latin fonts');
  const picked = all.filter((r) => keepRule(r, used)), rules = picked.length ? picked : all;
  let bytes = 0;
  const out = [];
  for (const rule of rules) {
    let next = rule;
    for (const [whole, url] of rule.matchAll(URL_IN)) {
      const data = await fetched(get, url, 'bytes');
      bytes += data.length;
      const ext = (/\.(\w+)(?:[?#]|$)/.exec(url) || [])[1]?.toLowerCase();
      next = next.replace(whole, `url(data:${MIME[ext] || 'font/woff2'};base64,${base64(data)})`);
    }
    out.push(next);
  }
  const saved = rules.length < all.length ? await droppedBytes(all.filter((r) => !rules.includes(r)), get) : 0;
  return { css: out.join('\n'), bytes, kept: rules.length, all: all.length, saved };
}

// The HTML with its font-service links replaced by data: @font-face rules. fonts: the families put inside; left: those
// kept as links; full: true when a link stayed because the fonts would pass MAX_FONT_BYTES; kept of all: the styles put
// inside of those the links offer; saved: the bytes of the styles left out.
export async function embedFonts(html, get) {
  const fonts = [], left = [], used = usedStyles(html);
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
export const fontsNote = ({ fonts, left, full, kept, all, saved }) =>
  (fonts.length ? ` with ${fonts.length} font${fonts.length === 1 ? '' : 's'} inside${stylesNote(kept, all, saved)}` : '')
  + (left.length ? `; fonts left as links: ${left.join(', ')}${full ? ' (the fonts would pass 8 MB in all)' : ''}` : '');
