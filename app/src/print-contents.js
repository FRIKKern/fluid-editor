// Print Site's contents sheet (ours, not read on the oracle): before the pages, one sheet with the site's title, the
// date and a numbered list of the pages printed, in the Pages menu's order, each a link to its part (so a PDF saved from
// the print dialog can be navigated) with up to three of its first headings under it, from its shown Text and Markdown
// blocks, and its address when Export Site has one (export-sitemap.js). Black on white, in the site's fonts. A 'Contents
// page' tick beside Print Site turns it off for the next print, kept in this browser.
import { escapeHtml } from './render.js';
import { pageAddress } from './export-sitemap.js';

const TICK_KEY = 'fluid-editor:print-contents:v1';
const HEADS = 3;

// The sheet breaks after itself, so the first page starts on a sheet of its own.
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; margin: 0; padding: 48px 8%; color: #000; background: #fff; font-family: inherit; }\n'
  + '.fe-print-contents * { color: #000; background: #fff; }\n'
  + '.fe-print-contents-title { margin: 0 0 4px; font: inherit; font-size: 32px; font-weight: 600; line-height: 1.2; }\n'
  + '.fe-print-contents-date { margin: 0 0 28px; font-size: 14px; }\n'
  + '.fe-print-contents-list { margin: 0; padding-left: 1.6em; font-size: 16px; line-height: 1.5; }\n'
  + '.fe-print-contents-list > li { margin: 0 0 12px; }\n'
  + '.fe-print-contents-list a { text-decoration: none; font-weight: 600; }\n'
  + '.fe-print-contents-url { display: block; font-size: 12px; }\n'
  + '.fe-print-contents-heads { margin: 2px 0 0; padding-left: 1.4em; list-style: none; font-size: 14px; }';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };
const plain = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e) => ENTITIES[e]).replace(/\s+/g, ' ').trim();

// A Text block's headings, in order.
const htmlHeads = (html) => [...String(html || '').matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => plain(m[1]));

// A Markdown block's ATX headings (# Title), none from inside a code fence.
function mdHeads(text) {
  const out = [];
  let fence = false;
  for (const line of String(text || '').split('\n')) {
    if (/^\s{0,3}(```|~~~)/.test(line)) { fence = !fence; continue; }
    const m = !fence && line.match(/^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/);
    if (m) out.push(m[1].replace(/[*_`]+/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim());
  }
  return out;
}

// One entry per page model, in order: its title, the id of its part ('print-1' for the first) and up to three of its
// first headings from the Text and Markdown blocks of its shown sections.
export function contentsEntries(models) {
  return models.map((m, i) => {
    const heads = [];
    for (const s of m.sections || []) {
      if (s.hidden) continue;
      for (const b of s.blocks || []) {
        if (b.type === 'text') heads.push(...htmlHeads(b.html));
        else if (b.type === 'markdown') heads.push(...mdHeads(b.text));
      }
    }
    return { title: m.title || 'Page', id: `print-${i + 1}`, heads: heads.filter(Boolean).slice(0, HEADS) };
  });
}

const dateWords = (date) => (date instanceof Date ? date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : String(date || ''));

// The sheet. site: { title, address ('' for none), names (each page's file, for its address) }. date: a Date or words.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const items = entries.map((e, i) => {
    const url = site.address && site.names?.[i] ? pageAddress(site.address, site.names[i]) : '';
    return `<li><a href="#${escapeHtml(e.id)}">${escapeHtml(e.title)}</a>`
      + (url ? `<span class="fe-print-contents-url">${escapeHtml(url)}</span>` : '')
      + (e.heads.length ? `<ul class="fe-print-contents-heads">${e.heads.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : '')
      + '</li>';
  });
  return `<nav class="fe-print-contents" aria-label="Contents">
<h1 class="fe-print-contents-title">${escapeHtml(site.title || 'Site')}</h1>
<p class="fe-print-contents-date">${escapeHtml(dateWords(date))}</p>
<ol class="fe-print-contents-list">
${items.join('\n')}
</ol>
</nav>`;
}

// The 'Contents page' tick after the Print Site button; gives a reader of whether it is on (on unless turned off).
export function bindContentsTick(button = document.getElementById('print-site')) {
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Print Site starts with a contents page listing every page it prints';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'print-contents';
  box.checked = true;
  try { box.checked = localStorage.getItem(TICK_KEY) !== '0'; } catch {}
  box.addEventListener('change', () => { try { if (box.checked) localStorage.removeItem(TICK_KEY); else localStorage.setItem(TICK_KEY, '0'); } catch {} });
  label.append(box, ' Contents page');
  button.after(label);
  return () => box.checked;
}
