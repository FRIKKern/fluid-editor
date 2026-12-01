// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, the site's title, the date
// and a numbered list of the pages printed, in the Pages menu's order, each a link to its part (#print-1, #print-2, …) so
// a PDF saved from the print dialog can be navigated, with up to three of its first headings (its Text and Markdown
// blocks, hidden sections left out) under it and its address when Export Site has one. Black on white, the site's fonts.
import { visibleSections } from './section-hide.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
const plain = (html) => String(html).replace(/<[^>]*>/g, '').replace(/&(#?\w+);/g, (m, e) => ENTITIES[e] ?? m).replace(/\s+/g, ' ').trim();
// A Markdown heading's words without their marks: [words](link) to words, * _ ` dropped.
const mdPlain = (s) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

function blockHeads(b) {
  if (b.type === 'text') return [...String(b.html || '').matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => plain(m[1]));
  if (b.type !== 'markdown') return [];
  const out = [];
  let fenced = false;
  for (const line of String(b.text || '').split('\n')) {
    if (/^ {0,3}(```|~~~)/.test(line)) { fenced = !fenced; continue; }
    const m = !fenced && line.match(/^ {0,3}#{1,6}\s+(.*?)(?:\s+#+)?\s*$/);
    if (m) out.push(mdPlain(m[1]));
  }
  return out;
}
// A block's place on the page, top to bottom then left to right; one with no desktop layout keeps its order.
const at = (b) => b.layout?.desktop?.area || [];

// [{ title, id, heads, url? }] for the page models in print order; addresses[i], when given, is page i's full address.
export function contentsEntries(models, addresses = []) {
  return models.map((m, i) => {
    const blocks = (visibleSections(m).sections || []).flatMap((s) => [...(s.blocks || [])].sort((a, b) => (at(a)[0] ?? 0) - (at(b)[0] ?? 0) || (at(a)[1] ?? 0) - (at(b)[1] ?? 0)));
    const heads = blocks.flatMap(blockHeads).filter(Boolean).slice(0, 3);
    return { title: m.title || 'Page', id: `print-${i + 1}`, heads, ...(addresses[i] ? { url: addresses[i] } : {}) };
  });
}

// The sheet: site { title }, date the words it is printed on.
export function contentsHtml(entries, site = {}, date = '') {
  const rows = entries.map((e) => `<li><a href="#${esc(e.id)}">${esc(e.title)}</a>${e.url ? `<span class="fe-print-contents-url">${esc(e.url)}</span>` : ''}`
    + (e.heads.length ? `<ul>${e.heads.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : '') + '</li>').join('\n');
  return `<nav class="fe-print-contents" aria-label="Contents">
<h1>${esc(site.title || 'Site')}</h1>
${date ? `<p class="fe-print-contents-date">${esc(date)}</p>\n` : ''}<ol>
${rows}
</ol>
</nav>`;
}

// Its own sheet, broken after; no font named, so the site's fonts carry.
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 8%; color: #000; background: #fff; }\n'
  + '.fe-print-contents h1 { margin: 0 0 6px; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 28px; font-size: 14px; color: #000; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; font-size: 18px; line-height: 1.5; }\n'
  + '.fe-print-contents ol > li { margin: 0 0 12px; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }\n'
  + '.fe-print-contents-url { display: block; font-size: 12px; color: #000; }\n'
  + '.fe-print-contents ul { margin: 2px 0 0; padding-left: 1.4em; list-style: none; font-size: 14px; }';

const KEY = 'fluid-editor:print-contents:v1';
// The 'Contents page' tick after the Print Site button, on unless unticked here (kept in this browser). Gives a reader.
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
