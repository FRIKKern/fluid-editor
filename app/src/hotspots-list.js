// An Image's hotspot notes as a numbered list under the picture (ours). Each point with a title or words writes its title,
// words and link as one item, numbered as its point is; a point with neither is left out, and a picture with none writes
// no list. On screen the list is visually hidden (.fe-sr): screen readers reach it after the picture as 'Hotspots', and the
// published Search Field reads its words; a match there opens the point's card (image-hotspots.js bindImageHotspots, by
// the item's data-hot-card). Printed, the list shows and the cards are left out (HOT_LIST_CSS, in site.css's print block).
// Export Markdown writes the same items under the picture (export-markdown.js).
//
//   ol.fe-hot-list.fe-sr[aria-label=Hotspots]
//     li[value=n][data-hot-card=<card id>]  <b>title</b> <span>text</span> <a tabindex=-1>Learn more</a>
import { safeUrl } from './markdown.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The points that say something, each { n, title, text, href } with only the parts it has; a link safeUrl refuses is ''.
// Static previews also need the card's action when it is the only content.
export function hotListItems(hotspots, includeLinkOnly = false) {
  const out = [];
  (Array.isArray(hotspots) ? hotspots : []).forEach((h, i) => {
    if (!h) return;
    const item = { n: i + 1 };
    if (h.title != null) item.title = String(h.title);
    if (h.text != null) item.text = String(h.text);
    if (h.href != null) item.href = h.href && safeUrl(String(h.href)) ? String(h.href) : '';
    if (item.title?.trim() || item.text?.trim() || (includeLinkOnly && item.href)) out.push(item);
  });
  return out;
}

// The list under the picture (render.js), where hotspotsHtml draws the points: none on a linked or Lightbox picture.
// Its links leave the Tab order: the cards' links are the ones a keyboard reaches.
export function hotListHtml(b, safe) {
  const items = hotListItems(b?.hotspots);
  if (!items.length || b.lightbox || safe(b.href)) return '';
  return `<ol class="fe-hot-list fe-sr" aria-label="Hotspots">${items.map((it) => {
    const href = it.href && safe(it.href);
    return `<li value="${it.n}" data-hot-card="fe-hot-${esc(b.id)}-${it.n - 1}">${it.title ? `<b>${esc(it.title)}</b> ` : ''}${it.text ? `<span>${esc(it.text)}</span> ` : ''}${href ? `<a href="${esc(href)}" tabindex="-1">Learn more</a>` : ''}</li>`;
  }).join('')}</ol>`;
}

// The print rule, one line in site.css's @media print block (check-search.mjs holds them equal).
export const HOT_LIST_CSS = '.fe-hot-list { position: static; width: auto; height: auto; overflow: visible; clip-path: none; white-space: normal; margin: 8px 0 0; padding-left: 1.5em; } .fe-hot-card { display: none !important; }';

// The same items as Markdown, under the picture (export-markdown.js); esc and url are that file's.
export const hotListMarkdown = (b, esc, url) => (b.lightbox || b.href ? [] : hotListItems(b.hotspots)).map((it) => {
  const words = [it.title ? `**${esc(it.title)}**` : '', it.text ? esc(it.text).replace(/\n+/g, ' ') : '', it.href ? `[Learn more](${url(it.href)})` : ''].filter(Boolean).join(' ');
  return `${it.n}. ${words}`;
}).join('\n');
