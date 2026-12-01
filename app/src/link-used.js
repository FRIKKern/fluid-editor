// The link editor's 'Used on this site' group, after the page list: the web, email and phone addresses the site's
// buttons, text links, images and menus already link to, most used first, at most eight, without the one being edited.
// An address the link guards refuse (safeUrl) never shows. Ours, not read on the oracle.
import { safeUrl } from './markdown.js';

export const USED_GROUP = 'Used on this site';
const MAX = 8;
const OUTSIDE = /^(?:https?:\/\/|mailto:|tel:|sms:)/i;
const A_HREF = /<a\b(?:"[^"]*"|'[^']*'|[^"'>])*?\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;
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
    if (typeof x === 'string') { if (x.includes('<a')) for (const m of x.matchAll(A_HREF)) take(unescape(m[1] ?? m[2] ?? m[3])); return; }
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
