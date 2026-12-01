// Print Site's contents sheet (print-site.js; ours, not read on the oracle): before the pages, one sheet with the site's
// title, the date and a numbered list of the pages in the Pages menu's order, each a link to its part of the print (so a
// PDF saved from the dialog can be navigated), with up to three of its first headings under it from its shown Text and
// Markdown blocks, and its address when Export Site keeps one. It takes the site's fonts and is black on white.
import { markdownHtml } from './markdown.js';

const KEY = 'fluid-editor:print-contents:v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const entity = (all, e) => {
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : e[0] === '#' ? parseInt(e.slice(1), 10) : NaN;
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : NAMED[e.toLowerCase()] ?? all;
};
const words = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, entity).replace(/\s+/g, ' ').trim();
const blockHtml = (b) => (b.type === 'text' ? String(b.html || '') : b.type === 'markdown' ? markdownHtml(b.text || '') : '');

// Each page model's entry: its title, the id its printed part carries ('print-1' on), and the words of its first three
// headings (h1 to h6) in its shown sections' Text and Markdown blocks.
export function contentsEntries(models) {
  return models.map((m, i) => {
    const heads = [];
    for (const s of (m.sections || []).filter((x) => !x.hidden)) {
      for (const b of s.blocks || []) {
        for (const h of blockHtml(b).matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)) {
          const w = words(h[1]);
          if (w && heads.length < 3) heads.push(w);
        }
      }
    }
    return { title: m.title || 'Page', id: `print-${i + 1}`, heads };
  });
}

// The sheet. site: { title, lang? }; an entry with `url` shows its address. date: a Date, or the words to print.
export function contentsHtml(entries, site = {}, date = new Date()) {
  let when = String(date ?? '');
  if (date instanceof Date) { try { when = date.toLocaleDateString(site.lang || undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch { when = date.toDateString(); } }
  const items = entries.map((e) => `<li><a href="#${esc(e.id)}">${esc(e.title)}</a>`
    + (e.url ? ` <span class="fe-print-contents-url">${esc(e.url)}</span>` : '')
    + (e.heads.length ? `<ul>${e.heads.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : '')
    + '</li>').join('\n');
  return `<nav class="fe-print-contents" aria-label="Contents">
<h1>${esc(site.title || 'Site')}</h1>
<p class="fe-print-contents-date">${esc(when)}</p>
<ol>
${items}
</ol>
</nav>`;
}

// The sheet breaks after itself; its words take the site's fonts (site.css, Site Styles), black on white.
export const CONTENTS_CSS = '.fe-print-contents { break-after: page; padding: 48px 8%; color: #000; background: #fff; }\n'
  + '.fe-print-contents h1 { margin: 0 0 4px; font-size: 32px; line-height: 1.2; color: #000; }\n'
  + '.fe-print-contents-date { margin: 0 0 32px; font-size: 14px; }\n'
  + '.fe-print-contents ol { margin: 0; padding-left: 1.6em; font-size: 18px; line-height: 1.4; }\n'
  + '.fe-print-contents ol > li { margin: 0 0 12px; break-inside: avoid; }\n'
  + '.fe-print-contents ul { margin: 4px 0 0; padding-left: 1.2em; list-style: none; font-size: 14px; }\n'
  + '.fe-print-contents a { color: #000; text-decoration: none; }\n'
  + '.fe-print-contents-url { display: block; font-size: 12px; }';

// The Contents page tick beside Print Site: on unless this browser kept it off.
export const contentsKept = (store = globalThis.localStorage) => { try { return store.getItem(KEY) !== 'off'; } catch { return true; } };
export const keepContents = (on, store = globalThis.localStorage) => { try { if (on) store.removeItem(KEY); else store.setItem(KEY, 'off'); } catch {} };
