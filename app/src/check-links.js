// Check Page's links that lead nowhere (ours, not read on the oracle): a '#name' that no section Anchor Link, heading id
// or block on this page has; a site address ('/shop') that names no page in the Pages menu, made pages counted; a mailto:
// with no address or none with an @; a tel: or sms: with fewer than 3 digits. Outside addresses are not fetched and not listed.
import { pageRoutes } from './page-list.js';
import { parseMail } from './link-kinds.js';
import { HTML_PARTS, htmlAttribute } from './html-attributes.js';

const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// The built-ins pageLinkIssues leans on, read once here from their own data properties. Its fast path stands for
// Array.prototype.includes, so it is taken only while that is still the function read here; if any of these could not
// be read, it is never taken. Nothing else at run time is read off a built-in that could have been replaced.
const GLOBAL = globalThis;
const OBJECT_D = Object.getOwnPropertyDescriptor(GLOBAL, 'Object'), GOPD0 = Object.getOwnPropertyDescriptor, HAS0 = Object.hasOwn; // the first reads
const OBJECT = OBJECT_D && HAS0(OBJECT_D, 'value') && typeof OBJECT_D.value === 'function' ? OBJECT_D.value : null;
const ownValue = (o, k) => { const d = GOPD0(o, k); return d && HAS0(d, 'value') ? d.value : undefined; };
const GOPD = OBJECT && ownValue(OBJECT, 'getOwnPropertyDescriptor');
const HAS_OWN = OBJECT && ownValue(OBJECT, 'hasOwn');
const PROTO_OF = OBJECT && ownValue(OBJECT, 'getPrototypeOf');
const CREATE = OBJECT && ownValue(OBJECT, 'create');
const KEYS = OBJECT && ownValue(OBJECT, 'getOwnPropertyNames');
const READY = GOPD === GOPD0 && HAS_OWN === HAS0 && typeof GOPD === 'function' && typeof HAS_OWN === 'function' && typeof PROTO_OF === 'function' && typeof CREATE === 'function' && typeof KEYS === 'function';
const ARRAY_PROTO = READY ? PROTO_OF([]) : null;
const OBJECT_PROTO = ARRAY_PROTO && PROTO_OF(ARRAY_PROTO);
// Array.prototype.includes, only when its source reads as the engine's own ('function includes() { [native code] }',
// spaces aside): one swapped in before this file loaded keeps the fast path off.
const REFLECT = ownValue(GLOBAL, 'Reflect'), APPLY = REFLECT && ownValue(REFLECT, 'apply');
const FN_SOURCE = READY && ownValue(PROTO_OF(GOPD), 'toString');
const native = (f) => {
  if (typeof f !== 'function' || typeof APPLY !== 'function' || typeof FN_SOURCE !== 'function') return false;
  const src = APPLY(FN_SOURCE, f, []);
  let bare = '';
  for (let i = 0; i < src.length; i++) if (!(src[i] === ' ' || src[i] === '\n' || src[i] === '\t' || src[i] === '\r')) bare += src[i];
  return bare === 'functionincludes(){[nativecode]}';
};
const INCLUDES = ARRAY_PROTO ? (() => { const d = GOPD(ARRAY_PROTO, 'includes'); return d && HAS_OWN(d, 'value') && native(d.value) ? d.value : null; })() : null;
// A key made only of digits, as an array index is ('0' to '4294967294'); longer ones are counted too, to be safe.
const digits = (k) => { if (!k.length) return false; for (let i = 0; i < k.length; i++) if (!(k[i] >= '0' && k[i] <= '9')) return false; return true; };
const hasIndex = (o) => { const ks = KEYS(o); for (let i = 0; i < ks.length; i++) if (digits(ks[i])) return true; return false; };
const plainProtos = () => !!INCLUDES && !!OBJECT_PROTO && PROTO_OF(ARRAY_PROTO) === OBJECT_PROTO && PROTO_OF(OBJECT_PROTO) === null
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
// Object.prototype), the table answers; otherwise the list's includes is asked, as linkIssues asks it. pages is read as
// linkIssues reads it, per link.
export function pageLinkIssues(model, pages = []) {
  const anchors = anchorsOf(model);
  let table = null;
  if (plainProtos()) {
    table = CREATE(null);
    for (let i = 0; i < anchors.length; i++) { const a = anchors[i]; if (typeof a === 'string') table[a] = true; }
  }
  const has = (id) => (table && typeof id === 'string' && sameIncludes() && plainProtos() ? id in table : anchors.includes(id));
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
