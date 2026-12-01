// Print Site (the developer menu, under Export Site; ours, not read on the oracle): every page Export Site writes, in the
// Pages menu's order, the open page as it is now and the others from their last Save here, else their import (siteModels
// in export-site.js). They go into one hidden frame, one after another, each on a new sheet under an <h1> of its title and
// with the site footer, then the frame's print dialog opens, so the whole site prints or saves as one PDF. The published
// page's print rules (site.css @media print) apply; hidden sections stay out (section-hide.js). No page scripts run in it.
// A site of more than one page starts with a contents sheet (print-contents.js) linking to each page's part; the
// 'Contents page' tick beside the button, kept in this browser, leaves it out.
import { printPageHtml, escapeHtml } from './render.js';
import { siteStylesHead } from './site-style-packs.js';
import { htmlLangAttrs, pageLang } from './page-seo.js';
import { siteModels, pageNames } from './export-site.js';
import { keptAddress, pageAddress } from './export-sitemap.js';
import { contentsEntries, contentsHtml, CONTENTS_CSS } from './print-contents.js';

// Each page starts a sheet; the first needs no break of its own.
export const PRINT_CSS = '.fe-print-page { break-before: page; }\n.fe-print-page:first-child { break-before: auto; }\n'
  + '.fe-print-title { margin: 0; padding: 24px 4%; font: 600 28px/1.2 sans-serif; color: #000; background: #fff; }';

// One document holding every page model given, in order. `open` (the open page) gives the language, the site title the
// print dialog names the file by, and the Site Styles every page is drawn with. With more than one model and `contents`
// on, a contents sheet comes first; addresses[i] is page i's address, when the site has one.
export function printSiteHtml(models, siteCss, open = models[0] || {}, { contents = true, addresses = [], date = new Date() } = {}) {
  const sheet = contents && models.length > 1 ? `${contentsHtml(contentsEntries(models, addresses), { title: open.header?.title, lang: pageLang(open) }, date)}\n` : '';
  const pages = sheet + models.map((m, i) => `<section class="fe-print-page" id="print-${i + 1}">\n<h1 class="fe-print-title">${escapeHtml(m.title || 'Page')}</h1>\n${printPageHtml(m)}\n</section>`).join('\n');
  return `<!doctype html>
<html ${htmlLangAttrs(open)}>
<head>
<meta charset="utf-8">
<title>${escapeHtml(open.header?.title || 'Site')}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;1,400&display=swap">
<style>${siteCss}</style>
${siteStylesHead(open.siteStyles)}
<style>${PRINT_CSS}${sheet ? `\n${CONTENTS_CSS}` : ''}</style>
</head>
<body>
${pages}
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

const CONTENTS_KEY = 'fluid-editor:print-contents:v1'; // '0': the 'Contents page' tick is off

// read(): the open model, any open edit closed first. current: the open page's name (null for the demo).
// told(text): the editor's own note of what happened, 'Printing 5 pages'.
export function bindPrintSite({ read, current, told }) {
  const button = document.getElementById('print-site');
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Print Site starts with a contents page listing every page it prints';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'print-contents';
  try { box.checked = localStorage.getItem(CONTENTS_KEY) !== '0'; } catch { box.checked = true; }
  box.addEventListener('change', () => { try { if (box.checked) localStorage.removeItem(CONTENTS_KEY); else localStorage.setItem(CONTENTS_KEY, '0'); } catch {} });
  label.append(box, ' Contents page');
  button.after(label);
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
    const base = keptAddress();
    const addresses = base ? pageNames(models).map((n) => pageAddress(base, n)) : [];
    x.srcdoc = printSiteHtml(models, css, open, { contents: box.checked, addresses });
    document.body.append(x);
  });
}
