// The published header's More menu (ours, as site headers' overflow menus): when the nav links no longer fit beside
// the title and actions on a desktop width, the ones that do not fit move, last first, into a More button at the end
// of the nav that opens a small menu of them. Only when even one link and More do not fit does header-fit.js switch to
// the phone menu, which gets every link back in order. Links keep their element and class, so nav-spy.js marks them
// in the menu too, and the current page's link keeps its aria-current.
// bindHeaderMore is written into the page as text (header-fit.js), so it names nothing outside itself.

// How many links to show: all when their widths fit the room; else the most that fit with More after them; 0 when
// not even one does (the phone menu), or when there are no links. Each width holds the link's gap to what follows.
export function fitLinks(widths, room, moreWidth) {
  const n = widths.length;
  if (!n) return 0;
  let sum = widths.reduce((a, b) => a + b, 0);
  if (sum <= room + 0.5) return n;
  for (let k = n - 1; k > 0; k--) {
    sum -= widths[k];
    if (sum + moreWidth <= room + 0.5) return k;
  }
  return 0;
}

export const moreHtml = () => '<span class="header-more" hidden><button class="header-more-button" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="header-more-menu">More<svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></button><span class="header-more-menu" id="header-more-menu" hidden></span></span>';

// Returns { reset, fill } for header-fit.js: reset puts every link back in the nav in order and hides More;
// fill(room) moves the links that do not fit the nav's room into More and says whether at least one stayed.
export function bindHeaderMore(header, fit, html, add) {
  const d = header.ownerDocument, w = d.defaultView, nav = header.querySelector('.header-nav');
  if (!nav) return null;
  const px = (v) => parseFloat(v) || 0;
  const parts = () => {
    let more = nav.querySelector('.header-more');
    if (!more) { nav.insertAdjacentHTML('beforeend', html); more = nav.querySelector('.header-more'); }
    return { more, button: more.querySelector('.header-more-button'), menu: more.querySelector('.header-more-menu') };
  };
  const isOpen = () => !parts().menu.hidden;
  const set = (open, focus) => {
    const { button, menu } = parts();
    if (open) {
      const first = d.querySelector('main#page .page-section');
      const bg = first && w.getComputedStyle(first).getPropertyValue('--section-bg').trim();
      menu.style.background = bg || '';
    }
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (focus) (open ? menu.querySelector('a') || button : button).focus();
  };
  const reset = () => {
    const { more, menu } = parts();
    if (isOpen()) set(false);
    for (const a of [...menu.children]) nav.insertBefore(a, more);
    more.hidden = true;
  };
  const fill = (room) => {
    const { more, menu } = parts();
    const links = [...nav.children].filter((k) => k !== more);
    const gap = px(w.getComputedStyle(nav).columnGap);
    const outer = (k) => { const s = w.getComputedStyle(k); return k.getBoundingClientRect().width + px(s.marginLeft) + px(s.marginRight); };
    more.hidden = false;
    const k = fit(links.map((a) => outer(a) + gap), room + gap, outer(more));
    if (k <= 0 || k >= links.length) { more.hidden = true; return k > 0; }
    for (const a of links.slice(k)) menu.appendChild(a);
    return true;
  };
  // Delegated on the header, so a nav whose markup is set again keeps working.
  header.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest?.('.header-more-button')) { set(!isOpen(), true); return; }
    if (t.closest?.('.header-more-menu a')) set(false);
  });
  header.addEventListener('keydown', (e) => {
    const { more, button, menu } = parts();
    if (!more.contains(e.target)) return;
    const items = [...menu.querySelectorAll('a')];
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopPropagation(); set(false, true); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    if (e.target === button) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      if (!isOpen()) set(true);
      (e.key === 'ArrowUp' ? items[items.length - 1] : items[0])?.focus();
      return;
    }
    const i = items.indexOf(e.target);
    if (i < 0 || !items.length) return;
    e.preventDefault();
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[n].focus();
  });
  // A press outside More closes it; the focus leaving it closes it too.
  add('pointerdown', (e) => { if (header.isConnected && isOpen() && !parts().more.contains(e.target)) set(false); }, true);
  header.addEventListener('focusout', (e) => {
    const { more } = parts();
    if (isOpen() && more.contains(e.target) && !more.contains(e.relatedTarget) && e.relatedTarget) set(false);
  });
  return { reset, fill };
}
