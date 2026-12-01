// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, one sheet with the site's
// title, the date and a numbered list of the pages printed, each with up to three of its first headings (from its Text
// and Markdown blocks, hidden sections out) indented under it and its address when Export Site has one. Each entry links
// to its page's part (#print-1), so a PDF saved from the print dialog can be navigated. Black on white, in the site's fonts.
import { visibleSections } from './section-hide.js';
import { markdownHtml } from './markdown.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] !== '#' ? ENT[e.toLowerCase()] ?? m
  : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))))).replace(/\s+/g, ' ').trim();

// Reading order in a section: desktop row first, then column (as Export Markdown reads it).
const at = (b) => b.layout?.desktop?.area || [0, 0];
const order = (x, y) => at(x)[0] - at(y)[0] || at(x)[1] - at(y)[1];
const headsOf = (b) => {
  const html = b.type === 'text' ? b.html || '' : b.type === 'markdown' ? markdownHtml(b.text || '') : '';
  return [...html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => plain(m[1])).filter(Boolean);
};

// One entry per page model, in order: { title, id, heads } with id the page part's anchor and up to three headings.
export function contentsEntries(models) {
  return models.map((m, i) => ({
    title: m.title || 'Page',
    id: `print-${i + 1}`,
    heads: visibleSections(m).sections.flatMap((s) => [...(s.blocks || [])].sort(order).flatMap(headsOf)).slice(0, 3),
  }));
}

// The sheet. site: { title } of the site; an entry's url, when given, is printed under its title. date: a Date, or the
// words to print.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const when = typeof date === 'string' ? date : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const items = entries.map((e) => `<li><a href="#${esc(e.id)}">${esc(e.title)}</a>`
    + (e.url ? `<span class="fe-print-contents-url">${esc(e.url)}</span>` : '')
    + (e.heads.length ? `<ul>${e.heads.map((h) => `<li><a href="#${esc(e.id)}">${esc(h)}</a></li>`).join('')}</ul>` : '')
    + '</li>').join('\n');
  return `<section class="fe-print-contents" aria-label="Contents">
<h1 class="fe-print-contents-title">${esc(site.title || 'Site')}</h1>
<p class="fe-print-contents-date">${esc(when)}</p>
<ol>
${items}
</ol>
</section>`;
}

// The sheet stands alone: it breaks after itself, and the site's colours give way to black on white.
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 4%; color: #000; background: #fff; }\n'
  + '.fe-print-contents * { color: #000 !important; background: transparent !important; }\n'
  + '.fe-print-contents-title { margin: 0 0 6px; font-size: 32px; line-height: 1.2; }\n'
  + '.fe-print-contents-date { margin: 0 0 32px; font-size: 14px; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; font-size: 18px; line-height: 1.4; }\n'
  + '.fe-print-contents ol > li { margin: 0 0 14px; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.2em; list-style: none; font-size: 14px; }\n'
  + '.fe-print-contents a { text-decoration: none; }\n'
  + '.fe-print-contents-url { display: block; font-size: 12px; }';
