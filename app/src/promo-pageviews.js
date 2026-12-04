// Page views inside Export Site's one .html file (export-onefile.js; ours, not read on the oracle). The file loads once,
// so bindPromoPopup counts one page; each later switch to another page (#/about, a header link, Back) dispatches
// 'fe-page-shown' on the document, and onPageShown counts it as the zip's next page would (promo-visits.js countVisit).
// When the pop-up's terms turn met (After N pages viewed, On a return visit) it starts the pop-up's own seconds or scroll
// wait (bindPromoPopup's w.feWaitPromo). A pop-up for one page only (data-route) waits only while its page is shown.
// Runs on the page as written (PROMO_SCRIPT writes it after countVisit and qualifies), so it reads nothing else.
import { countVisit, qualifies } from './promo-visits.js';

// page: { route, missing, first } as the file's switch sends it; first is the page shown at load, which
// bindPromoPopup has counted already. Returns the visits after it.
export function onPageShown(w, box, page) {
  if (!box) return null;
  const route = String(page?.route ?? ''), missing = !!page?.missing, only = box.dataset.route;
  if (!missing && route === w.fePageRoute) return w.feVisits || null; // the page already shown counts nothing
  w.fePageRoute = missing ? null : route;
  const terms = JSON.parse(box.dataset.visits || '{}'), age = (+box.dataset.days || 0) * 864e5;
  const was = qualifies(terms, w.feVisits || { sessions: 1, pages: 1 });
  if (!missing && !page?.first) try { w.feVisits = countVisit(w.localStorage, Date.now(), age); } catch (e) {} // Page Not Found counts nothing
  const met = qualifies(terms, w.feVisits || { sessions: 1, pages: 1 }), here = only == null || (!missing && only === route);
  if (!here) w.feWaitPromo?.(false); // another page than the pop-up's own: its wait stops
  else if (met && (!was || only != null)) w.feWaitPromo?.(true); // a closed or shown pop-up has no wait to start (bindPromoPopup)
  return w.feVisits || null;
}
