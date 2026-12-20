// Print Site (the developer menu, under Export Site; ours, not read on the oracle): every page Export Site writes, in the
// Pages menu's order, the open page as it is now and the others from their last Save here, else their import (siteModels
// in export-site.js). They go into one hidden frame, one after another, each on a new sheet under an <h1> of its title and
// with the site footer, then the frame's print dialog opens, so the whole site prints or saves as one PDF. The published
// page's print rules (site.css @media print) apply; hidden sections stay out (section-hide.js). No page scripts run in it.
import { printPageHtml, escapeHtml } from './render.js';
import { siteStylesHead } from './site-style-packs.js';
import { NO_SCRIPT_CSP } from './raw-held.js';
import { htmlLangAttrs, pageLang } from './page-seo.js';
import { siteArchiveNames, siteModels, pageNames } from './export-site.js';
import { exportPages } from './page-list.js';
import { siteAddress, keptAddress } from './export-sitemap.js';
import { keptFolders, folderNames } from './export-folders.js';
import { contentsEntries, contentsHtml, CONTENTS_CSS } from './print-contents.js';
import { pageQrHtml, PRINT_QR_CSS } from './print-site-qr.js';
import { htmlAttrs, htmlTags } from './html-tags.js';
import { decodeHtmlAttribute } from './html-attribute-entities.js';

// The 'Contents page' tick beside Print Site, kept in this browser: on unless turned off.
const CONTENTS_KEY = 'fluid-editor:print-contents:v1';
const keptContents = () => { try { return localStorage.getItem(CONTENTS_KEY) !== 'off'; } catch { return true; } };

// Each page starts a sheet; the first needs no break of its own.
export const PRINT_CSS = '.fe-print-page { break-before: page; }\n.fe-print-page:first-child { break-before: auto; }\n'
  + '.fe-print-title { margin: 0; padding: 24px 4%; font: 600 28px/1.2 sans-serif; color: #000; background: #fff; }';

function* pageIds(bodies) {
  for (const body of bodies) {
    for (const { name, attrs } of htmlTags(body)) {
      const fields = htmlAttrs(attrs);
      if (fields.has('id')) yield decodeHtmlAttribute(fields.get('id').value);
      if (name === 'a' && fields.has('name')) yield decodeHtmlAttribute(fields.get('name').value);
    }
  }
}

// One document holding every page model given, in order. `open` (the open page) gives the language, the site title the
// print dialog names the file by, and the Site Styles every page is drawn with. With more than one page a contents sheet
// (print-contents.js) comes first, unless `contents` is false; `address` is Export Site's, `date` the words it is dated.
// With an address each page ends with a QR code of its own address (print-site-qr.js); with `folders` (Export Site's
// Folders choice) the addresses are the folders' (https://example.com/about/), as the exported canonical links are.
export function printSiteHtml(models, siteCss, open = models[0] || {}, { contents = true, address = '', date = '', folders = false, names = address ? (folders ? folderNames(pageNames(models)) : pageNames(models)) : [] } = {}) {
  const bodies = models.map(printPageHtml);
  const entries = contents && models.length > 1 ? contentsEntries(models, address, folders, pageIds(bodies), names) : [];
  const sheet = entries.length ? `${contentsHtml(entries, { title: open.header?.title }, date)}\n` : '';
  const qrs = models.map((m, i) => (address ? pageQrHtml(address, names[i]) : ''));
  const pages = sheet + models.map((m, i) => `<section class="fe-print-page"${entries[i] ? ` id="${entries[i].id}"` : ''}>\n<h1 class="fe-print-title">${escapeHtml(m.title || 'Page')}</h1>\n${bodies[i]}\n${qrs[i] ? `${qrs[i]}\n` : ''}</section>`).join('\n');
  return `<!doctype html>
<html ${htmlLangAttrs(open)}>
<head>
<meta charset="utf-8">
${NO_SCRIPT_CSP}
<title>${escapeHtml(open.header?.title || 'Site')}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;1,400&display=swap">
<style>${siteCss}</style>
${siteStylesHead(open.siteStyles)}
<style>${PRINT_CSS}${sheet ? `\n${CONTENTS_CSS}` : ''}${qrs.some(Boolean) ? `\n${PRINT_QR_CSS}` : ''}</style>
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

// Both print commands use the same document and wait for the same assets. Closing Preview can
// remove the frame while its pictures load, before it has a chance to open the print dialog.
function printFrame(html, isCurrent, done, failed) {
  const x = document.createElement('iframe');
  x.className = 'fe-print-frame';
  x.setAttribute('aria-hidden', 'true');
  x.tabIndex = -1;
  x.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
  x.addEventListener('load', async () => {
    if (!x.isConnected) return;
    try {
      await picturesReady(x.contentDocument);
      if (!x.isConnected) return;
      x.contentWindow.addEventListener('afterprint', () => { x.remove(); done?.(); }, { once: true });
      x.contentWindow.focus();
      // Focus can run handlers that start a different print or close Preview.
      if (isCurrent() && x.isConnected) x.contentWindow.print();
    } catch {
      x.remove();
      if (isCurrent()) failed();
    }
  }, { once: true });
  x.srcdoc = html;
  document.body.append(x);
  return x;
}

async function printStyles() {
  const response = await fetch('src/site.css');
  if (!response.ok) throw new Error('Missing print styles');
  return response.text();
}

// Only a published page gets a QR code. The home page and duplicate names depend on the whole
// archive, even when printing just the current page. siteModels returns the open model by identity.
async function pagePrintOptions(current, open) {
  const address = siteAddress(keptAddress());
  if (!address || !exportPages().some(({ name }) => name === (current ?? null))) return {};
  const folders = keptFolders(), models = await siteModels(current, open), index = models.indexOf(open);
  if (index < 0) return {};
  return { address, folders, names: [siteArchiveNames(models, folders)[index]] };
}

// read(): the open model, any open edit closed first. current: the open page's name (null for the demo).
// told(text): the editor's own note of what happened, 'Printing 5 pages'.
export function bindPrintSite({ read, current, told, failed }) {
  const tick = document.getElementById('print-contents');
  if (tick) {
    tick.checked = keptContents();
    tick.addEventListener('change', () => { try { localStorage.setItem(CONTENTS_KEY, tick.checked ? 'on' : 'off'); } catch {} });
  }
  const problem = () => failed("Couldn't prepare the printout. Try printing again.");
  // Preview prints only the page being edited, including unpublished pages.
  const page = document.getElementById('print-page');
  let pending = null;
  const cancel = () => {
    if (!pending) return;
    pending.frame?.remove();
    pending = null;
    page.removeAttribute('aria-disabled');
    page.textContent = 'Print page';
  };

  // Retire the previous frame before waiting for styles or models. Its images may finish first.
  let request = 0;
  const begin = () => {
    cancel();
    document.querySelector('iframe.fe-print-frame')?.remove();
    return ++request;
  };
  document.getElementById('print-site').addEventListener('click', async () => {
    const job = begin();
    try {
      const open = read(); // the words still in the edit are printed
      const [css, models] = await Promise.all([printStyles(), siteModels(current, open)]);
      if (job !== request) return;
      const text = `Printing ${models.length} page${models.length === 1 ? '' : 's'}`;
      document.getElementById('page-file-note').textContent = text;
      told(text);
      const date = new Date().toLocaleDateString(pageLang(open), { year: 'numeric', month: 'long', day: 'numeric' });
      const folders = keptFolders(), address = siteAddress(keptAddress()) || '';
      const names = address ? siteArchiveNames(models, folders) : [];
      const html = printSiteHtml(models, css, open, { contents: keptContents(), address, date, folders, names });
      printFrame(html, () => job === request, null, problem);
    } catch { if (job === request) problem(); }
  });

  page.addEventListener('click', async () => {
    if (pending) return;
    begin();
    const job = pending = {};
    page.setAttribute('aria-disabled', 'true');
    page.textContent = 'Preparing…';
    const error = () => { if (pending === job) { cancel(); problem(); } };
    try {
      const open = read();
      const [css, options] = await Promise.all([printStyles(), pagePrintOptions(current, open)]);
      if (pending !== job) return;
      job.frame = printFrame(printSiteHtml([open], css, open, options), () => pending === job, () => {
        if (pending !== job) return;
        cancel();
        page.focus({ preventScroll: true });
      }, error);
    } catch { error(); }
  });
  return cancel;
}
