// Page Not Found in Export Site's single file (ours, not read on the oracle): the file holds Page Not Found once, written
// at export from no address, so its 'Did you mean' and Search the site box are worked out in the file from the #/route
// the visitor typed (#/abuot offers About, the box filled with abuot and its matches drawn), with the same wordsOf and
// editDistance as page.html and the zip's 404.html (missing-search.js). The box's form carries an onreset handler
// (missingSearchHtml with routes) that hands it to showRoute; ROUTE_SCRIPT, in the file's script, resets the form each
// time Page Not Found shows and on each switch to another unknown route.
import { editDistance, farness, nearPages, wordsOf } from './missing-search.js';

// The #/route as words: '#/abuot' is 'abuot'; '' for '#/12', no route or a hash that is no route.
export function routeName(hash) {
  const h = String(hash ?? '');
  return h.startsWith('#/') ? wordsOf(h.slice(2)) : '';
}

// Runs in the file: fills the box with the route's words (its inline oninput draws the matching rows) and writes the
// 'Did you mean' line above the form from the rows' pages, each link the row's #/page.
export function showRoute(form, hash, { routeName, nearPages }) {
  const doc = form.ownerDocument, said = routeName(hash), box = form.querySelector('input[name="q"]');
  if (box) { box.value = said; box.dispatchEvent(new doc.defaultView.Event('input')); }
  let line = form.previousElementSibling;
  if (!line || !line.classList.contains('fe-missing-near')) {
    line = doc.createElement('p'); line.className = 'fe-missing-near'; line.style.whiteSpace = 'pre-wrap';
    form.before(line);
  }
  const pages = [...form.querySelectorAll('.fe-missing-hit[data-name]')].map((li) => {
    const a = li.querySelector('a');
    return { name: li.dataset.name, title: a.textContent, to: a.getAttribute('href') };
  });
  const near = nearPages(said, pages).map((n) => pages.find((p) => p.name === n));
  const parts = [];
  near.forEach((p, k) => {
    if (k) parts.push(k === near.length - 1 ? ' or ' : ', ');
    const a = doc.createElement('a');
    a.className = 'fe-missing-near-link'; a.setAttribute('href', p.to); a.textContent = p.title;
    parts.push(a);
  });
  line.replaceChildren(...(near.length ? ['Did you mean ', ...parts, '?'] : []));
  line.hidden = !near.length;
}

// Runs in the file after its page switching: Page Not Found's forms reset when it shows (fe-page-shown) and when the
// address moves from one unknown route to another (no fe-page-shown, the same main stays), and once at load.
function watchRoutes(doc, win) {
  // A hash that is no #/route (the first page, or #page from Skip to content) moves nothing here.
  const known = () => {
    const h = win.location.hash;
    if (!h.startsWith('#/')) return true;
    let r = null;
    try { r = decodeURIComponent(h.slice(2)); } catch {}
    return [...doc.querySelectorAll('main[data-page]:not([data-missing])')].some((m) => m.dataset.page === r);
  };
  const redraw = (on) => {
    const m = doc.querySelector('main[data-missing]');
    if (m && (on || !m.hidden)) for (const f of m.querySelectorAll('form[onreset]')) f.reset();
  };
  doc.addEventListener('fe-page-shown', (e) => { if (e.detail?.missing) redraw(true); });
  win.addEventListener('hashchange', () => { if (!known()) redraw(false); });
  redraw(false);
}

export const ROUTE_SCRIPT = `(() => { const editDistance = ${editDistance};
${wordsOf}
${farness}
${nearPages}
const routeName = ${routeName};
const showRoute = ${showRoute};
window.__feMissingRoute = (form) => showRoute(form, location.hash, { routeName, nearPages });
(${watchRoutes})(document, window);
})();`;
