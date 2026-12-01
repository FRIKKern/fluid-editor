// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, the site's title, the date
// and a numbered list of the pages it prints, in the Pages menu's order, each with up to three of its first headings
// (from its Text and Markdown blocks in shown sections) and its address when the site has one (Export Site's address,
// export-sitemap.js). Each entry links to its page's part, so a PDF saved from the print dialog can be navigated. The
// sheet takes the site's fonts, black on white, and breaks onto a sheet of its own.
import { escapeHtml } from './render.js';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (all, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A block's headings in order: a Text block's <h1>–<h6>, a Markdown block's # lines.
function blockHeads(b) {
  if (b.type === 'text' && typeof b.html === 'string') return [...b.html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => plain(m[1]));
  if (b.type === 'markdown' && typeof b.text === 'string') return [...b.text.matchAll(/^ {0,3}#{1,6}[ \t]+(.+?)[ \t#]*$/gm)].map((m) => m[1].replace(/[*_`]/g, '').trim());
  return [];
}

// Each page model as { title, id, heads }: id names its part of the printed document ('print-1' first).
export function contentsEntries(models) {
  return models.map((m, i) => ({
    title: m.title || 'Page',
    id: `print-${i + 1}`,
    heads: (m.sections || []).filter((s) => !s.hidden).flatMap((s) => (s.blocks || []).flatMap(blockHeads)).filter(Boolean).slice(0, 3),
  }));
}

// The sheet: site { title }, date a Date; an entry with a `url` names its address under its title.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const when = date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const items = entries.map((e) => `<li><a href="#${escapeHtml(e.id)}">${escapeHtml(e.title)}</a>${e.url ? `<span class="fe-print-contents-url">${escapeHtml(e.url)}</span>` : ''}${e.heads.length ? `<ul>${e.heads.map((h) => `<li><a href="#${escapeHtml(e.id)}">${escapeHtml(h)}</a></li>`).join('')}</ul>` : ''}</li>`).join('\n');
  return `<section class="fe-print-contents" aria-labelledby="fe-print-contents-title">
<h1 id="fe-print-contents-title">${escapeHtml(site.title || 'Site')}</h1>
<p class="fe-print-contents-date">${escapeHtml(when)}</p>
<ol>
${items}
</ol>
</section>`;
}

export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 8%; color: #000; background: #fff; }\n'
  + '.fe-print-contents h1 { margin: 0 0 8px; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 32px; font-size: 14px; color: #000; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.5em; font-size: 18px; line-height: 1.5; }\n'
  + '.fe-print-contents ol > li { margin-bottom: 12px; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.5em; list-style: none; font-size: 15px; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }\n'
  + '.fe-print-contents-url { display: block; font-size: 12px; color: #000; }';
