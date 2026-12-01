// A published header with more nav links than fit puts the rest under a More menu (ours, as site headers' overflow
// menus do) before it falls back to the phone menu. header-fit.js asks this when the header's row is too wide: the
// links that do not fit leave the nav, last first, and a More button at the nav's end opens a small menu of them.
// Only when not even one link and More fit does the header collapse to the phone menu, which keeps every link.
// Each function here is written into the page as text (HEADER_FIT_SCRIPT), so none names anything outside itself.

// How many links stay in the nav: all of them when they fit in room, else as many as fit beside a More button of
// moreWidth, else 0 (the phone menu). Each width holds its link and one gap; room is the nav's links' width plus one gap.
export function fitLinks(widths, room, moreWidth) {
  let sum = 0;
  for (const w of widths) sum += w;
  if (widths.length && sum <= room) return widths.length;
  let n = 0, used = moreWidth;
  while (n < widths.length && used + widths[n] <= room) used += widths[n++];
  return n;
}

// The More button and its menu, hidden until links move into it; bindHeaderMore fills the menu.
export function moreHtml() {
  return '<div class="header-more" hidden><button class="header-more-button" type="button" aria-expanded="false" aria-controls="header-more-menu">More</button><div class="header-more-menu" id="header-more-menu" hidden></div></div>';
}

// Puts the More menu at the end of the header's nav and returns { reset, fold } for header-fit.js: reset brings every
// link back and hides More; fold(over) moves links into More until the row is over pixels narrower, and says false
// when even one link and More do not fit. The menu holds a copy of each link (class header-more-item, which
// nav-spy.js marks too), shown for the links that moved; the current page's mark comes with the copy.
// fit is fitLinks, html is moreHtml(); add is the window's addEventListener (page.html's aborts on a redraw).
export function bindHeaderMore(header, fit, html, add) {
  const nav = header.querySelector('.header-nav'), d = header.ownerDocument, w = d.defaultView;
  if (!nav) return null;
  nav.insertAdjacentHTML('beforeend', html);
  const wrap = nav.lastElementChild, b = wrap.querySelector('.header-more-button'), menu = wrap.querySelector('.header-more-menu');
  const links = () => [...nav.children].filter((a) => a.matches('a.header-nav-item'));
  const items = () => [...menu.children];
  const shown = () => items().filter((a) => !a.hidden);
  let key = null;
  // The copies follow the nav's links; a changed nav makes them again (the section-in-view mark is left to nav-spy.js).
  const copy = () => {
    const all = links(), k = all.map((a) => a.href + '\n' + a.textContent).join('\n');
    if (k === key) return all;
    key = k;
    menu.replaceChildren(...all.map((a) => {
      const c = a.cloneNode(true);
      c.className = 'header-more-item';
      c.removeAttribute('id');
      if (c.getAttribute('aria-current') === 'location') c.removeAttribute('aria-current');
      return c;
    }));
    return all;
  };
  const set = (open, focus) => {
    menu.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    if (focus === 'button') b.focus();
    else if (open && focus != null) { const s = shown(); s[(focus + s.length) % s.length]?.focus(); }
  };
  const isOpen = () => !menu.hidden;
  b.addEventListener('click', () => set(!isOpen(), isOpen() ? null : 0));
  // Escape closes and gives the focus back to More; the arrow keys, Home and End move inside the menu.
  wrap.addEventListener('keydown', (e) => {
    const s = shown(), i = s.indexOf(d.activeElement);
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopPropagation(); set(false, 'button'); return; }
    let to = null;
    if (e.key === 'ArrowDown') to = i < 0 ? 0 : i + 1;
    else if (e.key === 'ArrowUp') to = i < 0 ? -1 : i - 1;
    else if (e.key === 'Home' && isOpen()) to = 0;
    else if (e.key === 'End' && isOpen()) to = -1;
    if (to == null || !s.length) return;
    e.preventDefault();
    set(true, to);
  });
  // A press outside, the focus leaving it, or a followed link closes it.
  (add || w.addEventListener.bind(w))('click', (e) => { if (header.isConnected && isOpen() && !wrap.contains(e.target)) set(false); });
  wrap.addEventListener('focusout', (e) => { if (e.relatedTarget && !wrap.contains(e.relatedTarget)) set(false); });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  const reset = () => {
    set(false);
    wrap.hidden = true;
    for (const a of links()) a.classList.remove('is-more');
  };
  const fold = (over) => {
    const all = copy();
    const cs = w.getComputedStyle(nav), gap = parseFloat(cs.columnGap) || 0;
    const widths = all.map((a) => { const s = w.getComputedStyle(a); return Math.max(a.getBoundingClientRect().width, a.scrollWidth) + (parseFloat(s.marginLeft) || 0) + (parseFloat(s.marginRight) || 0) + gap; });
    wrap.hidden = false;
    const more = wrap.getBoundingClientRect().width + gap;
    wrap.hidden = true;
    const n = fit(widths, widths.reduce((x, y) => x + y, 0) - over, more);
    if (n === 0) return false;
    all.forEach((a, i) => a.classList.toggle('is-more', i >= n));
    items().forEach((c, i) => { c.hidden = i < n; });
    wrap.hidden = n >= all.length;
    return true;
  };
  return { reset, fold };
}
