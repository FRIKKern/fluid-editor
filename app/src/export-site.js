// Export Site (the developer menu, under Export HTML; ours, not read on the oracle): every page of the site as one .zip
// of .html files, each rendered as Export HTML renders it, with the CSS and scripts they share as site.css and site.js.
// The pages are the site's and each page made here that is published (page-list.js exportPages); the Export dialog's
// Publish and include hands the made pages to take with it as include. The open page goes in as it is now; every other page from its
// last Save in this browser (keyFor), else its import (app/src/pages): the rule the Pages menu marks Edited by. Each
// draws the site footer as last saved on any page (site-footer.js).
// The zip is stored (no compression), so it needs only a CRC-32 per file.
import { exportHtml, pageDescription } from './render.js';
import { demoModel } from './demo.js';
import { keyFor } from './model-key.js';
import { withSiteFooter } from './site-footer.js';
import { withSiteAnnouncement } from './announcement-bar.js';
import { withSiteHeaderFixed } from './header-fixed.js';
import { withSitePromo } from './promo-popup.js';
import { withSiteInfo } from './info-bar.js';
import { withSiteCode } from './code-injection.js';
import { DEMO_SLUG, exportPages, unpublishedPages } from './page-list.js';
import { fileName, saveFile } from './page-file.js';
import { pageNames } from './export-page-links.js';
import { missingModel } from './page-missing.js';
import { embedFonts, fontsNote } from './export-fonts.js';
import { shrinkPictures, canvasRedraw, shrinkNote } from './export-shrink.js';
import { fillPictures } from './picture-store.js';
import { shareAssets } from './export-shared.js';
import { askSiteAddress, withSitemap } from './export-sitemap.js';
import { assertExportPaths, bindFolders, folderNames, layoutFiles } from './export-folders.js';
import { bindOneFile } from './export-onefile.js';
import { withRedirects } from './url-mappings.js';
import { withFeed } from './site-feed.js';
import { withMarkdownCopies } from './export-llms.js';
import { withSearchIndex } from './export-search-index.js';
import { leftOutLine } from './export-dialog.js';

export { pageNames };

const siteSlugs = (include) => exportPages(include).map(({ slug }) => slug);
function archiveNames(models, slugs) {
  const home = slugs.indexOf('home');
  return pageNames(models, { home: home < 0 ? models.findIndex(({ file }) => file !== '404.html') : home });
}

export function siteArchiveNames(models, folders, include) {
  const names = archiveNames(models, siteSlugs(include));
  return folders ? folderNames(names) : names;
}

// Share CSS, scripts and the search index, then resolve site routes and file links in the chosen layout.
export function siteBundle(models, siteCss, slugs = [], { folders = false, address = '', mappings } = {}) {
  const names = archiveNames(models, slugs);
  const routes = new Map(slugs.map((slug, i) => [slug, names[i]]));
  const pager = { pages: models.map((m, i) => ({ slug: slugs[i], title: m.title, description: pageDescription(m) })) };
  const pages = models.map((m, i) => ({ name: names[i], text: exportHtml(m, siteCss, slugs[i] || '', pager, { rewritePageLinks: false }) }));
  const { files, saved } = shareAssets(pages, siteCss);
  const laidOut = layoutFiles(withSearchIndex(files, models, names), { folders, routes, address });
  const exportedRoutes = new Map(slugs.map((slug, i) => [slug, laidOut[i]?.name]));
  return { files: withRedirects(laidOut, mappings, exportedRoutes), saved };
}
export const siteFiles = (models, siteCss, slugs = []) => siteBundle(models, siteCss, slugs).files;

// The site footer, the Announcement Bar (announcement-bar.js) and the Promotional Pop-up (promo-popup.js) as last saved on any page.
const sited = (m, store, name) => withSiteHeaderFixed(withSiteCode(withSiteInfo(withSitePromo(withSiteAnnouncement(withSiteFooter(m, store), store), name, store), store), store), store); // and the Header's Fixed Position (header-fixed.js), the Mobile Information Bar (info-bar.js) and Code Injection's Site Header and Footer (code-injection.js)
// One page's model: the open one as given, else its last Save here, else its import (the demo for no name).
async function pageModel(name, { current, open, store }) {
  if ((name ?? null) === (current ?? null)) return open;
  try { const raw = store.getItem(keyFor(name)); if (raw) return sited(await fillPictures(JSON.parse(raw)), store, name); } catch {} // pictures from the store (picture-store.js)
  if (!name) return sited(demoModel(), store, name);
  return sited({ header: demoModel().header, ...structuredClone((await import(`./pages/${name}.js`)).PAGE) }, store, name);
}
// include: made pages not yet published to take too (exportPages).
export const siteModels = (current, open, store = globalThis.localStorage, include = []) =>
  Promise.all(exportPages(include, store).map(({ name }) => pageModel(name, { current, open, store })));

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// A stored zip of files [{ name, text }] (UTF-8 names and contents) as bytes.
export function zipFiles(files, when = new Date()) {
  assertExportPaths(files.map((f) => f?.name));
  const enc = new TextEncoder(), parts = [], central = [];
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
  const date = ((Math.max(1980, when.getFullYear()) - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = typeof f.text === 'string' ? enc.encode(f.text) : f.text, crc = crc32(data);
    const head = (sig, extra) => {
      const b = new Uint8Array(extra + name.length), v = new DataView(b.buffer);
      v.setUint32(0, sig, true);
      return { b, v };
    };
    // Local header: version 20, flag 0x0800 (UTF-8 name), method 0 (stored).
    const { b: local, v: lv } = head(0x04034b50, 30);
    lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true);
    lv.setUint16(10, time, true); lv.setUint16(12, date, true);
    lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true); lv.setUint16(28, 0, true);
    local.set(name, 30);
    const { b: cen, v: cv } = head(0x02014b50, 46);
    cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true); cv.setUint16(14, date, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true);
    cen.set(name, 46);
    parts.push(local, data); central.push(cen);
    offset += local.length + data.length;
  }
  const cenSize = central.reduce((s, b) => s + b.length, 0);
  const end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, cenSize, true); ev.setUint32(16, offset, true);
  const all = [...parts, ...central, end], out = new Uint8Array(offset + cenSize + 22);
  let at = 0;
  for (const b of all) { out.set(b, at); at += b.length; }
  return out;
}

// The zip's note: 'Exported site.zip, 6 pages, 6 Markdown copies, 212 KB', and how much smaller one shared site.css and
// site.js make it.
export function zipNote(name, pages, size, saved, copies = 0) {
  const kb = (n) => `${Math.max(1, Math.round(n / 1024)).toLocaleString('en-US')} KB`;
  const was = size + Math.max(0, saved);
  return `Exported ${name}, ${pages} page${pages === 1 ? '' : 's'}, ${copies ? `${copies} Markdown cop${copies === 1 ? 'y' : 'ies'}, ` : ''}${kb(size)}${saved > 0 ? ` (${kb(was)} with the site CSS and scripts in every page)` : ''}`;
}

// Every page's file as Export Site writes it, the open model as given: { files, saved, shrunk, sum } (pages first, then
// site.css and site.js; shrunk and sum feed shrinkNote and fontsNote). Preview Export opens the same files (export-preview.js).
// The site CSS and every page's model as Export Site takes them (Page Not Found last), pictures made smaller: { css, models, shrunk }.
// routes: the single file's Page Not Found, filled from its #/address (missing-route.js).
export async function siteExportModels(open, current, { routes = false, include = [] } = {}) {
  const css = await (await fetch('src/site.css')).text();
  // Each page's large data: pictures go in smaller (export-shrink.js); the pages themselves keep the originals.
  const shrunk = { count: 0, before: 0, after: 0, webp: 0, webpBefore: 0, webpAfter: 0, phones: 0 }, models = [];
  const missing = missingModel('', { files: routes || (({ name }) => `/${name ?? DEMO_SLUG}`), routes });
  for (const m of [...await siteModels(current, open, undefined, include), missing]) {
    const { model: small, ...got } = await shrinkPictures(m, canvasRedraw);
    models.push(small);
    for (const k of Object.keys(shrunk)) shrunk[k] += got[k] || 0;
  }
  return { css, models, shrunk };
}
export async function siteExport(open, current, options = {}) {
  const { css, models, shrunk } = await siteExportModels(open, current, { include: options.include });
  const { files, saved } = siteBundle(models, css, siteSlugs(options.include), options);
  // Each page's fonts go inside it as Export HTML puts them (export-fonts.js); the note counts every font met.
  const sum = { fonts: [], left: [], full: false, kept: 0, all: 0, saved: 0 };
  const shared = files.find((x) => x.name === 'site.css')?.text || ''; // the pages' CSS, read for the font weights they use
  for (const f of files.slice(0, models.length)) {
    const got = await embedFonts(f.text, fetch, shared);
    f.text = got.html;
    sum.fonts.push(...got.fonts.filter((n) => !sum.fonts.includes(n)));
    sum.left.push(...got.left.filter((n) => !sum.left.includes(n)));
    sum.full ||= got.full;
    for (const k of ['kept', 'all', 'saved']) sum[k] += got[k];
  }
  return { files, saved, shrunk, sum, models };
}

// read(): the open model, any open edit closed first. current: the open page's name (null for the demo).
// told(text): the editor's own note of what happened. The press first asks for the site's address (export-sitemap.js):
// Cancel writes nothing. Each page also goes in as Markdown beside its .html, with llms.txt listing them (export-llms.js);
// with an address the zip also holds sitemap.xml, robots.txt and feed.xml (site-feed.js) and each
// page names its address and the feed.
// With Folders ticked (export-folders.js) each page goes in a folder of its own, its links made relative. The One file
// button beside it saves the whole site as one .html instead (export-onefile.js). check(names, button), when given, looks
// the pages over first (export-check.js) and gives false to stop. URL Mappings typed in the dialog add _redirects and a
// page per old path (url-mappings.js), before the sitemap so it leaves them out.
export function bindExportSite({ read, current, told, check }) {
  const button = document.getElementById('export-site');
  bindOneFile(button, { read, current, told });
  const folders = bindFolders(button);
  button.addEventListener('click', async () => {
    const open = read(); // the words still in the edit go in the file
    if (check && !(await check(exportPages().map(({ name }) => name ?? null), button))) return;
    const inFolders = folders();
    const asked = await askSiteAddress({ back: button, pages: await siteExportNames(open, current, inFolders) });
    if (asked === null) return;
    const { text } = await writeSiteZip(open, current, { folders: inFolders, ...asked });
    document.getElementById('page-file-note').textContent = text;
    told(text);
  });
}

// Export Site's page files for the open model, laid out with or without Folders (URL Mappings checks its old paths with them).
export const siteExportNames = async (open, current, folders, include = []) =>
  siteArchiveNames([...await siteModels(current, open, undefined, include), missingModel('', { files: true })], folders, include);

// Export Site's zip, saved: { name, pages, titles, leftOut, copies, llms, sitemap, feed, bytes, text }. address and mappings as
// askSiteAddress (or the Export dialog, export-dialog.js) gives them; include: the made pages to take though not yet published.
// titles: each page's title in the zip, Page Not Found last; leftOut: the titles of the made pages it goes without; copies:
// its Markdown copies; bytes: the zip's size. text is the editor's note, with sizes, fonts and pictures made smaller, and
// the pages left out; the Export dialog says the same in plain words (siteMoreLine).
export async function writeSiteZip(open, current, { folders = false, address = '', mappings, include = [] } = {}) {
  const names = await siteExportNames(open, current, folders, include);
  const { files: html, saved, shrunk, sum, models } = await siteExport(open, current, { folders, address, mappings, include });
  const pages = withMarkdownCopies(html, models, address);
  const ids = exportPages(include).map(({ name }) => name);
  const taken = new Set(include), leftOut = unpublishedPages().filter((p) => !taken.has(p.name)).map((p) => p.title);
  const home = models[names.indexOf('index.html')];
  const siteTitle = home?.header?.title || home?.title || 'Site';
  const files = address ? withFeed(withSitemap(pages, address, ids, globalThis.localStorage, models), models, address, siteTitle, ids) : pages;
  const zip = zipFiles(files);
  const name = saveFile(zip, fileName(siteTitle, 'zip'), 'application/zip');
  const has = (n) => files.some((f) => f.name === n);
  const copies = files.filter((f) => f.name.endsWith('.md')).length;
  const left = leftOutLine(leftOut), note = zipNote(name, models.length, zip.length, saved, copies);
  const text = `${note}${left ? `; ${left}` : ''}${shrinkNote(shrunk)}${fontsNote(sum)}`;
  const titles = models.map((m) => m.title || 'Untitled');
  return { name, pages: models.length, titles, leftOut, copies, llms: has('llms.txt'), sitemap: has('sitemap.xml'), feed: has('feed.xml'), bytes: zip.length, text };
}
