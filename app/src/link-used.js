// The link editor's 'Used on this site' group, after the page list: the web, email and phone addresses the site's
// buttons, text links, images and menus already link to, most used first, at most eight, without the one being edited.
// An address the link guards refuse (safeUrl) never shows. Ours, not read on the oracle.
import { safeUrl } from './markdown.js';

export const USED_GROUP = 'Used on this site';
const MAX = 8;
const OUTSIDE = /^(?:https?:\/\/|mailto:|tel:|sms:)/i;
// An <a href> in rich text, as /<a\b(?:"[^"]*"|'[^']*'|[^"'>])*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi
// matched it. That one pattern walked from every <a to the tag's end, so a text of 20,000 '<a ' without a '>' took
// about a second, and time grew with the square of the length. The walk is the same from any point it passes through,
// so where it leads (the first href, or none) is kept per point and each point is walked once.
const A_START = /<a\b/gi;
const HREF_AT = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/iy;
function anchorHrefs(s) {
  const out = [], n = s.length, lead = new Int32Array(n + 1), path = []; // lead: 0 unknown, -1 no href, else href point + 1
  const leadFrom = (p) => {
    let r;
    for (path.length = 0; ; ) {
      if (lead[p]) { r = lead[p]; break; }
      HREF_AT.lastIndex = p;
      if (HREF_AT.test(s)) { r = p + 1; break; }
      path.push(p);
      const c = s.charCodeAt(p);
      if (p >= n || c === 62) { r = -1; break; }
      if (c === 34 || c === 39) { const q = s.indexOf(c === 34 ? '"' : "'", p + 1); if (q < 0) { r = -1; break; } p = q + 1; } else p++;
    }
    for (const at of path) lead[at] = r;
    return r;
  };
  const start = new RegExp(A_START);
  for (let m; (m = start.exec(s)); ) {
    const r = leadFrom(m.index + 2);
    if (r < 0) continue;
    HREF_AT.lastIndex = r - 1;
    const h = HREF_AT.exec(s);
    out.push(h);
    start.lastIndex = HREF_AT.lastIndex;
  }
  return out;
}
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// pages: the site's page models (or { sections }), walked whole: an href field, or an <a href> inside stored rich text.
export function usedLinks(pages, exclude = '') {
  const count = new Map();
  const take = (raw) => {
    const v = String(raw ?? '').trim();
    if (!v || !OUTSIDE.test(v) || !safeUrl(v)) return;
    count.set(v, (count.get(v) || 0) + 1);
  };
  const walk = (x) => {
    if (typeof x === 'string') { if (x.includes('<a')) for (const m of anchorHrefs(x)) take(unescape(m[1] ?? m[2] ?? m[3])); return; }
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { for (const v of x) walk(v); return; }
    for (const [k, v] of Object.entries(x)) { if (k === 'href' && typeof v === 'string') take(v); else walk(v); }
  };
  for (const p of pages || []) walk(p);
  count.delete(String(exclude ?? '').trim());
  // Most used first; a tie keeps the order the site first shows them in (Map keeps insertion order, sort is stable).
  const list = [...count].sort((a, b) => b[1] - a[1]).slice(0, MAX);
  return { name: USED_GROUP, pages: list.map(([href, n]) => ({ label: href, href, note: `${n} ${n === 1 ? 'link' : 'links'}` })) };
}
