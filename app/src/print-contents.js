// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, one sheet with the site's
// title, the date and a numbered list of the pages printed, in the Pages menu's order. Each entry links to its page's
// part of the print (#print-1), so a PDF saved from the print dialog can be navigated, and lists up to three of the
// page's first headings, from its shown Text and Markdown blocks. With Export Site's address (export-sitemap.js) each
// entry also names its page's address. The sheet takes the site's fonts, black on white, and breaks after itself.
import { escapeHtml } from './render.js';
import { markdownHtml } from './markdown.js';

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
const words = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A block's headings, in order: a Text block's <h1>–<h6>, a Markdown block's # lines.
const blockHeads = (b) => {
  const html = b.type === 'text' ? String(b.html || '') : b.type === 'markdown' ? markdownHtml(b.text || '') : '';
  return [...html.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => words(m[1])).filter(Boolean);
};

// One entry per page model: { title, id (the page's part, print-1 on), heads (its first three headings, hidden sections
// left out) }.
export function contentsEntries(models) {
  return models.map((m, i) => ({
    title: m.title || 'Page',
    id: `print-${i + 1}`,
    heads: (m.sections || []).filter((s) => !s.hidden).flatMap((s) => (s.blocks || []).flatMap(blockHeads)).slice(0, 3),
  }));
}

// The sheet for entries (an entry's url, when given, is printed under its title). site: { title, lang }. date: a Date,
// or the words to print for it.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const long = { year: 'numeric', month: 'long', day: 'numeric' };
  let day = date;
  if (typeof date !== 'string') try { day = date.toLocaleDateString(site.lang, long); } catch { day = date.toLocaleDateString(undefined, long); }
  const items = entries.map((e) => `<li><a href="#${escapeHtml(e.id)}">${escapeHtml(e.title)}</a>`
    + (e.url ? `<span class="fe-print-contents-url">${escapeHtml(e.url)}</span>` : '')
    + (e.heads.length ? `<ul>${e.heads.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : '')
    + '</li>').join('\n');
  return `<nav class="fe-print-contents" aria-label="Contents">
<h1 class="fe-print-contents-title">${escapeHtml(site.title || 'Site')}</h1>
<p class="fe-print-contents-date">${escapeHtml(day)}</p>
<ol>
${items}
</ol>
</nav>`;
}

// No font set here: the sheet takes the site's (site.css and Site Styles).
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 24px 4%; color: #000; background: #fff; }\n'
  + '.fe-print-contents-title { margin: 0 0 4px; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 24px; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.5em; }\n'
  + '.fe-print-contents ol > li { margin: 0 0 12px; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; font-weight: 600; }\n'
  + '.fe-print-contents-url { display: block; font-size: .85em; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.5em; list-style: none; font-size: .9em; }';
