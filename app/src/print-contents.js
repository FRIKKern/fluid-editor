// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, one sheet with the site's
// title, the date and a numbered list of the pages in the Pages menu's order, each a link to its part of the print (so a
// PDF saved from the dialog can be navigated), with up to three of its first headings from its Text and Markdown blocks
// under it and, when the site has an address (Export Site's, export-sitemap.js), the page's address. Hidden sections
// stay out (section-hide.js). The sheet is black on white in the site's fonts and breaks onto a new sheet after itself.
import { markdownHtml } from './markdown.js';
import { visibleSections } from './section-hide.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (_, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A block's headings (h1–h4) as words, in order: a Text block's html, a Markdown block's text as it draws.
const headsOf = (b) => {
  const html = b.type === 'text' ? b.html || '' : b.type === 'markdown' ? markdownHtml(b.text || '') : '';
  return [...html.matchAll(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => plain(m[2])).filter(Boolean);
};

// One entry per page model: its title, the id its printed part carries (print-1, print-2, …) and up to three of its first
// headings. With `base` (the site's address, no trailing slash) and the pages' file names, each also gets its address.
export function contentsEntries(models, base = '', names = []) {
  return models.map((m, i) => {
    const heads = (visibleSections(m).sections || []).flatMap((s) => (s.blocks || []).flatMap(headsOf)).slice(0, 3);
    const entry = { title: m.title || 'Page', id: `print-${i + 1}`, heads };
    if (base && names[i]) entry.address = `${base}/${names[i].replace(/(^|\/)index\.html$/, '$1')}`;
    return entry;
  });
}

// The sheet: site { title, lang } and the date it was printed.
export function contentsHtml(entries, site = {}, date = new Date()) {
  let when = '';
  try { when = date.toLocaleDateString(site.lang || undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch { when = date.toDateString(); }
  const items = entries.map((e) => `<li><a href="#${esc(e.id)}">${esc(e.title)}</a>`
    + (e.address ? `<div class="fe-print-contents-address">${esc(e.address)}</div>` : '')
    + (e.heads.length ? `<ul>${e.heads.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : '')
    + '</li>').join('\n');
  return `<section class="fe-print-contents">
<h1>${esc(site.title || 'Site')}</h1>
<p class="fe-print-contents-date">${esc(when)}</p>
<h2>Contents</h2>
<ol>
${items}
</ol>
</section>`;
}

export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 24px 4%; color: #000; background: #fff; }\n'
  + '.fe-print-contents * { color: #000; background: none; }\n'
  + '.fe-print-contents h1 { margin: 0 0 4px; font-size: 32px; line-height: 1.2; }\n'
  + '.fe-print-contents h2 { margin: 24px 0 8px; font-size: 20px; }\n'
  + '.fe-print-contents-date, .fe-print-contents-address { margin: 0; font-size: 13px; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; font-size: 16px; line-height: 1.5; }\n'
  + '.fe-print-contents ol > li { margin-bottom: 10px; }\n'
  + '.fe-print-contents a { text-decoration: none; font-weight: 600; }\n'
  + '.fe-print-contents ul { margin: 2px 0 0; padding-left: 1.4em; list-style: none; font-size: 14px; }';
