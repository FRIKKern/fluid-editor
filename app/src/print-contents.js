// Print Site's contents sheet (ours, not read on the oracle): before the pages, the site's title, the date and a numbered
// list of the pages printed, in the Pages menu's order, each a link to its part (#print-1, #print-2, …) so a PDF saved
// from the print dialog can be navigated, with up to three of its first headings from its shown Text and Markdown blocks
// under it, and its address when Export Site keeps one (export-sitemap.js). Black on white, in the site's fonts. A
// 'Contents page' tick beside the Print Site button turns it off for the next print, kept in this browser.
import { escapeHtml } from './render.js';
import { markdownHtml } from './markdown.js';

const CONTENTS_KEY = 'fluid-editor:print-contents:v1';
const HEADS = 3;

// The sheet breaks onto a sheet of its own after itself; the pages already start their own (PRINT_CSS, print-site.js).
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 8%; color: #000; background: #fff; }\n'
  + '.fe-print-contents h1 { margin: 0 0 4px; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 28px; font-size: 14px; color: #000; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; font-size: 18px; line-height: 1.4; }\n'
  + '.fe-print-contents li { margin: 0 0 14px; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.4em; list-style: none; font-size: 14px; }\n'
  + '.fe-print-contents-url { display: block; font-size: 12px; color: #000; }';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A page's first headings, in block order, from its shown sections' Text and Markdown blocks.
function headsOf(m) {
  const heads = [];
  for (const s of m.sections || []) {
    if (s.hidden) continue;
    for (const b of s.blocks || []) {
      const html = b.type === 'text' ? b.html || '' : b.type === 'markdown' ? markdownHtml(b.text || '') : '';
      for (const [, , inner] of html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
        const t = plain(inner);
        if (t) heads.push(t);
        if (heads.length === HEADS) return heads;
      }
    }
  }
  return heads;
}

// One entry per page model: its title, the id its part carries in the print, its first headings, and with an address
// (no trailing slash) and the pages' file names its full address as url.
export function contentsEntries(models, { address = '', names = [] } = {}) {
  return models.map((m, i) => ({
    title: m.title || 'Page',
    id: `print-${i + 1}`,
    heads: headsOf(m),
    ...(address && names[i] ? { url: `${address}/${names[i].replace(/(^|\/)index\.html$/, '$1')}` } : {}),
  }));
}

// The sheet. site: the open page's model (its header's title). date: when it prints.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const when = date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const items = entries.map((e) => `<li><a href="#${e.id}">${escapeHtml(e.title)}</a>${e.url ? `<span class="fe-print-contents-url">${escapeHtml(e.url)}</span>` : ''}${e.heads.length ? `<ul>${e.heads.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : ''}</li>`).join('\n');
  return `<nav class="fe-print-contents" aria-label="Contents">\n<h1>${escapeHtml(site.header?.title || 'Site')}</h1>\n<p class="fe-print-contents-date">${escapeHtml(when)}</p>\n<ol>\n${items}\n</ol>\n</nav>`;
}

// The 'Contents page' tick after the Print Site button, on unless turned off here. Gives a reader of its state.
export function bindContentsTick(button = document.getElementById('print-site')) {
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Print Site starts with a contents page listing every page it prints';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'print-contents';
  try { box.checked = localStorage.getItem(CONTENTS_KEY) !== '0'; } catch { box.checked = true; }
  box.addEventListener('change', () => { try { if (box.checked) localStorage.removeItem(CONTENTS_KEY); else localStorage.setItem(CONTENTS_KEY, '0'); } catch {} });
  label.append(box, ' Contents page');
  button.after(label);
  return () => box.checked;
}
