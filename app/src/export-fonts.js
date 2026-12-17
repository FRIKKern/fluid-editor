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

// The files a rule names, [whole, url, index, length of the closing] as /url\(\s*['"]?(https?:\/\/[^'")\s]+)['"]?\s*\)/g matches them. That
// pattern tried every url( in a long address again to its end when no ) closed it; here the closing is optional, and an
// address left open is stepped over at once, back to a url( that ends right where the address does (the only later
// start that sees anything new).
const URL_AT = /url\(\s*['"]?(https?:\/\/[^'")\s]+)(['"]?\s*\))?/g;
function urlsIn(rule) {
  const re = new RegExp(URL_AT), out = [];
  for (let m; (m = re.exec(rule));) {
    if (m[2] !== undefined) out.push([m[0], m[1], m.index, m[2].length]);
    else if (rule.startsWith('url(', re.lastIndex - 4)) re.lastIndex -= 4;
  }
  return out;
}
const STOP = /['")\s]/, SPACE = /\s/;
const heapPush = (h, e) => {
  let i = h.push(e) - 1;
  while (i > 0) { const up = (i - 1) >> 1; if (h[up].c <= e.c) break; h[i] = h[up]; i = up; }
  h[i] = e;
};
const heapPop = (h) => {
  const last = h.pop();
  if (!h.length) return;
  let i = 0;
  for (;;) {
    let k = 2 * i + 1;
    if (k >= h.length) break;
    if (k + 1 < h.length && h[k + 1].c < h[k].c) k++;
    if (h[k].c >= last.c) break;
    h[i] = h[k]; i = k;
  }
  h[i] = last;
};

// The rule as putting each file in with next = next.replace(whole, put), in order, leaves it, in one pass. That
// searched the whole rule again for each file. place(j, put) puts file j's data: address where that replace puts it,
// the first copy of its whole in the rule as it then stands; place() gives the rule. A copy can only be one of two kinds,
// so both are kept ready. (1) Within the rule's own text: there the pattern matches at its start, so it starts a
// whole (a later whole may also be its tail, url(https://x/url(https://b) holds url(https://b)), in a whole none of
// whose text is replaced yet. (2) Ending a data: address put in, the copy holding it all: a ) ends a whole, and a
// data: address has url( only at its start, followed by d. Such a copy is the text before that address and the
// address, so only a whole naming url(data: can make one, at a url( from which that text runs to the address.
// Slices are compared by two rolling hashes, and a copy they find is always checked by text.
function placer(rule, files) {
  const n = rule.length, P = 50331653, Q = 25165843, A = 65599, B = 65537;
  const ha = new Float64Array(n + 1), hb = new Float64Array(n + 1), pa = new Float64Array(n + 1), pb = new Float64Array(n + 1);
  const lastStop = new Int32Array(n + 1), spaceFrom = new Int32Array(n), isUrl = new Uint8Array(n), urls = [];
  pa[0] = pb[0] = 1;
  for (let i = 0, stop = -1; i <= n; i++) {
    lastStop[i] = stop;
    if (i === n) break;
    const ch = rule[i], c = rule.charCodeAt(i) + 1;
    ha[i + 1] = (ha[i] * A + c) % P; hb[i + 1] = (hb[i] * B + c) % Q;
    pa[i + 1] = (pa[i] * A) % P; pb[i + 1] = (pb[i] * B) % Q;
    if (STOP.test(ch)) stop = i;
    spaceFrom[i] = SPACE.test(ch) ? (i > 0 && spaceFrom[i - 1] >= 0 ? spaceFrom[i - 1] : i) : -1;
  }
  for (let i = rule.indexOf('url('); i >= 0; i = rule.indexOf('url(', i + 1)) { isUrl[i] = 1; urls.push(i); }
  const key = (a, b) => `${(ha[b] - ((ha[a] * pa[b - a]) % P) + P) % P}:${(hb[b] - ((hb[a] * pb[b - a]) % Q) + Q) % Q}:${b - a}`;
  const urlFrom = (x) => { let lo = 0, hi = urls.length; while (lo < hi) { const m = (lo + hi) >> 1; if (urls[m] < x) lo = m + 1; else hi = m; } return lo; };

  // (1) Each whole's start and each url(http(s):// inside its address, grouped by the text from there to its end.
  const ends = files.map(([whole, , at]) => at + whole.length), alive = files.map(() => true), copies = new Map();
  files.forEach(([whole, , at, close], i) => {
    const end = ends[i], run = end - close;
    const add = (p) => { const k = key(p, end); (copies.get(k) ?? copies.set(k, Object.assign([], { next: 0 })).get(k)).push({ p, i }); };
    add(at);
    for (let k = urlFrom(at + 1); k < urls.length && urls[k] < run; k++) {
      const p = urls[k], from = rule.startsWith('http://', p + 4) ? p + 11 : rule.startsWith('https://', p + 4) ? p + 12 : -1;
      if (from > 0 && from < run) add(p);
    }
  });
  // (2) The wholes naming url(data:, by their text from the last url(data: on, with the lengths of the text before it.
  const tails = files.map(([whole]) => { const at = whole.lastIndexOf('url(data:'); return at > 0 ? { tail: whole.slice(at), at } : null; });
  const before = new Map(), ids = new Map();
  for (const t of tails) if (t) { (before.get(t.tail) ?? before.set(t.tail, new Set()).get(t.tail)).add(t.at); if (!ids.has(t.tail)) ids.set(t.tail, ids.size); }
  const slots = [], ready = new Map();
  // A data: address put in at b: each url( from which the text runs to b, in the lengths some whole asks for.
  const putIn = (slot) => {
    slots.push(slot);
    const lens = before.get(slot.text);
    if (!lens) return;
    const b = slot.pos, z = lastStop[b], id = ids.get(slot.text);
    let spaced = -1; // url( "https://… or url(  https://…: the url( before the quote or spaces just before b's run
    if (z >= 0 && (rule[z] === '"' || rule[z] === "'" || SPACE.test(rule[z]))) {
      let y = SPACE.test(rule[z]) ? z : z - 1;
      if (y >= 0 && spaceFrom[y] >= 0) y = spaceFrom[y] - 1;
      if (y >= 3 && rule.startsWith('url(', y - 3)) spaced = y - 3;
    }
    const add = (c) => { const k = `${id}|${key(c, b)}`; heapPush(ready.get(k) ?? ready.set(k, []).get(k), { c, slot }); };
    const lo = urlFrom(z + 1), hi = urlFrom(b);
    if (lens.size <= hi - lo + 1) { for (const l of lens) { const c = b - l; if (c === spaced || (c > z && c < b && isUrl[c])) add(c); } }
    else { if (spaced >= 0 && lens.has(b - spaced)) add(spaced); for (let k = lo; k < hi; k++) if (lens.has(b - urls[k])) add(urls[k]); }
  };

  return (j, text) => {
    if (j === undefined) {
      const out = [];
      let at = 0;
      for (const s of slots.filter((s) => s.alive).sort((x, y) => x.pos - y.pos)) { out.push(rule.slice(at, s.pos), s.text); at = s.end; }
      return out.join('') + rule.slice(at);
    }
    const [whole, , start] = files[j];
    const list = copies.get(key(start, ends[j]));
    while (list.next < list.length && !alive[list[list.next].i]) list.next++;
    let own = null;
    for (let k = list.next; k < list.length && !own; k++) if (alive[list[k].i] && rule.startsWith(whole, list[k].p)) own = list[k];
    let made = null;
    const t = tails[j], heap = t && ready.get(`${ids.get(t.tail)}|${key(start, start + t.at)}`);
    if (heap) {
      while (heap.length && !heap[0].slot.alive) heapPop(heap);
      const fits = (e) => e.slot.alive && rule.startsWith(rule.slice(start, start + t.at), e.c);
      if (heap.length) made = fits(heap[0]) ? heap[0] : heap.filter(fits).reduce((m, e) => (m && m.c < e.c ? m : e), null);
    }
    if (made && (!own || made.c < own.p)) { made.slot.alive = false; putIn({ pos: made.c, end: made.slot.end, text, alive: true }); }
    else if (own) { alive[own.i] = false; putIn({ pos: own.p, end: ends[own.i], text, alive: true }); }
  };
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
    const files = urlsIn(rule), place = placer(rule, files);
    for (const [j, [, url]] of files.entries()) {
      const data = await fetched(get, url, 'bytes');
      bytes += data.length;
      const ext = (/\.(\w+)(?:[?#]|$)/.exec(url) || [])[1]?.toLowerCase();
      place(j, `url(data:${MIME[ext] || 'font/woff2'};base64,${base64(data)})`);
    }
    out.push(place());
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
