// A published header with more nav links than fit puts the rest under a More menu (ours, as site headers' overflow
// menus) before header-fit.js falls back to the phone menu. The links that do not fit move, last first, into a More
// button at the end of the nav; it opens a small menu of them (aria-expanded; Escape and a press outside close it;
// the arrow keys move inside it). The links keep their class, so nav-spy.js and site.css mark them as in the nav.
// Each check first puts every link back in order, so the phone menu and a wider window get the whole nav again.
// bindHeaderMore names nothing outside itself: HEADER_FIT_SCRIPT writes it into the page as text with fitLinks and
// moreHtml's markup.

// How many links stay in the nav: widths are each link's width with its gap after, room the nav's width with one
// gap more, moreWidth the More button's with its gap. All of them when they fit; else the most that fit beside
// More; 0 when not even one does (the phone menu), or when there are none.
export function fitLinks(widths, room, moreWidth) {
  let sum = 0;
  for (const v of widths) sum += v;
  if (sum <= room) return widths.length;
  let n = 0, used = moreWidth;
  while (n < widths.length && used + widths[n] <= room) used += widths[n++];
  return n;
}

export const moreHtml = () => '<div class="header-more" hidden><button class="header-more-button" type="button" aria-expanded="false" aria-controls="header-more-menu">More</button><div class="header-more-menu" id="header-more-menu" hidden></div></div>';

// Returns place(links, widths, room) and reset(): place moves the links that do not fit under More and says whether
// More is shown; reset puts every link back before More, closed and hidden.
export function bindHeaderMore(header, fit, html, add) {
  const nav = header.querySelector('.header-nav');
  if (!nav) return null;
  nav.insertAdjacentHTML('beforeend', html);
  const box = nav.lastElementChild, btn = box.querySelector('.header-more-button'), menu = box.querySelector('.header-more-menu');
  const doc = header.ownerDocument, w = doc.defaultView;
  const items = () => [...menu.querySelectorAll('a')].filter((a) => {
    const cs = w.getComputedStyle(a);
    return cs.display !== 'none' && cs.visibility === 'visible';
  });
  const set = (open, focus) => {
    menu.hidden = !open; btn.setAttribute('aria-expanded', String(open));
    if (open && focus) items().at(focus > 0 ? 0 : -1)?.focus();
  };
  const isOpen = () => !menu.hidden;
  btn.addEventListener('click', () => set(!isOpen(), isOpen() ? 0 : 1));
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); set(true, e.key === 'ArrowDown' ? 1 : -1); }
  });
  menu.addEventListener('keydown', (e) => {
    const all = items(), at = all.indexOf(e.target);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key];
    if (to === undefined || at < 0) return;
    e.preventDefault(); all[(to + all.length) % all.length].focus();
  });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { e.stopPropagation(); set(false); btn.focus(); } });
  box.addEventListener('focusout', (e) => { if (isOpen() && !box.contains(e.relatedTarget)) set(false); });
  menu.addEventListener('click', (e) => {
    if (!e.target.closest('a')) return;
    const focused = menu.contains(doc.activeElement);
    set(false);
    if (focused) btn.focus({ preventScroll: true });
  });
  add('click', (e) => { if (isOpen() && !box.contains(e.target)) set(false); }, true);
  let moved = [];
  const reset = () => {
    set(false);
    // Restore from the end so each link's original next sibling is already in the nav.
    for (const [a, next] of moved.reverse()) nav.insertBefore(a, next);
    moved = [];
    box.hidden = true;
  };
  const place = (links, widths, room) => {
    box.hidden = false;
    const cs = w.getComputedStyle(box);
    const more = box.getBoundingClientRect().width + (parseFloat(cs.marginLeft) || 0) + (parseFloat(cs.marginRight) || 0) + (parseFloat(w.getComputedStyle(nav).columnGap) || 0);
    const n = fit(widths, room, more);
    if (n === 0 || n >= links.length) { box.hidden = true; return false; }
    moved = links.slice(n).map((a) => [a, a.nextElementSibling]);
    for (const [a] of moved) menu.append(a);
    return true;
  };
  return { place, reset };
}
