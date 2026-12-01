// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, one sheet with the site's
// title, the date and a numbered list of the pages in the Pages menu's order, each a link to its part of the print (so a
// PDF saved from the print dialog can be navigated), with up to three of its first headings from its Text and Markdown
// blocks under it, and its address when Export Site has one (export-sitemap.js). Hidden sections give no headings
// (section-hide.js). The sheet takes the site's fonts, black on white, and breaks onto a new sheet after itself. A tick
// beside the Print Site button leaves it out of the next print, kept in this browser.
import { visibleSections } from './section-hide.js';

const CONTENTS_KEY = 'fluid-editor:print-contents:v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ENTITIES = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const plain = (html) => html.replace(/<[^>]*>/g, '').replace(/&(?:nbsp|amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A Text block's headings, in order: every <h1>–<h6>, its words without tags.
const textHeads = (html) => [...String(html || '').matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => plain(m[2]));
// A Markdown block's headings: each '# ' line outside a ``` fence, its words without the marks around them.
function markdownHeads(text) {
  let fenced = false;
  return String(text || '').split('\n').flatMap((line) => {
    if (/^\s{0,3}(```|~~~)/.test(line)) { fenced = !fenced; return []; }
    const m = !fenced && line.match(/^\s{0,3}#{1,6}\s+(.*?)(?:\s+#+)?\s*$/);
    return m ? [plain(m[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`~]/g, ''))] : [];
  });
}
const blockHeads = (b) => (b?.type === 'text' ? textHeads(b.html) : b?.type === 'markdown' ? markdownHeads(b.text) : []);

// Each page model's entry: its title, the id of its part in the print ('print-1' for the first) and up to three of its
// first headings from the sections it shows, a stack's blocks counted too.
export const contentsEntries = (models) => models.map((m, i) => ({
  title: m?.title || 'Page',
  id: `print-${i + 1}`,
  heads: (visibleSections(m || {}).sections || []).flatMap((s) => (s?.blocks || []).flatMap((b) => [b, ...(b?.children || [])]))
    .flatMap(blockHeads).filter(Boolean).slice(0, 3),
}));

// The sheet. site: { title, addresses } (addresses[i] is entry i's full address, none without Export Site's address);
// date: a Date, written long in this browser's language, or the words to print.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const when = date instanceof Date ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : String(date || '');
  const items = entries.map((e, i) => {
    const address = site.addresses?.[i] ? `<span class="fe-print-contents-address">${esc(site.addresses[i])}</span>` : '';
    const heads = e.heads.length ? `<ul>${e.heads.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : '';
    return `<li><a href="#${esc(e.id)}">${esc(e.title)}</a>${address}${heads}</li>`;
  }).join('\n');
  return `<nav class="fe-print-contents" aria-label="Contents">
<h1>${esc(site.title || 'Site')}</h1>
<p class="fe-print-contents-date">${esc(when)}</p>
<ol>
${items}
</ol>
</nav>`;
}

// The sheet's rules: the site's fonts (inherited), black on white, a new sheet after it.
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 24px 4%; color: #000; background: #fff; }\n'
  + '.fe-print-contents * { color: #000; background: none; }\n'
  + '.fe-print-contents h1 { margin: 0 0 4px; font-size: 28px; line-height: 1.2; }\n'
  + '.fe-print-contents-date { margin: 0 0 24px; font-size: 14px; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; font-size: 18px; line-height: 1.4; }\n'
  + '.fe-print-contents ol > li { margin: 0 0 12px; }\n'
  + '.fe-print-contents a { text-decoration: none; }\n'
  + '.fe-print-contents-address { display: block; font-size: 12px; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.2em; list-style: none; font-size: 14px; }';

// The Contents page box after the Print Site button, ticked unless unticked here before; returns on(): ticked now.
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
