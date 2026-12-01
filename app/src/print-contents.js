// Print Site's contents sheet (print-site.js; ours, not read on the oracle): the site's title, the date, then a numbered
// list of the pages printed, in order, each a link to its part (#print-1, …) so a PDF saved from the print dialog can be
// navigated, with its address when the site has one (Export Site's) and up to three of its first headings under it, read
// from its shown sections' Text and Markdown blocks. Black on white in the site's own fonts; it ends its own sheet.
import { escapeHtml } from './render.js';

export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 6%; color: #000; background: #fff; font-family: inherit; }\n'
  + '.fe-print-contents h1 { margin: 0 0 8px; font-family: inherit; font-weight: 600; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 32px; font-size: 14px; color: #000; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; font-size: 18px; line-height: 1.4; }\n'
  + '.fe-print-contents ol > li { margin: 0 0 14px; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; font-weight: 600; }\n'
  + '.fe-print-contents-url { display: block; font-size: 12px; color: #000; word-break: break-all; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.4em; list-style: none; font-size: 15px; }';

const MAX_HEADS = 3;
const words = (html) => String(html).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const mdWords = (line) => line.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`~]+/g, '').replace(/\s+/g, ' ').trim();

// A block's headings, in order: a Text block's <h1>…<h6>, a Markdown block's # lines.
function blockHeads(b) {
  if (b?.type === 'text') return [...String(b.html || '').matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => words(m[1]));
  if (b?.type === 'markdown') return [...String(b.text || '').matchAll(/^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/gm)].map((m) => mdWords(m[1]));
  return [];
}

// One entry per model: its title, the id its printed part carries, its first headings (hidden sections left out) and,
// when addresses[i] is given, its address.
export function contentsEntries(models, addresses = []) {
  return models.map((m, i) => {
    const heads = (m.sections || []).filter((s) => !s.hidden).flatMap((s) => (s.blocks || []).flatMap(blockHeads)).filter(Boolean).slice(0, MAX_HEADS);
    const entry = { title: m.title || 'Page', id: `print-${i + 1}`, heads };
    if (addresses[i]) entry.url = addresses[i];
    return entry;
  });
}

const dateWords = (date, lang) => {
  if (!(date instanceof Date)) return String(date ?? '');
  try { return date.toLocaleDateString(lang || undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch { return date.toDateString(); }
};

// The sheet. site: { title, lang }; date: a Date (written long, in the site's language) or the words to show.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const items = entries.map((e) => `<li><a href="#${escapeHtml(e.id)}">${escapeHtml(e.title)}</a>`
    + (e.url ? `<span class="fe-print-contents-url">${escapeHtml(e.url)}</span>` : '')
    + (e.heads.length ? `<ul>${e.heads.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : '')
    + '</li>').join('\n');
  return `<nav class="fe-print-contents" aria-label="Contents">
<h1>${escapeHtml(site.title || 'Site')}</h1>
<p class="fe-print-contents-date">${escapeHtml(dateWords(date, site.lang))}</p>
<ol>
${items}
</ol>
</nav>`;
}
