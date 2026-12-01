// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, one sheet with the site's
// title, the date and a numbered list of the pages printed, in the Pages menu's order, each with up to three of its first
// headings (from its shown Text and Markdown blocks) under it and its address when Export Site has one (export-sitemap.js).
// Each entry links to its page's part (#print-1), so a PDF saved from the print dialog can be navigated. Black on white,
// in the site's fonts. A 'Contents page' tick beside Print Site turns it off, kept in this browser.
import { escapeHtml } from './render.js';
import { markdownHtml } from './markdown.js';
import { pageAddress } from './export-sitemap.js';

const KEY = 'fluid-editor:print-contents:v1';
const HEADS = 3;

// The sheet ends its own page; the first printed page then starts on the next one.
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 32px 6%; color: #000; background: #fff; }\n'
  + '.fe-print-contents h1 { margin: 0 0 4px; font-size: 28px; color: #000; }\n.fe-print-contents .fe-print-date { margin: 0 0 24px; color: #000; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; }\n.fe-print-contents li { margin: 0 0 12px; color: #000; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }\n.fe-print-contents .fe-print-url { display: block; font-size: 0.85em; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.4em; list-style: none; }\n.fe-print-contents ul li { margin: 0 0 2px; }';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A block's drawn words as HTML: a Text block's own, a Markdown block's from its source; others hold no headings here.
const blockHtml = (b) => (b.type === 'text' ? b.html || '' : b.type === 'markdown' ? markdownHtml(b.text || '') : '');

// One entry per model: { title, id, heads }, heads the words of its first headings in its shown sections.
export function contentsEntries(models) {
  return models.map((m, i) => {
    const heads = [];
    for (const s of m.sections || []) {
      if (s.hidden) continue; // hidden sections stay off paper (section-hide.js)
      for (const b of s.blocks || []) {
        for (const h of blockHtml(b).matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
          const words = plain(h[2]);
          if (words && heads.length < HEADS) heads.push(words);
        }
      }
    }
    return { title: m.title || 'Page', id: `print-${i + 1}`, heads };
  });
}

// The sheet. site: { title, address ('' for none), names (each page's file, in entries' order) }. date: a Date or the words.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const when = typeof date === 'string' ? date : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const items = entries.map((e, i) => {
    const url = site.address && site.names?.[i] ? `<span class="fe-print-url">${escapeHtml(pageAddress(site.address, site.names[i]))}</span>` : '';
    const heads = e.heads.length ? `<ul>${e.heads.map((h) => `<li><a href="#${e.id}">${escapeHtml(h)}</a></li>`).join('')}</ul>` : '';
    return `<li><a href="#${e.id}">${escapeHtml(e.title)}</a>${url}${heads}</li>`;
  }).join('\n');
  return `<section class="fe-print-contents" aria-label="Contents">\n<h1>${escapeHtml(site.title || 'Site')}</h1>\n<p class="fe-print-date">${escapeHtml(when)}</p>\n<ol>\n${items}\n</ol>\n</section>`;
}

// The 'Contents page' tick after Print Site; gives a reader of whether it is ticked (on unless turned off here).
export function bindContentsTick(button = document.getElementById('print-site')) {
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Print Site starts with a contents page listing every page it prints';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'print-contents';
  try { box.checked = localStorage.getItem(KEY) !== '0'; } catch { box.checked = true; }
  box.addEventListener('change', () => { try { if (box.checked) localStorage.removeItem(KEY); else localStorage.setItem(KEY, '0'); } catch {} });
  label.append(box, ' Contents page');
  button.after(label);
  return () => box.checked;
}
