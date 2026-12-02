// Page-to-page fades on the published site and an exported one (ours, as current site builders do; not read on the
// oracle). A link to another page of the same site cross-fades the two pages in 0.25 s through the browser's
// cross-document view transitions, and the header, the Announcement Bar and the footer's sections hold still: each is
// named, so the browser keeps it in place and swaps it at once. Back and Forward fade too. A browser without view
// transitions loads the next page as before; a visitor who asks for less motion gets it at once. The browser only fades
// what sameSiteLink calls a fade: another page of this site. A link to another site, a #section on this page, a new
// tab, a download or a form's send is not faded. The rules ride in siteStylesHead (site-style-packs.js); the editor
// canvas and Preview never navigate, so nothing fades there.

// The parts that hold still, by selector: the header, the Announcement Bar, the footer's sections (render.js).
export const TRANSITION_NAMES = { 'fe-header': '#header', 'fe-announcement': '.fe-announcement', 'fe-footer': '#footer-sections' };

export function viewTransitionCss() {
  const names = Object.entries(TRANSITION_NAMES);
  return '@view-transition { navigation: auto; }\n'
    + names.map(([n, sel]) => `${sel} { view-transition-name: ${n}; }\n`).join('')
    + '::view-transition-group(root), ::view-transition-old(root), ::view-transition-new(root) { animation-duration: .25s; }\n'
    + names.map(([n]) => `::view-transition-old(${n}) { animation: none; opacity: 0; } ::view-transition-new(${n}) { animation: none; }\n`).join('')
    + '@media (prefers-reduced-motion: reduce) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none; } }\n';
}

// The head's style element for the rules, swapped with the site styles (data-fe-site-styles).
export const viewTransitionHead = () => `<style data-fe-site-styles data-fe-view-transitions>${viewTransitionCss()}</style>`;

// True when following `href` from the page at `here` goes to another page of the same site, the one move that fades.
const PAGE_PROTOCOLS = new Set(['http:', 'https:', 'file:']);
export function sameSiteLink(href, here) {
  const h = String(href ?? '').trim();
  if (!h || h.startsWith('#')) return false;
  let to, from;
  try { from = new URL(here); to = new URL(h, from); } catch { return false; }
  if (!PAGE_PROTOCOLS.has(to.protocol) || to.protocol !== from.protocol) return false;
  if (to.protocol !== 'file:' && to.origin !== from.origin) return false;
  return to.pathname !== from.pathname || to.search !== from.search; // only the #part moved: the same page
}
