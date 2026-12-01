// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, one sheet with the site's
// title, the date and a numbered list of the pages in the Pages menu's order, each a link to its part (#print-1, ...) so
// a PDF saved from the print dialog can be navigated, with up to three of its first headings from its Text and Markdown
// blocks under it, and its address when Export Site has one. Hidden sections give no headings. The sheet takes the
// site's fonts, black on white, and breaks onto a new sheet after itself. A 'Contents page' tick beside Print Site turns
// it off, kept in this browser.
import { escapeHtml } from './render.js';
import { markdownHtml } from './markdown.js';
import { visibleSections } from './section-hide.js';

const CONTENTS_KEY = 'fluid-editor:print-contents:v1';
const HEADS = 3;

const words = (html) => String(html).replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const headsOf = (html) => [...String(html || '').matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => words(m[2])).filter(Boolean);
const blockHeads = (b) => (b.type === 'text' ? headsOf(b.html) : b.type === 'markdown' ? headsOf(markdownHtml(b.text || '')) : []);

// One entry per page model: its title, the id of its part and its first headings. addresses[i], when given, is page i's
// full address.
export function contentsEntries(models, addresses = []) {
  return models.map((m, i) => {
    const heads = (visibleSections(m).sections || []).flatMap((s) => (s.blocks || []).flatMap(blockHeads)).slice(0, HEADS);
    return { title: m.title || 'Page', id: `print-${i + 1}`, heads, ...(addresses[i] ? { address: addresses[i] } : {}) };
  });
}

// The sheet: the site's title, the date (a Date or text) and the entries as a numbered list of links.
export function contentsHtml(entries, site = 'Site', date = new Date()) {
  const day = date instanceof Date ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : String(date || '');
  const items = entries.map((e) => `<li><a href="#${escapeHtml(e.id)}">${escapeHtml(e.title)}</a>`
    + (e.address ? `<div class="fe-print-contents-address">${escapeHtml(e.address)}</div>` : '')
    + (e.heads.length ? `<ul>${e.heads.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : '')
    + '</li>').join('\n');
  return `<section class="fe-print-contents">\n<h1>${escapeHtml(site || 'Site')}</h1>\n<p class="fe-print-contents-date">${escapeHtml(day)}</p>\n<h2>Contents</h2>\n<ol>\n${items}\n</ol>\n</section>`;
}

export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 6%; color: #000; background: #fff; }\n'
  + '.fe-print-contents h1 { margin: 0 0 4px; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-print-contents h2 { margin: 32px 0 12px; font-size: 20px; color: #000; }\n'
  + '.fe-print-contents-date, .fe-print-contents-address { margin: 0; font-size: 13px; color: #000; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; font-size: 16px; line-height: 1.5; }\n'
  + '.fe-print-contents ol > li { margin: 0 0 10px; }\n'
  + '.fe-print-contents ul { margin: 2px 0 0; padding-left: 1.4em; list-style: none; font-size: 14px; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }';

// The 'Contents page' box after the Print Site button; returns on(): whether it is ticked now (on until turned off).
export function bindContentsTick(button = document.getElementById('print-site')) {
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Print Site starts with a contents page listing every page it prints';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'print-contents';
  box.checked = true;
  try { box.checked = localStorage.getItem(CONTENTS_KEY) !== '0'; } catch {}
  box.addEventListener('change', () => { try { if (box.checked) localStorage.removeItem(CONTENTS_KEY); else localStorage.setItem(CONTENTS_KEY, '0'); } catch {} });
  label.append(box, ' Contents page');
  button.after(label);
  return () => box.checked;
}
