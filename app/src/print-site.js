// Print Site (the developer menu, under Export Site; ours, not read on the oracle): every page Export Site writes, in the
// Pages menu's order, the open page as it is now and the others from their last Save here, else their import (siteModels
// in export-site.js). They go into one hidden frame, one after another, each on a new sheet under an <h1> of its title and
// with the site footer, then the frame's print dialog opens, so the whole site prints or saves as one PDF. The published
// page's print rules (site.css @media print) apply; hidden sections stay out (section-hide.js). No page scripts run in it.
// A site of more than one page starts with a contents sheet (print-contents.js), unless Contents page is unticked.
import { printPageHtml, escapeHtml } from './render.js';
import { siteStylesHead } from './site-style-packs.js';
import { htmlLangAttrs, pageLang } from './page-seo.js';
import { siteModels, pageNames } from './export-site.js';
import { keptAddress, pageAddress } from './export-sitemap.js';
import { folderFiles, foldersKept } from './export-folders.js';
import { contentsEntries, contentsHtml, CONTENTS_CSS } from './print-contents.js';

const CONTENTS_KEY = 'fluid-editor:print-contents:v1';

// Each page starts a sheet; the first needs no break of its own.
export const PRINT_CSS = '.fe-print-page { break-before: page; }\n.fe-print-page:first-child { break-before: auto; }\n'
  + '.fe-print-title { margin: 0; padding: 24px 4%; font: 600 28px/1.2 sans-serif; color: #000; background: #fff; }';

// One document holding every page model given, in order. `open` (the open page) gives the language, the site title the
// print dialog names the file by, and the Site Styles every page is drawn with. contents: whether a site of more than one
// page starts with its contents sheet; address: Export Site's ('' for none), each entry then names its page's address
// from names (its file names, as Export Site writes them); date: the sheet's.
export function printSiteHtml(models, siteCss, open = models[0] || {}, { contents = true, address = '', names = [], date = new Date() } = {}) {
  const entries = contentsEntries(models);
  const sheet = contents && models.length > 1
    ? `${contentsHtml(entries.map((e, i) => (address && names[i] ? { ...e, url: pageAddress(address, names[i]) } : e)), { title: open.header?.title, lang: pageLang(open) }, date)}\n` : '';
  const pages = models.map((m, i) => `<section class="fe-print-page" id="${entries[i].id}">\n<h1 class="fe-print-title">${escapeHtml(m.title || 'Page')}</h1>\n${printPageHtml(m)}\n</section>`).join('\n');
  return `<!doctype html>
<html ${htmlLangAttrs(open)}>
<head>
<meta charset="utf-8">
<title>${escapeHtml(open.header?.title || 'Site')}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;1,400&display=swap">
<style>${siteCss}</style>
${siteStylesHead(open.siteStyles)}
<style>${PRINT_CSS}\n${CONTENTS_CSS}</style>
</head>
<body>
${sheet}${pages}
</body>
</html>
`;
}

// Settles once every picture in doc has loaded or failed and its fonts are in, or after `ms`, whichever is first. A
// picture the page loads lazily is asked for at once, as the hidden frame never scrolls to it.
export function picturesReady(doc, ms = 10000) {
  const pics = [...doc.images].map((im) => {
    im.loading = 'eager';
    return im.complete ? null : new Promise((done) => { im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true }); });
  }).filter(Boolean);
  return Promise.race([Promise.all([...pics, doc.fonts?.ready]), new Promise((done) => (doc.defaultView || globalThis).setTimeout(done, ms))]);
}

// read(): the open model, any open edit closed first. current: the open page's name (null for the demo).
// told(text): the editor's own note of what happened, 'Printing 5 pages'.
export function bindPrintSite({ read, current, told }) {
  const button = document.getElementById('print-site');
  const withContents = bindContentsBox(button);
  button.addEventListener('click', async () => {
    const open = read(); // the words still in the edit are printed
    const [css, models] = await Promise.all([fetch('src/site.css').then((r) => r.text()), siteModels(current, open)]);
    const text = `Printing ${models.length} page${models.length === 1 ? '' : 's'}`;
    document.getElementById('page-file-note').textContent = text;
    told(text);
    document.querySelector('iframe.fe-print-frame')?.remove(); // a press before the last dialog closed
    const x = document.createElement('iframe');
    x.className = 'fe-print-frame';
    x.setAttribute('aria-hidden', 'true');
    x.tabIndex = -1;
    x.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
    x.addEventListener('load', async () => {
      await picturesReady(x.contentDocument);
      if (!x.isConnected) return;
      x.contentWindow.addEventListener('afterprint', () => x.remove(), { once: true });
      x.contentWindow.focus();
      x.contentWindow.print();
    }, { once: true });
    const flat = pageNames(models), names = foldersKept() ? folderFiles(flat.map((name) => ({ name }))).map((f) => f.name) : flat;
    x.srcdoc = printSiteHtml(models, css, open, { contents: withContents(), address: keptAddress(), names });
    document.body.append(x);
  });
}

// The Contents page box after the Print Site button, ticked unless unticked in this browser; returns on().
function bindContentsBox(button) {
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Print Site starts with a contents sheet listing every page it prints';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'print-contents';
  try { box.checked = localStorage.getItem(CONTENTS_KEY) !== '0'; } catch { box.checked = true; }
  box.addEventListener('change', () => { try { if (box.checked) localStorage.removeItem(CONTENTS_KEY); else localStorage.setItem(CONTENTS_KEY, '0'); } catch {} });
  label.append(box, ' Contents page');
  button.after(label);
  return () => box.checked;
}
