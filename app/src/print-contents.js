// Print Site's contents sheet (ours, not read on the oracle): before the pages, one sheet with the site's title, the date
// and a numbered list of the pages printed, in the Pages menu's order. Each entry names its page's title, up to three of
// its first headings (from its shown Text and Markdown blocks) indented under it, and its address when Export Site keeps
// one; each is a link to its page's part (print-1, print-2 …), so a PDF saved from the print dialog can be navigated.
// The sheet takes the site's fonts and is black on white. A 'Contents page' box after the Print Site button turns it off,
// kept in this browser.
import { markdownHtml } from './markdown.js';

const CONTENTS_KEY = 'fluid-editor:print-contents:v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A block's headings' words in order: a Text block's html, a Markdown block's text as it is drawn.
const blockHeads = (b) => {
  const html = b.type === 'text' ? b.html : b.type === 'markdown' ? markdownHtml(b.text || '') : '';
  return [...String(html || '').matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => plain(m[1])).filter(Boolean);
};

// One entry per page model: its title, the id of its part and up to three of its first headings. Hidden sections stay out.
export const contentsEntries = (models) => models.map((m, i) => ({
  title: m.title || 'Page',
  id: `print-${i + 1}`,
  heads: (m.sections || []).filter((s) => !s.hidden).flatMap((s) => (s.blocks || []).flatMap(blockHeads)).slice(0, 3),
}));

// The sheet: site { title, address } (address '' for none); an entry's own `address` is its page's full address.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const day = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const items = entries.map((e) => `<li><a href="#${esc(e.id)}">${esc(e.title)}</a>${e.address ? ` <span class="fe-print-contents-address">${esc(e.address)}</span>` : ''}`
    + `${e.heads.length ? `\n<ul>${e.heads.map((h) => `<li><a href="#${esc(e.id)}">${esc(h)}</a></li>`).join('')}</ul>` : ''}</li>`).join('\n');
  return `<section class="fe-print-contents">
<h1>${esc(site.title || 'Site')}</h1>
<p class="fe-print-contents-date">${esc(day)}${site.address ? ` · ${esc(site.address)}` : ''}</p>
<h2>Contents</h2>
<ol>
${items}
</ol>
</section>`;
}

// The sheet ends its own sheet; black on white whatever the site's colours.
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 24px 4%; color: #000; background: #fff; }\n'
  + '.fe-print-contents h1 { margin: 0 0 8px; font-size: 32px; color: #000; }\n'
  + '.fe-print-contents h2 { margin: 24px 0 8px; font-size: 20px; color: #000; }\n'
  + '.fe-print-contents-date, .fe-print-contents-address { font-size: 12px; color: #000; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.5em; font-size: 16px; line-height: 1.6; }\n'
  + '.fe-print-contents ul { margin: 0 0 6px; padding-left: 1.5em; font-size: 13px; list-style: none; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }';

// The Contents page box after the Print Site button; returns on(): whether it is ticked now (on until turned off here).
export function bindContentsBox(button = document.getElementById('print-site')) {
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
