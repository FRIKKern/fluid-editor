// Page Not Found (ours; the oracle's not-found page was not read). page.html opened at an address that names no page
// draws this instead of the demo: the site header, one section with a heading, a line and the site's pages as links,
// named as the Pages menu names them (page-list.js). The tab reads Page Not Found and the head carries robots noindex
// (pageMetaHtml). Export Site adds the same page as 404.html (file), which a host serves for a missing address.
// files: the links name the exported .html files (Export Site) rather than page.html's addresses. Above the list the
// closest pages by name and a Search the site box over the pages' words (missing-search.js); models: the site's pages'
// models in sitePages order (Export Site's own), else the imported pages and the demo.
import { demoModel } from './demo.js';
import { missingSearchHtml } from './missing-search.js';
import { PAGE as ABOUT } from './pages/about.js';
import { PAGE as CONTACT } from './pages/contact.js';
import { PAGE as HOME } from './pages/home.js';
import { PAGE as SERVICES } from './pages/services.js';
import { sitePages } from './page-list.js';
import { fileName } from './page-file.js';
import { escapeHtml } from './render.js';

export const MISSING_TITLE = 'Page Not Found';

const hrefFor = ({ name, title }, files) => (files ? fileName(title, 'html') : name ? `/${name}` : 'page.html');

const IMPORTED = { about: ABOUT, contact: CONTACT, home: HOME, services: SERVICES };
const TEXT_KEYS = new Set(['html', 'text', 'label', 'title', 'caption', 'description']);
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
// A page's words as a visitor reads them: every block's text, tags out, entities read, at most 4000 letters.
export function pageWords(model) {
  const out = [];
  const walk = (v, key) => {
    if (typeof v === 'string') { if (TEXT_KEYS.has(key)) out.push(v); return; }
    if (Array.isArray(v)) { v.forEach((x) => walk(x, key)); return; }
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(model?.sections || [], '');
  return out.join(' ').replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e.toLowerCase()] ?? all))
    .replace(/\s+/g, ' ').trim().slice(0, 4000);
}

export function missingModel(name = '', { files = false, models = null } = {}) {
  const index = sitePages().map((p, k) => ({
    name: p.name, title: p.title, link: hrefFor(p, files),
    href: files ? fileName(p.title, 'html') : p.name ? `page.html?page=${p.name}` : 'page.html',
    words: pageWords(models ? models[k] : p.name ? IMPORTED[p.name] : demoModel()),
  }));
  const links = sitePages().map((p) => `<li><a href="${escapeHtml(hrefFor(p, files))}">${escapeHtml(p.title)}</a></li>`).join('');
  const html = `<h1 style="white-space:pre-wrap;">${MISSING_TITLE}</h1>`
    + `<p style="white-space:pre-wrap;">The page${name ? ` “${escapeHtml(name)}”` : ''} could not be found.</p>`
    + missingSearchHtml(name, index, files)
    + '<p style="white-space:pre-wrap;">Or try one of these:</p>'
    + `<ul>${links}</ul>`;
  const area = (a) => ({ area: a, z: 1, justify: 'flex-start', align: 'flex-start' });
  return {
    header: demoModel().header,
    title: MISSING_TITLE,
    noindex: true,
    file: '404.html',
    sections: [{
      id: 'page-not-found', theme: '', height: 'custom', valign: 'middle', contentWidth: 'wide', halign: 'center',
      bgWidth: 'full-bleed', customHeight: 0, gap: 11, rows: { mobile: 10, desktop: 12 },
      blocks: [{ id: 'page-not-found-text', type: 'text', html, layout: { mobile: area([1, 2, 11, 10]), desktop: area([2, 4, 12, 22]) } }],
    }],
  };
}
