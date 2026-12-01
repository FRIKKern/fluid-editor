// Page-to-page fades on the published site (page.html and Export Site pages): the browser's
// cross-document view transitions. A browser without them loads the next page as before.
// The header, the Announcement Bar and the footer's sections get names, so when they are the same
// on both pages they hold still while the rest cross-fades (0.25 s). Visitors asking for less
// motion get the next page at once. The editor canvas never navigates, so the rules do nothing there.

// Which element holds still under which name (each name once per page).
export const TRANSITION_NAMES = [
  ['#header', 'fe-header'],
  ['.fe-announcement', 'fe-announcement'],
  ['#footer-sections', 'fe-footer'],
];

// The links the browser fades: same site, http(s), another document. A link to another site, a
// #section on this page or a non-web scheme (mailto:, tel:, javascript:) is not faded; new tabs,
// downloads and a form's send open no page here to fade into.
export function sameSiteLink(href, here) {
  try {
    const to = new URL(href, here), at = new URL(here);
    if (!/^https?:$/.test(to.protocol) || to.origin !== at.origin) return false;
    return !(to.pathname === at.pathname && to.search === at.search && (to.hash || /^\s*#/.test(href)));
  } catch { return false; }
}

const held = TRANSITION_NAMES.map(([, n]) => n);

export function viewTransitionCss() {
  return '@view-transition { navigation: auto; }\n'
    + TRANSITION_NAMES.map(([sel, n]) => `${sel} { view-transition-name: ${n}; }\n`).join('')
    + '::view-transition-group(*), ::view-transition-old(root), ::view-transition-new(root) { animation-duration: .25s; }\n'
    + `${held.map((n) => `::view-transition-old(${n})`).join(', ')} { display: none; }\n`
    + `${held.map((n) => `::view-transition-new(${n})`).join(', ')} { animation: none; }\n`
    + '@media (prefers-reduced-motion: reduce) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; } }\n';
}

// The head piece: kept with the site style rules, so a re-render of them replaces it.
export const viewTransitionHead = () => `<style data-fe-site-styles data-fe-view-transitions>${viewTransitionCss()}</style>`;
