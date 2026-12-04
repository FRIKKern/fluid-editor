// Page Not Found (ours; the oracle's not-found page was not read). page.html opened at an address that names no page
// draws this instead of the demo: the site header, one section with a heading, a line and the site's pages as links,
// named as the Pages menu names them (page-list.js). The tab reads Page Not Found and the head carries robots noindex
// (pageMetaHtml). Export Site adds the same page as 404.html (file), which a host serves for a missing address.
// files: the links name the exported .html files (Export Site) rather than page.html's addresses. Above the list,
// 'Did you mean About?' and a Search the site box (missing-search.js). routes: Export Site's single file, whose box and
// Did you mean are filled from its #/address as the page shows (missing-route.js).
import { demoModel } from './demo.js';
import { sitePages } from './page-list.js';
import { escapeHtml } from './render.js';
import { missingHref as hrefFor, missingSearchHtml } from './missing-search.js';

export const MISSING_TITLE = 'Page Not Found';

export function missingModel(name = '', { files = false, routes = false } = {}) {
  const links = sitePages().map((p) => `<li><a href="${escapeHtml(hrefFor(p, files))}">${escapeHtml(p.title)}</a></li>`).join('');
  const html = `<h1 style="white-space:pre-wrap;">${MISSING_TITLE}</h1>`
    + `<p style="white-space:pre-wrap;">The page${name ? ` “${escapeHtml(name)}”` : ''} could not be found.</p>`
    + missingSearchHtml(name, sitePages(), files, { routes })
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
