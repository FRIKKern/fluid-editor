// The picture store (ours, not read on the oracle): Save keeps each picture the page holds as a data address (an Image
// block's, a section background's, an effect's, a thumbnail's: any base64 data:image address in the model) in this
// browser's IndexedDB, once per picture under a hash of it, and the saved picture address holds 'store:<hash>'.
// A page full of pictures then saves until the much larger picture store is full, not when about a dozen fill local
// storage. Reading a saved page puts the pictures back (fillPictures). Download Page File and the exports read the model
// itself, so they keep the pictures inside. The developer menu's Picture storage (bindPictureStorage) removes the
// pictures no kept text names.
import { unusedHashes, storageWords, pictureWords, sizeWords } from './picture-storage.js';
import { FOREIGN_COMMENT_OR_CDATA, HTML_ATTR, htmlTags } from './html-tags.js';
import { decodeHtmlAttribute, htmlAttributeEntities } from './html-attribute-entities.js';
import { mapMarkdownDestinations } from './markdown.js';
const DB = 'fe-pictures', STORE = 'pictures';
const PIC = /^data:image\/[a-z0-9.+-]+;base64,([a-z0-9+/=]+)$/i;
const REF = /^[\t\n\f\r ]*store:([0-9a-f]{32})[\t\n\f\r ]*$/;
const SOURCE = /^(?:src|bgImage|bgFallback|image|imageUrl|poster|logo|icon|href|url|pics|custom)$|Src$/;
const MARKUP = /^(?:html|siteHeader|siteFooter|pageHeader)$|Html$/;
const ADDRESS_ATTR = /^(?:src|data-src|poster|background|href|xlink:href)$/i;
const CSS_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/;
const CSS_STRING = /"(?:[^"\\\r\n\f]|\\(?:\r\n|[\s\S]))*"?|'(?:[^'\\\r\n\f]|\\(?:\r\n|[\s\S]))*'?/;
const CSS_SPACE = /[\t\n\f\r ]*/y;
const CSS_BARE_URL = /[^\t\n\f\r ()"'\\]+/y;
const CSS_NAME = /(?:[-\w\u0080-\uffff]|\\[^\r\n\f])+/;
const CSS_TOKEN = new RegExp(`${CSS_COMMENT.source}|(?<string>${CSS_STRING.source})|(?<name>${CSS_NAME.source})\\(|${CSS_NAME.source}|\\S`, 'dgi');
const known = new Map(); // hash -> data address, every picture stored or read in this tab
const hashes = new Map(); // data address -> hash, so a picture is hashed once per tab
const stored = new Set(); // hashes this tab knows are in the store
const pending = new Set(); // hashes a save is writing now, its page not yet kept

// Two 64-bit-ish mixes of the address's characters (cyrb53 with two seeds): a picture's own name, the same in every tab.
function mix(s, seed) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
export function hashOf(src) {
  let h = hashes.get(src);
  if (!h) { h = mix(src, 1) + mix(src, 2); hashes.set(src, h); known.set(h, src); }
  return h;
}

// The data address a picture stands for: a 'store:' reference as this tab read it (null when not yet read), else src.
export const pictureOf = (src) => { const m = REF.exec(src || ''); return m ? known.get(m[1]) ?? null : src || null; };

// Join the text runs so CSS strings and comments can span XML nodes. Record offsets into the original style body.
function xmlStyleText(css) {
  const parts = [], runs = [], notes = [];
  let length = 0, from = 0;
  const append = (at, end, cdata = false) => {
    if (at === end) return;
    const offset = at - length;
    parts.push(css.slice(at, end));
    length += end - at;
    runs.push({ end: length, offset, cdata });
  };
  const appendText = (at, end) => {
    const chunk = css.slice(at, end);
    if (chunk.includes('&')) {
      const offset = at;
      for (const [start, stop, value] of htmlAttributeEntities(chunk)) {
        append(at, offset + start);
        parts.push(value);
        length += value.length;
        runs.push({ end: length, cdata: false, entity: true, sourceStart: offset + start, sourceEnd: offset + stop });
        at = offset + stop;
      }
    }
    append(at, end);
  };
  for (const { 0: markup, 1: cdata, index } of css.matchAll(FOREIGN_COMMENT_OR_CDATA)) {
    appendText(from, index);
    if (cdata === undefined) notes.push({ at: length, markup });
    else {
      const start = index + '<![CDATA['.length;
      append(start, start + cdata.length, true);
    }
    from = index + markup.length;
  }
  appendText(from, css.length);
  return { text: parts.join(''), runs, notes };
}

function skipUrlSpace(css, at, lastCommentEnd = -1) {
  while (true) {
    CSS_SPACE.lastIndex = at;
    CSS_SPACE.test(css);
    at = CSS_SPACE.lastIndex;
    if (at + 2 > lastCommentEnd || !css.startsWith('/*', at)) return at;
    at = css.indexOf('*/', at + 2) + 2;
  }
}

function consumeUrl(css, pos, lastClose, lastCommentEnd) {
  const start = skipUrlSpace(css, pos);
  const quote = css[start];
  if (quote === '"' || quote === "'") {
    const strStart = start + 1;
    let at = strStart;
    while (at < css.length && css[at] !== quote) {
      if (css[at] === '\\') at += css.startsWith('\r\n', at + 1) ? 3 : 2;
      else if (css[at] === '\r' || css[at] === '\n' || css[at] === '\f') return null;
      else at++;
    }
    if (at >= css.length) return null;
    const strEnd = at;
    at = skipUrlSpace(css, at + 1, lastCommentEnd);
    // A quote after the opening parenthesis and whitespace makes url() a function token.
    return css[at] === ')' ? { range: [strStart, strEnd], next: at + 1 } : null;
  }
  let at = start;
  CSS_BARE_URL.lastIndex = start;
  if (CSS_BARE_URL.test(css)) {
    const stop = CSS_BARE_URL.lastIndex;
    at = skipUrlSpace(css, stop);
    if (css[at] === ')') return { range: [start, stop], next: at + 1 };
  }
  // Bad URL tokens consume through the first unescaped close, including any apparent nested URLs.
  while (at <= lastClose) {
    if (css[at] === ')') return { bad: true, next: at + 1 };
    at += css[at] === '\\' && !/[\r\n\f]/.test(css[at + 1]) ? 2 : 1;
  }
  return { bad: true, next: css.length };
}

function* cssAddresses(css) {
  const lastClose = css.lastIndexOf(')');
  const lastCommentEnd = css.lastIndexOf('*/');
  const functions = [];
  let option = false, match;
  CSS_TOKEN.lastIndex = 0;
  while ((match = CSS_TOKEN.exec(css))) {
    const { 0: token, groups, indices } = match;
    if (token.startsWith('/*')) continue;
    if (groups.name && /^url$/i.test(groups.name)) {
      const arg = consumeUrl(css, CSS_TOKEN.lastIndex, lastClose, lastCommentEnd);
      if (arg) {
        // Replacing an address can scan more CSS before this generator resumes.
        if (!arg.bad) yield arg.range;
        CSS_TOKEN.lastIndex = arg.next;
        option = false;
        continue;
      }
    }
    if (option && functions.at(-1) && groups.string?.length > 1 && token.at(-1) === token[0]) {
      const next = CSS_TOKEN.lastIndex;
      yield [indices[0][0] + 1, indices[0][1] - 1];
      CSS_TOKEN.lastIndex = next;
    }
    if (groups.name || token === '(') functions.push(/^(?:-webkit-)?image-set$/i.test(groups.name ?? ''));
    else if (token === ')') functions.pop();
    option = !!groups.name || token === '(' || token === ',';
  }
}

function rewriteCssPictures(css, text, swap, sourceRange = (at, end) => [at, end]) {
  let out = '', from = 0;
  for (const [start, stop] of cssAddresses(text)) {
    const range = sourceRange(start, stop);
    if (!range) continue;
    const [at, end, before = '', after = ''] = range, address = text.slice(start, stop);
    const next = swap(address);
    if (next === address) continue;
    out += css.slice(from, at) + before + next + after;
    from = end;
  }
  return out + css.slice(from);
}

function cssPictures(css, swap, foreign = false) {
  if (!foreign) return rewriteCssPictures(css, css, swap);
  const { text, runs, notes } = xmlStyleText(css);
  let run = 0, noteIdx = 0;
  return rewriteCssPictures(css, text, swap, (at, end) => {
    if (at === end) return;
    let startRun = run;
    while (at >= runs[startRun].end) startRun++;
    let endRun = startRun;
    while (end > runs[endRun].end) endRun++;
    run = endRun;
    const first = runs[startRun], last = runs[endRun];
    if ((first.entity && at > (runs[startRun - 1]?.end ?? 0)) || (last.entity && end < last.end)) return;
    const srcStart = first.entity ? first.sourceStart : at + first.offset;
    const srcEnd = last.entity ? last.sourceEnd : end + last.offset;
    let preserved = '';
    while (noteIdx < notes.length && notes[noteIdx].at < end) {
      const note = notes[noteIdx++];
      if (note.at > at) preserved += note.markup;
    }
    // Repair CDATA boundaries removed with the address so the surrounding CSS keeps its original context.
    const before = first.cdata && !last.cdata ? ']]' + '>' : '';
    const middle = first.cdata && last.cdata && preserved ? ']]' + '>' + preserved + '\x3c![CDATA[' : preserved;
    const after = !first.cdata && last.cdata ? '\x3c![CDATA[' : '';
    return [srcStart, srcEnd, before, middle + after];
  });
}

function styleAttributePictures(css, swap) {
  let text = '', from = 0;
  const boundaries = [];
  for (const [at, end, value] of htmlAttributeEntities(css)) {
    text += css.slice(from, at);
    const start = text.length;
    text += value;
    boundaries.push({ start, end: text.length, offset: end - text.length });
    from = end;
  }
  text += css.slice(from);
  let next = 0, offset = 0;
  const sourceAt = (at) => {
    while (boundaries[next]?.end <= at) offset = boundaries[next++].offset;
    // The source cannot be split inside a reference that decodes to multiple characters.
    return boundaries[next]?.start < at ? null : at + offset;
  };
  return rewriteCssPictures(css, text, swap, (at, end) => {
    const start = sourceAt(at), stop = sourceAt(end);
    if (start !== null && stop !== null) return [start, stop];
  });
}

function markupPictures(html, swap) {
  let out = '', from = 0;
  for (const { at, attrs, text, styleBody, foreign } of htmlTags(html, { styleText: true })) {
    const seen = new Set();
    const fields = attrs.replace(HTML_ATTR, (attr, name, quote, value, bare) => {
      const lower = name.toLowerCase();
      if (seen.has(lower)) return attr;
      seen.add(lower);
      const address = value ?? bare;
      if (!address) return attr;
      let next = address;
      if (ADDRESS_ATTR.test(lower)) {
        const decoded = address.includes('&') ? decodeHtmlAttribute(address) : address;
        const swapped = swap(decoded);
        next = swapped === decoded ? address : swapped;
      }
      if (lower === 'style') next = styleAttributePictures(address, swap);
      // One run of white space before each address: two runs side by side split a long run every way, its square in time.
      if (lower === 'srcset') next = address.replace(/(^\s*|,\s*)(data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+|store:[0-9a-f]+)(?=[\s,]|$)/gi,
        (_, lead, src) => lead + swap(src));
      if (next === address) return attr;
      const delimiter = quote || (next ? '' : '"');
      return attr.slice(0, attr.length - address.length - (quote ? 2 : 0)) + delimiter + next + delimiter;
    });
    const css = styleBody ? cssPictures(styleBody, swap, foreign) : '';
    if (fields === attrs && css === styleBody) continue;
    out += html.slice(from, at) + text.slice(0, text.length - attrs.length - 1) + fields + '>' + css;
    from = at + text.length + styleBody.length;
  }
  return out + html.slice(from);
}

function markdownPictures(text, swap, restoreLegacy) {
  if (restoreLegacy && !text.includes('store:')) return text;
  const LEGACY_MARKDOWN_REF = /^store:([0-9a-f]{32})(?=\\.)/;
  return mapMarkdownDestinations(text, (address) => {
    if (restoreLegacy) {
      // Older saves stored the base64 prefix and left the escape and the following bytes in the source.
      const legacy = LEGACY_MARKDOWN_REF.exec(address);
      return legacy ? restoreLegacy(legacy[1], address, address.slice(legacy[0].length)) : swap(address);
    }
    const decoded = address.replace(/\\(.)/g, '$1');
    const next = swap(decoded);
    return next === decoded ? address : next;
  });
}

// Visit structured picture addresses, including address keys in phoneCopies.
function mapPictures(model, swap, restoreLegacy) {
  const walk = (node, key = '') => {
    if (Array.isArray(node)) return node.map((value) => walk(value, key));
    if (node && typeof node === 'object') {
      if (key === 'phoneCopies') return Object.fromEntries(Object.entries(node).flatMap(([src, copy]) => {
        const address = swap(src);
        return address ? [[address, walk(copy)]] : [];
      }));
      return Object.fromEntries(Object.entries(node).map(([name, value]) => {
        const code = node.type === 'code' && name === 'html';
        const markdown = (node.type === 'markdown' && name === 'text') || (code && node.codeMode === 'markdown');
        if (typeof value === 'string' && (code || markdown)) {
          const mode = node.codeMode || 'html';
          const next = markdown ? markdownPictures(value, swap, restoreLegacy)
            : mode === 'css' ? cssPictures(value, swap)
              : mode === 'html' ? walk(value, name) : value;
          return [name, next];
        }
        return [name, walk(value, name === 'html' && node.codeMode === 'css' ? 'css' : name)];
      }));
    }
    if (typeof node !== 'string') return node;
    if (SOURCE.test(key)) return swap(node);
    if (key === 'css') return cssPictures(node, swap);
    return MARKUP.test(key) && node.includes('<') ? markupPictures(node, swap) : node;
  };
  return walk(model);
}

let opening = null;
const open = () => (opening ??= new Promise((res, rej) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE);
  req.onsuccess = () => res(req.result);
  req.onerror = () => { opening = null; rej(req.error); };
  req.onblocked = () => { opening = null; rej(new DOMException('blocked', 'SecurityError')); };
}));
const done = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error || new DOMException('aborted', 'AbortError')); });

// 'full' when the browser said its storage is full, else 'blocked'.
export const failOf = (e) => (e?.name === 'QuotaExceededError' || e?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e?.code === 22 || e?.code === 1014
  || (e?.name === 'AbortError' && /quota/i.test(e?.message || '')) ? 'full' : 'blocked');

const PICTURE_ATTRIBUTE = /(?:style|(?:data-)?src|poster|background|(?:xlink:)?href)(?:[\t\n\f\r ]|\\[tnfr]|\\u000[9acd])*=(?:[\t\n\f\r ]|\\[tnfr]|\\u000[9acd])*(?:(\\?")([^"]*)|(')([^']*)|(?:[^\s"'\x3c\x3e\\]|\\(?![tnfr]|u000[9acd]))+)/gi;
// &amp; cannot supply a character in a picture address.
const ENTITY_MARKER = /&(?:#|(?!amp;)[a-z]+;)/i;

function hasCandidatePicture(pageJson) {
  if (pageJson.length < 220) return false;
  // A doubled backslash in JSON can encode an escaped Markdown destination.
  if (/data:image\/|\\\\/i.test(pageJson)) return true;
  const lastAmp = pageJson.lastIndexOf('&');
  if (lastAmp === -1 || !ENTITY_MARKER.test(pageJson)) return /\x3cstyle\b/i.test(pageJson) && /\x3c!|\x3c\?/i.test(pageJson);
  if (/\x3cstyle\b/i.test(pageJson)) return true;
  PICTURE_ATTRIBUTE.lastIndex = 0;
  let match;
  while ((match = PICTURE_ATTRIBUTE.exec(pageJson))) {
    if (match.index > lastAmp) break;
    if (match[0].includes('&') && ENTITY_MARKER.test(match[0])) return true;
    if (match[1] || match[3]) {
      // A fake opening quote can hide a real attribute. The spans for each quote kind are disjoint.
      PICTURE_ATTRIBUTE.lastIndex -= (match[2] ?? match[4]).length;
    } else if (/[<"']|[^\S\t\n\f\r ]/.test(pageJson[PICTURE_ATTRIBUTE.lastIndex])) {
      // HTML can keep these characters inside a bare value. Let the markup scan check the rest.
      return true;
    }
  }
  return false;
}

// The page's json for local storage, each picture swapped for its reference, after the pictures not yet stored are
// written. Resolves { json } or { fail: 'full' | 'blocked' | 'changed' }.
export async function stashPictures(pageJson, ownsSave) {
  if (!hasCandidatePicture(pageJson)) return { json: pageJson };
  const fresh = new Map();
  let changed = false;
  const model = mapPictures(JSON.parse(pageJson), (src) => {
    if ((PIC.exec(src)?.[1].length ?? 0) < 200) return src;
    const h = hashOf(src);
    if (!stored.has(h)) fresh.set(h, src);
    changed = true;
    return `store:${h}`;
  });
  if (!changed) return { json: pageJson };
  const json = JSON.stringify(model);
  if (!fresh.size) return { json };
  for (const h of fresh.keys()) pending.add(h);
  try {
    const db = await open();
    if (ownsSave && !ownsSave()) return { fail: 'changed' };
    const tx = db.transaction(STORE, 'readwrite'), os = tx.objectStore(STORE);
    for (const [h, src] of fresh) os.put(src, h);
    await done(tx);
  } catch (e) { return { fail: failOf(e) }; } finally { for (const h of fresh.keys()) pending.delete(h); }
  for (const h of fresh.keys()) stored.add(h);
  return { json };
}

// A saved model with its 'store:' references swapped back for the pictures. Missing pictures keep the original
// reference unless a callback supplies a replacement. The callback receives the canonical reference for each hash.
export async function fillPictures(m, { missing } = {}) {
  if (!m || typeof m !== 'object') return m;
  const refs = new Set();
  const collect = (ref) => { const h = REF.exec(ref)?.[1]; if (h) refs.add(h); return ref; };
  mapPictures(m, collect, (h, address) => { refs.add(h); return address; });
  if (!refs.size) return m;
  const want = [...refs].filter((h) => !known.has(h));
  if (want.length) {
    try {
      const os = (await open()).transaction(STORE, 'readonly').objectStore(STORE);
      await Promise.all(want.map((h) => new Promise((res) => {
        const r = os.get(h);
        r.onsuccess = () => {
          if (typeof r.result === 'string' && PIC.test(r.result)) {
            known.set(h, r.result);
            hashes.set(r.result, h);
            stored.add(h);
          }
          res();
        };
        r.onerror = () => res();
      })));
    } catch { /* no store: the references stay */ }
  }
  return mapPictures(m, (ref) => {
    const h = REF.exec(ref)?.[1];
    return h ? known.get(h) ?? (missing ? missing(`store:${h}`) : ref) : ref;
  }, (h, address, suffix) => {
    if (known.has(h)) return known.get(h) + suffix;
    return missing ? missing(`store:${h}`) : address;
  });
}

// The saved page under key in local storage, its pictures back; null when there is none or it is not JSON.
export async function readSavedPage(key) {
  let m = null;
  try { m = key && JSON.parse(localStorage.getItem(key)); } catch { return null; }
  return m ? fillPictures(m) : null;
}

// Every picture in the store: [{ h, bytes }], bytes its data address's length as stored.
async function pictureList() {
  const os = (await open()).transaction(STORE, 'readonly').objectStore(STORE), out = [];
  await new Promise((res, rej) => {
    const req = os.openCursor();
    req.onsuccess = () => { const c = req.result; if (!c) { res(); return; } out.push({ h: String(c.key), bytes: String(c.value ?? '').length }); c.continue(); };
    req.onerror = () => rej(req.error);
  });
  return out;
}
// Every text this browser keeps: each page, its earlier saves and draft, saved sections, the site footer, this tab's
// undo steps. null when either storage cannot be read, so nothing is removed on a guess.
function keptTexts() {
  try {
    const all = [];
    for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) all.push(s.getItem(s.key(i)) ?? '');
    return all;
  } catch { return null; }
}
// The pictures of list no kept text names and no save is writing now: { hs, bytes }; null when the texts cannot be read.
function unusedOf(list) {
  const kept = keptTexts();
  if (!kept) return null;
  const hs = unusedHashes(list.map((p) => p.h), kept).filter((h) => !pending.has(h)), drop = new Set(hs);
  return { hs, bytes: list.reduce((n, p) => n + (drop.has(p.h) ? p.bytes : 0), 0) };
}

// The developer menu's Picture storage row (after Check Page) and its panel. The open page is left as it is: a picture
// it holds that is removed here is written again on its next save.
export function bindPictureStorage(menu) {
  const toggle = document.getElementById('dev-toggle');
  const item = document.createElement('button');
  item.className = 'btn'; item.id = 'picture-storage-open'; item.textContent = 'Picture storage';
  menu?.insertBefore(item, (menu.querySelector('#page-check-open') || menu.querySelector('#shortcuts-open'))?.nextSibling || null);
  const panel = document.createElement('div');
  panel.className = 'page-check'; panel.id = 'picture-storage'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Picture storage');
  panel.innerHTML = '<div class="page-check-head"><h2>Picture storage</h2><button type="button" class="page-check-close" aria-label="Close Picture storage">×</button></div><p class="page-check-count picture-storage-said" role="status" aria-live="polite"></p><p class="page-check-count picture-storage-unused"></p><p class="page-check-count"><button type="button" class="btn picture-storage-remove" disabled>Remove unused pictures</button></p>';
  document.body.append(panel);
  const said = panel.querySelector('.picture-storage-said'), unusedLine = panel.querySelector('.picture-storage-unused'), remove = panel.querySelector('.picture-storage-remove');
  let list = [], opener = null;
  async function refresh(freed = '') {
    said.textContent = freed || 'Counting pictures…'; unusedLine.textContent = ''; remove.disabled = true;
    let estimate = null;
    try { list = await pictureList(); } catch { said.textContent = `${freed}This browser's picture store cannot be read.`; return; }
    try { estimate = await navigator.storage?.estimate?.(); } catch { /* the browser says nothing */ }
    const total = list.reduce((n, p) => n + p.bytes, 0), unused = unusedOf(list);
    said.textContent = `${freed}${storageWords(list.length, total, estimate)}.`;
    unusedLine.textContent = !unused ? 'The saved pages cannot be read, so no picture can be removed.'
      : unused.hs.length ? `${pictureWords(unused.hs.length, unused.bytes)} no kept page uses.` : 'Every picture is used by a kept page.';
    remove.disabled = !unused?.hs.length;
  }
  async function removeUnused() {
    let unused = unusedOf(list);
    if (!unused?.hs.length || !window.confirm(`Remove ${pictureWords(unused.hs.length, unused.bytes)} no kept page uses? This cannot be undone.`)) return;
    unused = unusedOf(list); // read again: a save may have kept a page while the question was open
    if (!unused?.hs.length) { refresh(); return; }
    try {
      const tx = (await open()).transaction(STORE, 'readwrite'), os = tx.objectStore(STORE);
      for (const h of unused.hs) { os.delete(h); stored.delete(h); }
      await done(tx);
    } catch { refresh('Nothing was removed: the picture store said no. '); return; }
    refresh(`Removed ${unused.hs.length === 1 ? '1 picture' : `${unused.hs.length} pictures`}, ${sizeWords(unused.bytes)} freed. `);
  }
  function openPanel() {
    if (!menu.hidden) { menu.hidden = true; toggle?.setAttribute('aria-expanded', 'false'); }
    opener = document.activeElement;
    panel.hidden = false;
    panel.querySelector('.page-check-close').focus();
    refresh();
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    (opener?.isConnected && opener !== document.body ? opener : toggle)?.focus({ preventScroll: true });
  }
  item.addEventListener('click', openPanel);
  remove.addEventListener('click', removeUnused);
  panel.querySelector('.page-check-close').addEventListener('click', close);
  panel.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
  return { open: openPanel, close };
}
