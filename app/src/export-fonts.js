// Export HTML puts the page's fonts inside the file (ours, as export-media.js puts uploaded videos there): each font-service
// stylesheet the page links (Poppins, the Site Styles fonts, any picked from the font list) is read, its Latin @font-face
// rules kept, and every font file they name written in as a data: address, in a <style> where the <link> stood. A link
// whose stylesheet or files cannot be fetched stays a link and is named; so do links that would take the fonts past
// MAX_FONT_BYTES in all. `get(url)` resolves to a Response; the editor passes fetch, a check fakes it.
import { usedStyles, keptRules, stylesNote } from './export-font-weights.js';

export const MAX_FONT_BYTES = 8 * 1024 * 1024;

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

// The first place of needle at or after from (-1: none), asked with a rising from: each search starts where the last
// one stopped, so asking along a text costs one pass.
function finder(s, needle) {
  let asked = Infinity, at = -1;
  return (from) => {
    if (!(from >= asked && (at < 0 || at >= from))) { asked = from; at = s.indexOf(needle, from); }
    return at;
  };
}
const WORD = /\w/;
const SERVICE = 'https://fonts.googleapis.com/';

// Every font-service stylesheet link of the HTML: { tag, href, families }. The tags /<link\b[^>]*\brel="stylesheet"
// [^>]*\bhref="(https:\/\/fonts\.googleapis\.com\/[^"]*)"[^>]*>/g matches, read in one pass: that pattern tried every
// <link again up to the tag's first >, so many <link with no > after took seconds. As it does, a tag runs from <link to
// its first >; its href is the last font-service href="…" after its first rel="stylesheet" whose value is closed by a
// quote with a > somewhere after it, and the match ends at the first > after that quote.
export function fontLinks(html) {
  const s = html, out = [];
  const link = finder(s, '<link'), end = finder(s, '>'), rel = finder(s, 'rel="stylesheet"'), href = finder(s, 'href="');
  const quote = finder(s, '"'), after = finder(s, '>');
  for (let pos = 0; ;) {
    const i = link(pos);
    if (i < 0) break;
    if (WORD.test(s[i + 5] ?? '')) { pos = i + 1; continue; }
    const t = end(i + 5);
    if (t < 0) break; // no > after this <link, so none after any later one
    let r = rel(i + 5);
    while (r >= 0 && r < t && WORD.test(s[r - 1])) r = rel(r + 1);
    // A <link before t that fails fails for every <link up to t: they share its first > and see fewer rel and href.
    if (r < 0 || r >= t) { pos = t; continue; }
    let from = -1, q = -1, g = -1;
    for (let h = href(r + 16); h >= 0 && h < t; h = href(h + 1)) {
      if (WORD.test(s[h - 1]) || !s.startsWith(SERVICE, h + 6)) continue;
      const hq = quote(h + 6), hg = hq < 0 ? -1 : after(hq + 1);
      if (hg >= 0) { from = h + 6; q = hq; g = hg; }
    }
    if (from < 0) { pos = t; continue; }
    const value = s.slice(from, q);
    out.push({ tag: s.slice(i, g + 1), href: unescape(value), families: linkFamilies(value) });
    pos = g + 1;
  }
  return out;
}

// The stylesheet's @font-face rules for the Latin subset. A stylesheet that names no subsets keeps all its rules.
// Read only up to the last }: a rule ends at a }, and no part of the pattern can step over one, so nothing after it can
// match; without the cut every @font-face { with no } after it read on to the end, and many of them took seconds.
export function latinRules(css) {
  const rules = [...css.slice(0, css.lastIndexOf('}') + 1).matchAll(/(?:\/\*\s*([\w-]+)\s*\*\/\s*)?@font-face\s*\{[^}]*\}/g)];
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

// The files a rule names, [whole, url, index] as /url\(\s*['"]?(https?:\/\/[^'")\s]+)['"]?\s*\)/g matches them. That
// pattern tried every url( in a long address again to its end when no ) closed it; here the closing is optional, and an
// address left open is stepped over at once, back to a url( that ends right where the address does (the only later
// start that sees anything new).
const URL_AT = /url\(\s*['"]?(https?:\/\/[^'")\s]+)(['"]?\s*\))?/g;
function urlsIn(rule) {
  const re = new RegExp(URL_AT), out = [];
  for (let m; (m = re.exec(rule));) {
    if (m[2] !== undefined) out.push([m[0], m[1], m.index]);
    else if (rule.startsWith('url(', re.lastIndex - 4)) re.lastIndex -= 4;
  }
  return out;
}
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
  const rules = keptRules(all, used), keep = new Set(rules);
  let bytes = 0, saved = 0;
  for (const rule of all.filter((r) => !keep.has(r))) for (const [, url] of urlsIn(rule)) saved += await sizeOf(get, url);
  const out = [];
  for (const rule of rules) {
    // Each address goes where it stood, the rule built once. Replacing the first copy of each whole in turn lands on
    // the same place: no earlier copy can start in the rule's own text (the pattern would have matched there) or in a
    // data: address put in (url( there is followed by d), so one would have to hold a whole data: address put in, and
    // a whole that names no url(data: cannot. When one does, the rule is replaced copy by copy as before.
    const files = urlsIn(rule), oneByOne = files.some(([whole]) => whole.includes('url(data:')), parts = [];
    let next = rule, at = 0;
    for (const [whole, url, index] of files) {
      const data = await fetched(get, url, 'bytes');
      bytes += data.length;
      const ext = (/\.(\w+)(?:[?#]|$)/.exec(url) || [])[1]?.toLowerCase();
      const put = `url(data:${MIME[ext] || 'font/woff2'};base64,${base64(data)})`;
      if (oneByOne) next = next.replace(whole, put);
      else { parts.push(rule.slice(at, index), put); at = index + whole.length; }
    }
    out.push(oneByOne ? next : parts.join('') + rule.slice(at));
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
