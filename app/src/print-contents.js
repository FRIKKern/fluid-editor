// Print Site's contents sheet (print-site.js; ours): the site's title, the date and a numbered list of the pages printed,
// in the Pages menu's order, each a link to its part (#print-1, …) with up to three of its first headings, from its shown
// Text and Markdown blocks, under it, and its address when Export Site has one. Black on white in the site's fonts; it
// breaks onto its own sheet. A site of one page gets none (printSiteHtml).
import { pageNames } from './export-site.js';
import { pageAddress } from './export-sitemap.js';
import { folderNames } from './export-folders.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const plain = (html) => String(html).replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A block's headings in order: <h1>–<h6> of a Text block, # lines of a Markdown block outside its code fences.
function blockHeads(b) {
  if (b?.type === 'text') return [...String(b.html || '').matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => plain(m[1]));
  if (b?.type !== 'markdown') return [];
  let fence = false;
  return String(b.text || '').split('\n').flatMap((line) => {
    if (/^\s{0,3}(```|~~~)/.test(line)) { fence = !fence; return []; }
    const m = !fence && line.match(/^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/);
    return m ? [plain(m[1].replace(/[*_`]/g, ''))] : [];
  });
}

// One entry per page model: { title, id, heads } and, with a site address, its address: about.html, or with Export
// Site's Folders choice on (`folders`) about/ and the home page the site address itself, as the canonical links name them.
export function contentsEntries(models, address = '', folders = false) {
  const names = !address ? [] : folders ? folderNames(pageNames(models)) : pageNames(models);
  return models.map((m, i) => {
    const heads = (m.sections || []).filter((s) => !s.hidden).flatMap((s) => (s.blocks || []).flatMap(blockHeads)).filter(Boolean).slice(0, 3);
    const e = { title: m.title || 'Page', id: `print-${i + 1}`, heads };
    if (address) e.address = pageAddress(address, names[i]);
    return e;
  });
}

// The sheet. site: { title }; date: the words of the date it is printed on.
export function contentsHtml(entries, site = {}, date = '') {
  const items = entries.map((e) => `<li class="fe-print-contents-item"><a href="#${esc(e.id)}">${esc(e.title)}</a>`
    + (e.address ? ` <span class="fe-print-contents-address">${esc(e.address)}</span>` : '')
    + (e.heads.length ? `<ul class="fe-print-contents-heads">${e.heads.map((h) => `<li><a href="#${esc(e.id)}">${esc(h)}</a></li>`).join('')}</ul>` : '')
    + '</li>').join('\n');
  return `<section class="fe-print-contents">
<h1 class="fe-print-contents-title">${esc(site.title || 'Site')}</h1>
${date ? `<p class="fe-print-contents-date">${esc(date)}</p>\n` : ''}<ol class="fe-print-contents-list">
${items}
</ol>
</section>`;
}

export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 8%; color: #000; background: #fff; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }\n'
  + '.fe-print-contents-title { margin: 0 0 8px; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 32px; font-size: 14px; color: #000; }\n'
  + '.fe-print-contents-list { margin: 0; padding-left: 1.5em; font-size: 18px; line-height: 1.5; }\n'
  + '.fe-print-contents-item { margin: 0 0 12px; }\n'
  + '.fe-print-contents-address { display: block; font-size: 12px; }\n'
  + '.fe-print-contents-heads { margin: 4px 0 0; padding-left: 1.5em; list-style: none; font-size: 14px; }';
