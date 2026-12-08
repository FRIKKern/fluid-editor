// Print Site's contents sheet (print-site.js; ours): the site's title, the date and a numbered list of the pages printed,
// in the Pages menu's order, each a link to its part with up to three of its first headings, from its shown
// Text and Markdown blocks, under it, and its address when Export Site has one. Black on white in the site's fonts; it
// breaks onto its own sheet. A site of one page gets none (printSiteHtml).
import { pageNames } from './export-site.js';
import { pageAddress, siteAddress } from './export-sitemap.js';
import { folderNames } from './export-folders.js';
import { markdownHtml } from './markdown.js';
import { decodePrintEntities } from './print-clean.js';
import { HTML_COMMENT } from './html-tags.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MARKUP = new RegExp(String.raw`${HTML_COMMENT.source}|<(?:[^<>"']|"[^"]*"|'[^']*')*>`, 'g');
const HEADINGS = new RegExp(String.raw`${HTML_COMMENT.source}|<(script|style|textarea|template)(?=[\s>])(?:[^<>"']|"[^"]*"|'[^']*')*>[\s\S]*?(?:<\/\1\s*>|$)|<h([1-6])(?=[\s>])(?:[^<>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/h\2\s*>|<[a-z][\w:-]*(?=[\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>`, 'gi');
const plain = (html) => decodePrintEntities(html.replace(MARKUP, (tag) => (/^<br[\s/>]/i.test(tag) ? ' ' : ''))).replace(/\s+/g, ' ').trim();

// A block's headings in order, as written by its Text or rendered Markdown.
function blockHeads(b) {
  if (b?.type === 'stack') return (b.children || []).flatMap(blockHeads);
  const html = b?.type === 'text' ? String(b.html || '') : b?.type === 'markdown' ? markdownHtml(b.text || '') : '';
  return [...html.matchAll(HEADINGS)].flatMap((m) => m[2] ? [plain(m[3])] : []);
}

// One entry per page model: { title, id, heads } and, with a site address, its address: about.html, or with Export
// Site's Folders choice on (`folders`) about/ and the home page the site address itself, as the canonical links name them.
export function contentsEntries(models, address = '', folders = false, existingIds = []) {
  const base = siteAddress(address);
  const names = !base ? [] : folders ? folderNames(pageNames(models)) : pageNames(models);
  const taken = new Set(existingIds);
  return models.map((m, i) => {
    const heads = (m.sections || []).filter((s) => !s.hidden).flatMap((s) => (s.blocks || []).flatMap(blockHeads)).filter(Boolean).slice(0, 3);
    const root = `print-${i + 1}`;
    let id = root;
    for (let n = 2; taken.has(id); n++) id = `${root}-${n}`;
    taken.add(id);
    const e = { title: m.title || 'Page', id, heads };
    if (base) e.address = pageAddress(base, names[i].toWellFormed());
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
