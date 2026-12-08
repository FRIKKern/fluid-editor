// A printed published page is paper with no screen controls (ours, not read on the oracle). PRINT_HIDE names what
// printing leaves out: the docked audio bar and its bottom room (audio-dock.js), a video's corner player (video-mini.js),
// the Cookie Banner and its panel, the Promotional Pop-up, the Mobile Information Bar, the Announcement Bar's arrows and
// Pause and every message but its first (announcement-rotate.js), a chart's Average, Sort bars and Trend switches
// (chart-tools.js) and its table's Download CSV row, a table's Filter box and Copy button, code Copy and Download buttons,
// and a text link's new-tab arrow. A text link or a Button that leads to another site or to a file prints its address
// after its words in small type: 'Menu (bakery.example/menu.pdf)'. CSS cannot cut 'https://' or a trailing slash from
// an address, so the page's markup carries the address to print (printHrefs, run by newTabLinks with fileLinks), and the
// print rule writes it. Links to this page's sections or this site's pages, mailto:, tel:, event: and copy: links print
// as words only. printHideCss() and printLinkCss() are two lines of site.css's print block (check-search.mjs holds
// them equal); print emulation fires no beforeprint, so it is CSS alone.
import { fileKindOf } from './file-links.js';
import { htmlAttrs, htmlTags, selfCloses } from './html-tags.js';
import { decodeHtmlAttribute } from './html-attribute-entities.js';

export const PRINT_HIDE = ['.fe-audio-dock', '.fe-audio-dock-room', '.fe-video-dock', '.fe-cookie-ui', '.fe-promo', '.fe-info-ui',
  '.fe-announcement-turn', '.fe-announcement-track > .fe-announcement-words:not(:first-child)', '.fe-chart-tools',
  '.fe-chart-data-tools', '.table-filter', '.table-filter-count', '.table-copy-button', '.code-tools', '.code-copy-button',
  '.code-download-button', '.fe-new-tab-arrow'];

export const printHideCss = () => `${PRINT_HIDE.join(', ')} { display: none !important; } .fe-announcement-track > .fe-announcement-words:first-child { display: block !important; animation: none; }`;

export const printLinkCss = () => 'a[data-print-href]::after { content: " (" attr(data-print-href) ")"; font-size: .75em; font-weight: 400; letter-spacing: normal; text-transform: none; overflow-wrap: anywhere; }';

// The address a link prints, or '' for none. Another site: 'https://bakery.example/menu/' prints 'bakery.example/menu'.
// A file on this site prints its path; a section, a page of this site and other schemes print nothing.
export function printHref(href) {
  const h = String(href ?? '').trim();
  if (/^(?:https?:)?\/\/[^/]/i.test(h)) return h.replace(/^(?:https?:)?\/\//i, '').replace(/\/$/, '');
  if (/^(?:[a-z][\w+.-]*:|#)/i.test(h)) return '';
  return fileKindOf(h) ? h : '';
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function decodePrintEntities(text) {
  return text.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (all, dec, hex, name) => {
    if (name) return Object.hasOwn(ENTITIES, name.toLowerCase()) ? ENTITIES[name.toLowerCase()] : all;
    const n = dec ? Number(dec) : parseInt(hex, 16);
    return n > 0 && n <= 0x10ffff && (n < 0xd800 || n > 0xdfff) ? String.fromCodePoint(n) : '�';
  });
}
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/\r/g, '&#13;');

// Marks each rendered text link and Button with data-print-href, reusing the href's quotes when present.
export function printHrefs(input) {
  const html = String(input ?? '');
  let out = '', from = 0;
  for (const { name, text, attrs: fields, at } of htmlTags(html)) {
    if (name !== 'a') continue;
    const attrs = htmlAttrs(fields);
    const cls = attrs.get('class');
    if ((cls && !decodeHtmlAttribute(cls.value).split(/[\t\n\f\r ]+/).includes('sqs-block-button-element')) || attrs.has('data-print-href')) continue;
    const href = attrs.get('href');
    const to = href ? printHref(decodeHtmlAttribute(href.value)) : '';
    if (!to) continue;
    const quote = href.quote ?? '"', end = selfCloses(fields) ? -2 : -1;
    out += html.slice(from, at) + text.slice(0, end) + ` data-print-href=${quote}${attr(to)}${quote}` + text.slice(end);
    from = at + text.length;
  }
  return out + html.slice(from);
}
