// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, the site's title, the date
// and a numbered list of the pages in the Pages menu's order, each a link to its part of the print (#print-1, …) with up
// to three of its first headings, from its shown Text and Markdown blocks, under it, and its address when Export Site
// keeps one (export-sitemap.js). Black on white, in the site's own fonts. A 'Contents page' box after the Print Site
// button turns it off for the next print, kept in this browser; a site of one page prints none.
import { escapeHtml } from './render.js';
import { pageAddress } from './export-sitemap.js';

const CONTENTS_KEY = 'fluid-editor:print-contents:v1';
const HEADS = 3;

// The sheet breaks after itself; the pages after it each start their own sheet (PRINT_CSS).
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 8%; color: #000; background: #fff; }\n'
  + '.fe-print-contents h1 { margin: 0 0 4px; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-pc-date { margin: 0 0 32px; color: #000; }\n'
  + '.fe-pc-list { margin: 0; padding-left: 1.5em; color: #000; }\n'
  + '.fe-pc-list > li { margin: 0 0 16px; }\n'
  + '.fe-pc-list a { color: #000; font-weight: 600; text-decoration: none; }\n'
  + '.fe-pc-url { display: block; font-size: 0.85em; }\n'
  + '.fe-pc-heads { margin: 4px 0 0; padding-left: 1.5em; list-style: none; }';

const plain = (s) => String(s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// A block's headings' words in order: a Text block's <h1>–<h6>, a Markdown block's # lines.
function blockHeads(b) {
  if (b.type === 'text') return [...String(b.html || '').matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => plain(m[1]));
  if (b.type === 'markdown') {
    return [...String(b.text || '').matchAll(/^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/gm)]
      .map((m) => plain(m[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '')));
  }
  return [];
}

// One entry per page model, in order: { title, id, heads }, the id its print section carries.
export function contentsEntries(models) {
  return models.map((m, i) => {
    const heads = [];
    for (const s of m.sections || []) {
      if (s.hidden) continue;
      for (const b of s.blocks || []) heads.push(...blockHeads(b).filter(Boolean));
    }
    return { title: m.title || 'Page', id: `print-${i + 1}`, heads: heads.slice(0, HEADS) };
  });
}

// The sheet. site: { title, address ('' for none), files (page i's exported file name) }.
export function contentsHtml(entries, site = {}, date = new Date()) {
  const when = date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const items = entries.map((e, i) => {
    const url = site.address && site.files?.[i] ? `<span class="fe-pc-url">${escapeHtml(pageAddress(site.address, site.files[i]))}</span>` : '';
    const heads = e.heads.length ? `<ul class="fe-pc-heads">${e.heads.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>` : '';
    return `<li><a href="#${e.id}">${escapeHtml(e.title)}</a>${url}${heads}</li>`;
  }).join('\n');
  return `<nav class="fe-print-contents" aria-label="Contents">
<h1>${escapeHtml(site.title || 'Site')}</h1>
<p class="fe-pc-date">${escapeHtml(when)}</p>
<ol class="fe-pc-list">
${items}
</ol>
</nav>`;
}

export const keptContents = (store = globalThis.localStorage) => { try { return store.getItem(CONTENTS_KEY) !== '0'; } catch { return true; } };

// The 'Contents page' box after the Print Site button, ticked unless this browser kept it off. Gives a reader of the box.
export function bindContentsTick(button) {
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Print Site starts with a contents page listing every page';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'print-contents';
  box.checked = keptContents();
  box.addEventListener('change', () => { try { if (box.checked) localStorage.removeItem(CONTENTS_KEY); else localStorage.setItem(CONTENTS_KEY, '0'); } catch {} });
  label.append(box, ' Contents page');
  button.after(label);
  return () => box.checked;
}
