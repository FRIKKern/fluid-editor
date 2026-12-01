// Print Site's contents sheet (ours, not read on the oracle): before the pages, one sheet with the site's title, the date
// and a numbered list of the pages in the Pages menu's order, each with up to three of its first headings (from its shown
// Text and Markdown blocks) and its address when Export Site keeps one. Each entry links to its page's section, so a PDF
// saved from the print dialog can be navigated. It takes the site's fonts and is black on white. A tick beside Print Site
// (Contents page, kept in this browser) leaves it out; a site of one page has none.
import { escapeHtml } from './render.js';
import { visibleSections } from './section-hide.js';
import { pageAddress } from './export-sitemap.js';

const CONTENTS_KEY = 'fluid-editor:print-contents:v1';
const HEADS = 3;

export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 6%; color: #000; background: #fff; }\n'
  + '.fe-print-contents h1 { margin: 0 0 4px; font-size: 32px; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 32px; font-size: 14px; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; }\n'
  + '.fe-print-contents li { margin: 0 0 14px; font-size: 18px; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.4em; list-style: none; font-size: 14px; }\n'
  + '.fe-print-contents-address { display: block; font-size: 12px; }';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const plain = (html) => String(html).replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A block's headings in order: a Text block's <h1>–<h4>, a Markdown block's # lines (not inside a ``` fence).
function blockHeads(b) {
  if (b.type === 'text') return [...String(b.html || '').matchAll(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => plain(m[2]));
  if (b.type !== 'markdown') return [];
  let fence = false;
  const out = [];
  for (const line of String(b.text || '').split('\n')) {
    if (/^\s{0,3}(```|~~~)/.test(line)) { fence = !fence; continue; }
    const m = !fence && /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (m) out.push(plain(m[1]));
  }
  return out;
}

// One entry per page model: its title, the id its printed section carries, and up to three of its first headings.
export function contentsEntries(models) {
  return models.map((m, i) => ({
    title: m.title || 'Page',
    id: `print-${i + 1}`,
    heads: (visibleSections(m).sections || []).flatMap((s) => s.blocks || []).flatMap(blockHeads).filter(Boolean).slice(0, HEADS),
  }));
}

// The sheet. site: { title, address, names } (names[i] is page i's exported file, for its address under `address`).
export function contentsHtml(entries, site = {}, date = new Date()) {
  const day = date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const items = entries.map((e, i) => {
    const at = site.address && site.names?.[i] ? `<span class="fe-print-contents-address">${escapeHtml(pageAddress(site.address, site.names[i]))}</span>` : '';
    const heads = e.heads.length ? `\n<ul>${e.heads.map((h) => `<li><a href="#${e.id}">${escapeHtml(h)}</a></li>`).join('')}</ul>` : '';
    return `<li><a href="#${e.id}">${escapeHtml(e.title)}</a>${at}${heads}</li>`;
  }).join('\n');
  return `<section class="fe-print-contents">\n<h1>${escapeHtml(site.title || 'Site')}</h1>\n<p class="fe-print-contents-date">${escapeHtml(day)}</p>\n<ol>\n${items}\n</ol>\n</section>`;
}

// The Contents page tick after the Print Site button; gives whether it is ticked (it is unless turned off here).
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
