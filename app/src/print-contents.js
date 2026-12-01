// Print Site's contents sheet (ours, not read on the oracle): before the pages, the site's title, the date and a numbered
// list of the pages printed, in the Pages menu's order, each with up to three of its first headings (from its Text and
// Markdown blocks, hidden sections left out) and its address when Export Site has one. Each entry links to its page's
// section (#print-1, …), so a PDF saved from the print dialog can be navigated. A site of one page gets none. The sheet
// takes the site's fonts, black on white, and breaks onto its own sheet. A 'Contents page' tick beside Print Site turns
// it off for the next print, kept in this browser.
import { escapeHtml } from './render.js';

const KEY = 'fluid-editor:print-contents:v1';
const HEADS = 3;

const words = (html) => String(html).replace(/<[^>]*>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

// A block's headings, in order: <h1>–<h4> of a Text block, '#' to '####' lines of a Markdown block.
function blockHeads(b) {
  if (b?.type === 'text') return [...String(b.html || '').matchAll(/<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/gi)].map((m) => words(m[1]));
  if (b?.type === 'markdown') return [...String(b.text || '').matchAll(/^ {0,3}#{1,4}[ \t]+(.+?)[ \t#]*$/gm)].map((m) => words(m[1]));
  return [];
}

// One entry per page model: { title, id, heads }, id the page section's anchor (print-1 for the first). `addresses[i]`,
// when given, is page i's full address.
export function contentsEntries(models, addresses = []) {
  return models.map((m, i) => {
    const heads = [];
    for (const s of m?.sections || []) {
      if (s?.hidden) continue;
      for (const b of s.blocks || []) for (const h of blockHeads(b)) if (h && heads.length < HEADS) heads.push(h);
    }
    const entry = { title: m?.title || 'Page', id: `print-${i + 1}`, heads };
    if (addresses[i]) entry.address = addresses[i];
    return entry;
  });
}

// The contents sheet: the site's title, the date (text as given) and the numbered entries, each a link to its page.
export function contentsHtml(entries, site = 'Site', date = '') {
  const items = entries.map((e) => `<li><a class="fe-print-contents-link" href="#${escapeHtml(e.id)}">${escapeHtml(e.title)}</a>`
    + (e.address ? `<div class="fe-print-contents-address">${escapeHtml(e.address)}</div>` : '')
    + (e.heads.length ? `<ul>${e.heads.map((h) => `<li><a href="#${escapeHtml(e.id)}">${escapeHtml(h)}</a></li>`).join('')}</ul>` : '')
    + '</li>').join('\n');
  return `<nav class="fe-print-contents" aria-label="Contents">\n<h1 class="fe-print-contents-title">${escapeHtml(site || 'Site')}</h1>\n`
    + (date ? `<p class="fe-print-contents-date">${escapeHtml(date)}</p>\n` : '')
    + `<ol class="fe-print-contents-list">\n${items}\n</ol>\n</nav>`;
}

export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 24px 4%; color: #000; background: #fff; font-family: inherit; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }\n'
  + '.fe-print-contents-title { margin: 0 0 4px; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 24px; font-size: 14px; color: #000; }\n'
  + '.fe-print-contents-list { margin: 0; padding-left: 1.6em; font-size: 18px; line-height: 1.5; }\n'
  + '.fe-print-contents-list > li { margin: 0 0 10px; }\n'
  + '.fe-print-contents-list ul { margin: 2px 0 0; padding-left: 1.4em; list-style: none; font-size: 15px; }\n'
  + '.fe-print-contents-address { font-size: 12px; color: #000; }';

// Whether the next print starts with the contents sheet (on unless the tick was cleared here).
export function contentsOn(store = globalThis.localStorage) {
  try { return store.getItem(KEY) !== '0'; } catch { return true; }
}

// The 'Contents page' tick, after the Print Site button; gives a reader of its state.
export function bindContentsTick(button = document.getElementById('print-site')) {
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Print Site starts with a contents page listing every page it prints';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'print-contents';
  box.checked = contentsOn();
  box.addEventListener('change', () => { try { if (box.checked) localStorage.removeItem(KEY); else localStorage.setItem(KEY, '0'); } catch {} });
  label.append(box, ' Contents page');
  button.after(label);
  return () => box.checked;
}
