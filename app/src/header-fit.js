import { fitLinks, moreHtml, bindHeaderMore } from './header-more.js';

// The published header switches to the phone menu when its title, nav links and actions no longer fit on one line
// (P7: the oracle's own script does so; the 817px it switched at for the demo is kept as a floor in HEADER_SCRIPT).
// HEADER_SCRIPT (render.js) runs first on load, on resize and once the fonts are in: it shows the menu, applies the
// floor and pads the first section. This runs right after it each time: with the menu shown it adds up the row's
// natural one-line width (side padding, title, every nav link and action with the gaps between) and, when that is
// wider than the row, collapses the header and pads the first section again. The canvas runs it too (editor.js).
// Before it collapses, header-more.js moves the nav links that do not fit, last first, under a More menu; only when
// not even one link fits beside More does the header collapse.
// It names nothing outside itself: it is written into the page as text, and page.html passes an addEventListener
// that a redraw aborts; more, when given, binds the More menu (header-more.js).
export function bindHeaderFit(d, add, more) {
  const header = d.getElementById('header'), w = d.defaultView;
  const inner = header && header.querySelector('.header-inner');
  if (!inner) return;
  const nav = inner.querySelector('.header-nav'), over = more && nav ? more(header, add) : null;
  const px = (v) => parseFloat(v) || 0;
  // The width a flex box needs with nothing squeezed: its padding, each shown child's own width and the gaps.
  const natural = (box) => {
    const cs = w.getComputedStyle(box), kids = [...box.children].filter((k) => w.getComputedStyle(k).display !== 'none');
    let need = px(cs.paddingLeft) + px(cs.paddingRight) + px(cs.columnGap) * Math.max(0, kids.length - 1);
    for (const k of kids) {
      const ks = w.getComputedStyle(k);
      need += px(ks.marginLeft) + px(ks.marginRight) + (k.matches('.header-nav, .header-actions') ? natural(k) : Math.max(k.getBoundingClientRect().width, k.scrollWidth));
    }
    return need;
  };
  // Fits the nav links that have room and puts the rest under More: true when More holds some.
  const fitMore = (width) => {
    if (!over) return false;
    const ns = w.getComputedStyle(nav);
    if (ns.display === 'none') return false;
    const gap = px(ns.columnGap);
    let room = width + 0.5 - (natural(inner) - natural(nav)) - px(ns.paddingLeft) - px(ns.paddingRight) + gap;
    const links = [], widths = [];
    for (const k of nav.children) {
      if (!k.matches('.header-nav-item')) continue;
      const ks = w.getComputedStyle(k);
      if (ks.display === 'none') continue;
      const linkWidth = px(ks.marginLeft) + px(ks.marginRight) + Math.max(k.getBoundingClientRect().width, k.scrollWidth) + gap;
      // A link hidden with visibility still uses space in the nav.
      if (ks.visibility !== 'visible') room -= linkWidth;
      else { links.push(k); widths.push(linkWidth); }
    }
    return over.place(links, widths, room);
  };
  const check = () => {
    if (!header.isConnected) return;
    const width = inner.getBoundingClientRect().width;
    if (!(width > 0)) return;
    over?.reset();
    if (header.classList.contains('is-collapsed') || natural(inner) <= width + 0.5) return;
    if (fitMore(width)) return;
    header.classList.add('is-collapsed');
    const first = d.querySelector('main#page .page-section');
    if (first) first.style.paddingTop = header.getBoundingClientRect().height + 'px';
  };
  check();
  add('resize', check);
  d.fonts && d.fonts.ready.then(check);
}

export const HEADER_FIT_SCRIPT = `(${bindHeaderFit})(document, addEventListener, (header, add) => (${bindHeaderMore})(header, ${fitLinks}, ${JSON.stringify(moreHtml())}, add));`;
