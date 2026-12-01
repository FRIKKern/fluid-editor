// Page-to-page fades inside Export Site's one .html file (export-onefile.js; ours, not read on the oracle). The zip's
// pages fade by cross-document view transitions (view-transitions.js), which never fire inside one file, so the file's
// page switch swaps the mains inside document.startViewTransition: the same 0.25 s, the header, Announcement Bar and
// footer held still by the names view-transitions.js gives them. Both functions are written into the file as text, so
// each is self-contained.

// True when showing the page `to` from the page `from` should fade: another page, a browser with view transitions and a
// visitor who has not asked for less motion.
export function fadeWanted(win, from, to) {
  if (from === to || typeof win?.document?.startViewTransition !== 'function') return false;
  return !(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// Runs `swap` inside a view transition when the browser has them, else at once.
export function swapWithFade(win, swap) {
  const doc = win?.document;
  if (typeof doc?.startViewTransition !== 'function') { swap(); return; }
  doc.startViewTransition(swap);
}
