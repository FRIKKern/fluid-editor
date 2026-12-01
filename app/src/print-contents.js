// Print Site's contents sheet (ours, not read on the oracle): before the pages, one sheet with the site's title, the
// date and a numbered list of the pages printed, in the Pages menu's order. Each entry links to its page's part
// (#print-1, #print-2), so a PDF saved from the print dialog can be navigated, and holds up to three of the page's
// first headings from its shown Text and Markdown blocks, and its address when Export Site has one. Black on white in
// the site's fonts. A 'Contents page' box beside Print Site turns it off, kept in this browser.
import { escapeHtml } from './render.js';
import { markdownHtml } from './markdown.js';
import { visibleSections } from './section-hide.js';

const CONTENTS_KEY = 'fluid-editor:print-contents:v1';
const HEADS = 3;

// The contents sheet stands alone on its sheet; the first page starts the next one.
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 6%; color: #000; background: #fff; }\n'
  + '.fe-print-contents-title { margin: 0 0 4px; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 32px; font-size: 14px; color: #000; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; color: #000; }\n'
  + '.fe-print-contents ol > li { margin: 0 0 14px; font-size: 18px; line-height: 1.4; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }\n'
  + '.fe-print-contents-address { display: block; font-size: 12px; color: #000; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.4em; list-style: none; font-size: 14px; }';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
// An element's words: its tags dropped, its entities read, its spaces folded.
const wordsOf = (html) => html.replace(/<[^>]*>/g, '')
  .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, e) => {
    if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? all;
    const n = /x/i.test(e[1]) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
  })
  .replace(/\s+/g, ' ').trim();

// A page's first headings, in block order: a Text block's <h1>–<h6>, a Markdown block's # lines.
function headsOf(model) {
  const heads = [];
  for (const s of visibleSections(model).sections || []) {
    for (const b of s.blocks || []) {
      const html = b.type === 'text' ? b.html || '' : b.type === 'markdown' ? markdownHtml(b.text || '') : '';
      for (const [, , inner] of html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
        const words = wordsOf(inner);
        if (words) heads.push(words);
        if (heads.length === HEADS) return heads;
      }
    }
  }
  return heads;
}

// One entry per page model: { title, id, heads }, and its address when addresses[i] is one.
export const contentsEntries = (models, addresses = []) => models.map((m, i) => ({
  title: m.title || 'Page', id: `print-${i + 1}`, heads: headsOf(m), ...(addresses[i] ? { address: addresses[i] } : {}),
}));

// The sheet: site.title, the date as written, and the entries as a numbered list of links.
export function contentsHtml(entries, site = {}, date = '') {
  const items = entries.map((e) => `<li><a href="#${e.id}">${escapeHtml(e.title)}</a>`
    + (e.address ? `<span class="fe-print-contents-address">${escapeHtml(e.address)}</span>` : '')
    + (e.heads.length ? `<ul>${e.heads.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : '') + '</li>').join('\n');
  return `<nav class="fe-print-contents" aria-label="Contents">
<h1 class="fe-print-contents-title">${escapeHtml(site.title || 'Site')}</h1>
${date ? `<p class="fe-print-contents-date">${escapeHtml(date)}</p>\n` : ''}<ol>
${items}
</ol>
</nav>`;
}

// The Contents page box after the Print Site button, ticked unless turned off here; returns on(): whether it is ticked now.
export function bindContentsBox(button = document.getElementById('print-site')) {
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
