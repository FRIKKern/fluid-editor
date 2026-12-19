// Page Not Found in Export Site's single file (export-onefile.js; ours, not read on the oracle). That file's Page Not Found
// is written once at export, from no address, so the address the visitor typed (#/abuot) is read as the page shows: its
// words fill the Search the site box, whose matches are drawn, and 'Did you mean About?' links the closest pages, as
// page.html and the zip's 404.html do (missing-search.js). Each switch to another unknown #/route works them out again.

// The missing address as words: '/opening-hours' is 'opening hours'; '' when it holds none ('/12', '/-').
// missing-search.js offers it too, and the single file's script holds this text.
export function wordsOf(address) {
  let s = String(address ?? '');
  try { s = decodeURIComponent(s); } catch {}
  s = s.toLowerCase();
  // The part from the first ? or # after the last line break goes, as /[?#].*$/ cut it (. stops at a line break), read
  // back from the end once: that pattern retried at every ? and # before a line break, the square of the length.
  let cut = s.length;
  for (let i = s.length - 1; i >= 0; i--) {
    const c = s[i];
    if (c === '\n' || c === '\r' || c === '\u2028' || c === '\u2029') break;
    if (c === '?' || c === '#') cut = i;
  }
  s = s.slice(0, cut).replace(/\.html?$/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return s.split(' ').filter((w) => /\p{L}/u.test(w)).join(' ');
}

// The words of a single file's #/route: '#/abuot' is 'abuot'; '' for no route, one of only digits ('#/12') or a #part.
export function routeName(hash) {
  const h = String(hash ?? '');
  return h.startsWith('#/') ? wordsOf(h.slice(2)) : '';
}

// Runs in the file, from the script missing-search.js writes after the box: at each page shown and each #/route the
// file's pages do not name, it fills the box (the box's own input handler draws the matches) and the Did you mean line,
// from the rows already in the markup (each row's link is a page's #/route and title). Its helpers come in as arguments.
export function bindMissingRoute(doc, win, script, nearPages, routeName) {
  const root = script.parentNode, form = root.querySelector('.fe-missing-search'), near = root.querySelector('.fe-missing-near');
  const box = form && form.querySelector('input[type="search"]');
  if (!box || !near) return;
  const known = (route) => [].some.call(doc.querySelectorAll('main[data-page]:not([data-missing])'), (m) => m.getAttribute('data-page') === route);
  const fill = () => {
    const h = win.location.hash;
    if (!h.startsWith('#/')) return; // #page (Skip to content) leaves the page as it is
    let route = h.slice(2);
    try { route = decodeURIComponent(route); } catch {}
    if (known(route)) return;
    box.value = routeName(h);
    box.dispatchEvent(new win.Event('input'));
    const links = [...form.querySelectorAll('.fe-missing-hit-link')];
    const rows = links.map((a) => ({ name: (a.getAttribute('href') || '').slice(2), title: a.textContent }));
    const names = nearPages(box.value, rows);
    near.textContent = '';
    near.style.display = names.length ? '' : 'none';
    if (!names.length) return;
    near.append('Did you mean ');
    names.forEach((n, k) => {
      if (k) near.append(k === names.length - 1 ? ' or ' : ', ');
      const a = links[rows.findIndex((r) => r.name === n)].cloneNode(true);
      a.className = 'fe-missing-near-link';
      near.append(a);
    });
    near.append('?');
  };
  doc.addEventListener('fe-page-shown', fill);
  win.addEventListener('hashchange', fill);
}
