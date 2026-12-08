// Export Site's Folders choice (ours, the usual static-site layout): beside the Export Site button, kept in this browser.
// With it on, the zip holds index.html for the home page and <page>/index.html for every other page (about.html becomes
// about/index.html, a -2 name its own folder), so a static host opens them at /about/. 404.html, site.css and site.js
// stay at the top. Each file's links to the site's files (header nav, text links, Buttons, ?find links, site.css,
// site.js) are written relative to its own folder, so the site also opens from the unzipped folder.
import { fileOf } from './export-preview.js';
import { rewriteExportLinkAttributes } from './export-page-links.js';

const FOLDERS_KEY = 'fluid-editor:export-folders:v1';

// A file's folder name: the first page is index.html, every other page but 404.html goes in a folder of its name.
const placeOf = (name, first) => (name === first ? 'index.html'
  : name.endsWith('.html') && name !== '404.html' ? `${name.replace(/\.html$/, '')}/index.html` : name);

// How a file in folder `from` ('' or 'about/') names `to`: a folder's index.html by its folder ('../contact/', './').
const relative = (from, to) => {
  const up = from ? '../'.repeat(from.split('/').length - 1) : '';
  const target = to === 'index.html' ? '' : to.replace(/(^|\/)index\.html$/, '$1');
  return `${up}${target}` || './';
};

// Export Site's files [{ name, text }] (pages first) laid out as folders, each link to another of them made relative.
// Anything else (off-site addresses, #parts, pictures inside the page) is left as it is.
export function folderFiles(files) {
  const names = files.map((f) => f.name), first = names.find((n) => n.endsWith('.html') && n !== '404.html');
  const place = Object.fromEntries(names.map((n) => [n, placeOf(n, first)]));
  return files.map((f) => {
    const name = place[f.name], from = name.slice(0, name.lastIndexOf('/') + 1);
    if (typeof f.text !== 'string' || !f.name.endsWith('.html')) return { ...f, name };
    const text = rewriteExportLinkAttributes(f.text, (href) => {
      const to = fileOf(href, names);
      if (!to) return null;
      const cut = href.search(/[?#]/);
      return `${relative(from, place[to.name])}${cut < 0 ? '' : href.slice(cut)}`;
    });
    return { ...f, name, text };
  });
}

// Whether the Folders box is ticked in this browser (Print Site's addresses follow it, print-site.js).
export const keptFolders = () => { try { return localStorage.getItem(FOLDERS_KEY) === '1'; } catch { return false; } };

// Export Site's page file names (pages first, the home page first of all) as Folders lays them out: index.html, about/index.html.
export const folderNames = (names) => folderFiles(names.map((name) => ({ name }))).map((f) => f.name);

// The Folders box after the Export Site button; returns on(): whether it is ticked now.
export function bindFolders(button = document.getElementById('export-site')) {
  const label = document.createElement('label');
  label.className = 'dev-check';
  label.title = 'Export Site puts each page in a folder of its own (about/index.html), so it opens at /about/ on a static host';
  const box = document.createElement('input');
  box.type = 'checkbox'; box.id = 'export-folders';
  try { box.checked = localStorage.getItem(FOLDERS_KEY) === '1'; } catch {}
  box.addEventListener('change', () => { try { if (box.checked) localStorage.setItem(FOLDERS_KEY, '1'); else localStorage.removeItem(FOLDERS_KEY); } catch {} });
  label.append(box, ' Folders');
  button.after(label);
  return () => box.checked;
}
