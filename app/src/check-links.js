// Check Page's links that lead nowhere (ours, not read on the oracle): a '#name' that no section Anchor Link, heading id
// or block on this page has; a site address ('/shop') that names no page in the Pages menu, made pages counted; a mailto:
// with no address or none with an @; a tel: or sms: with fewer than 3 digits. Outside addresses are not fetched and not listed.
import { pageRoutes } from './page-list.js';
import { parseMail } from './link-kinds.js';
import { HTML_PARTS, htmlAttribute } from './html-attributes.js';

const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// The built-ins pageLinkIssues leans on, read once here from their own data properties (globalThis saved as GLOBAL).
// Its fast path stands for Array.prototype.includes, so it is taken only while that is still the function read here,
// and that function is the engine's own Array includes. If any read here throws or comes back odd, the fast path is
// never taken and every '#' link is asked of the list, as linkIssues asks it.
// What this cannot see: a helper read here (Object.getOwnPropertyDescriptor, Object.hasOwn, Object.getPrototypeOf,
// Object.getOwnPropertyNames, Reflect.apply, Function.prototype.toString) swapped before this file loaded for one that
// lies, or an includes swapped in before then whose toString is made to read as the engine's own. A Proxy plays no part:
// the list is a plain array made by anchorsOf and never handed out.
const GLOBAL = globalThis;
let GOPD = null, HAS_OWN = null, PROTO_OF = null, CREATE = null, KEYS = null, ARRAY_PROTO = null, OBJECT_PROTO = null, INCLUDES = null;
try {
  const OBJECT_D = Object.getOwnPropertyDescriptor(GLOBAL, 'Object'), GOPD0 = Object.getOwnPropertyDescriptor, HAS0 = Object.hasOwn; // the first reads
  const OBJECT = OBJECT_D && HAS0(OBJECT_D, 'value') && typeof OBJECT_D.value === 'function' ? OBJECT_D.value : null;
  const ownValue = (o, k) => { const d = o == null ? undefined : GOPD0(o, k); return d && HAS0(d, 'value') ? d.value : undefined; };
  const gopd = OBJECT && ownValue(OBJECT, 'getOwnPropertyDescriptor'), hasOwn = OBJECT && ownValue(OBJECT, 'hasOwn');
  const protoOf = OBJECT && ownValue(OBJECT, 'getPrototypeOf'), create = OBJECT && ownValue(OBJECT, 'create'), keys = OBJECT && ownValue(OBJECT, 'getOwnPropertyNames');
  if (gopd === GOPD0 && hasOwn === HAS0 && typeof gopd === 'function' && typeof hasOwn === 'function' && typeof protoOf === 'function'
    && typeof create === 'function' && typeof keys === 'function') {
    const arrayProto = protoOf([]), objectProto = protoOf(arrayProto);
    // The engine's own Array includes: its source reads 'function includes() { [native code] }' (spaces aside), and it
    // is not String.prototype.includes or the typed arrays' includes, whose sources read the same.
    const apply = ownValue(ownValue(GLOBAL, 'Reflect'), 'apply'), source = ownValue(protoOf(gopd), 'toString');
    const u8 = ownValue(GLOBAL, 'Uint8Array'), typed = typeof u8 === 'function' ? protoOf(ownValue(u8, 'prototype')) : null;
    const strIncludes = ownValue(ownValue(ownValue(GLOBAL, 'String'), 'prototype'), 'includes'), typedIncludes = ownValue(typed, 'includes');
    const native = (f) => {
      if (typeof f !== 'function' || typeof apply !== 'function' || typeof source !== 'function' || f === strIncludes || f === typedIncludes) return false;
      const src = apply(source, f, []);
      if (typeof src !== 'string') return false;
      let bare = '';
      for (let i = 0; i < src.length; i++) if (!(src[i] === ' ' || src[i] === '\n' || src[i] === '\t' || src[i] === '\r')) bare += src[i];
      return bare === 'functionincludes(){[nativecode]}';
    };
    const d = gopd(arrayProto, 'includes'), includes = d && hasOwn(d, 'value') && native(d.value) ? d.value : null;
    if (includes && objectProto) {
      GOPD = gopd; HAS_OWN = hasOwn; PROTO_OF = protoOf; CREATE = create; KEYS = keys;
      ARRAY_PROTO = arrayProto; OBJECT_PROTO = objectProto; INCLUDES = includes;
    }
  }
} catch { INCLUDES = null; }
// A key made only of digits, as an array index is ('0' to '4294967294'); longer ones are counted too, to be safe.
const digits = (k) => { if (!k.length) return false; for (let i = 0; i < k.length; i++) if (!(k[i] >= '0' && k[i] <= '9')) return false; return true; };
const hasIndex = (o) => { const ks = KEYS(o); for (let i = 0; i < ks.length; i++) if (digits(ks[i])) return true; return false; };
const plainProtos = () => !!INCLUDES && PROTO_OF(ARRAY_PROTO) === OBJECT_PROTO && PROTO_OF(OBJECT_PROTO) === null
  && !hasIndex(ARRAY_PROTO) && !hasIndex(OBJECT_PROTO);
const sameIncludes = () => { const d = GOPD(ARRAY_PROTO, 'includes'); return !!d && HAS_OWN(d, 'value') && d.value === INCLUDES; };

// What a '#' on this page can land on: the sections' Anchor Links, every id="" in a block's words, the blocks' ids.
export function anchorsOf(model) {
  const out = new Set();
  for (const s of model?.sections || []) {
    if (s.anchor) out.add(String(s.anchor));
    for (const b of (s.blocks || []).flatMap((x) => [x, ...(x.children || [])])) {
      if (b.id) { out.add(String(b.id)); out.add(`block-${b.id}`); }
      for (const [, tag] of String(b.html ?? '').concat(' ', b.textHtml ?? '').matchAll(HTML_PARTS)) {
        const id = tag && /^<[a-z]/i.test(tag) && htmlAttribute(tag, 'id');
        if (id) out.add(id);
      }
    }
  }
  return [...out];
}

// The names of the site's pages as '/name' addresses: the Pages menu's, then those made in this browser.
export const pageNames = (store) => pageRoutes(store).map((p) => p.slug);

// The row's words for a link that leads nowhere, or null.
export function linkIssues(href, { anchors = [], pages = [] } = {}) {
  return issuesOf(href, (id) => anchors.includes(id), pages);
}

// linkIssues for every link on the model's page, for Check Page (page-check.js): the anchors are read once, as
// anchorsOf(model), and a '#name' is looked up in a table of them, not searched for in the whole list per link, so a big
// page's links take time with their count, not with it times the page's anchors (40,000 Buttons to '#' names took about
// 2.5 s). The list never leaves this function and holds only strings, so only Array.prototype.includes could tell the
// two apart: while it is the one this file read (and nothing has put a numbered key on Array.prototype or
// Object.prototype), the table answers. Otherwise the list's includes is asked, as linkIssues asks it, and from then on
// always: a swapped includes may have changed the list, or given it an includes of its own, and put the old one back.
// pages is read as linkIssues reads it, per link. anchorsOf runs as main's did, with whatever Set is there, at the
// point pageIssues ran it; the table is made from the list it gives, its strings only, as no other value equals a name.
export function pageLinkIssues(model, pages = []) {
  const anchors = anchorsOf(model);
  let table = null;
  if (plainProtos()) {
    table = CREATE(null);
    for (let i = 0; i < anchors.length; i++) { const a = anchors[i]; if (typeof a === 'string') table[a] = true; }
  }
  const has = (id) => {
    if (table && typeof id === 'string' && sameIncludes() && plainProtos()) return id in table;
    table = null; // once the list is asked, it is asked every time after
    return anchors.includes(id);
  };
  return (href) => issuesOf(href, has, pages);
}

function issuesOf(href, has, pages) {
  const h = String(href ?? '').trim();
  if (!h) return null; // 'Link with no address' is Check Page's own row
  if (h.startsWith('#')) {
    const id = decode(h.slice(1));
    return !id || has(id) ? null : `Link to #${id}, which is not on this page`;
  }
  if (/^mailto:/i.test(h)) {
    const to = parseMail(h.split('#', 1)[0]).to.trim();
    if (!to) return 'Email link with no address';
    return to.split(',').every((a) => /^[^@\s]+@[^@\s]+$/.test(a.trim())) ? null : 'Email link that is not an address';
  }
  const phone = /^(?:tel|sms):([^;?#]*)/i.exec(h);
  if (phone) return (decode(phone[1]).match(/\d/g) || []).length < 3 ? 'Phone link with no number' : null;
  const m = /^\/([a-z0-9-]*)\/?(?=[?#]|$)/i.exec(h); // '/about', as page.html maps it; '/s/menu.pdf' is not read
  if (!m) return null; // an outside address, or one this check does not read
  const name = m[1].toLowerCase();
  return !name || pages.some((p) => String(p).toLowerCase() === name) ? null : `Link to /${m[1]}, which is not a page of this site`;
}
