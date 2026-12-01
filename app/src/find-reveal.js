// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do; not on
// the oracle, 0005). A closed accordion item's dropdown and a Menu block's menus not shown carry hidden="until-found": still
// shut and out of the reading order, yet Find finds their words, fires beforematch, and here the item's title is pressed (it
// slides, as a press, and the address names it) or the menu's own tab is. A cut Read more Text is clipped, not hidden: when
// Find scrolls its folded box to a match, the Read more button is pressed and the page keeps the match where it was drawn.
// A browser without until-found keeps today's behaviour. The editor canvas is left alone; Preview runs it. site.css shows
// an until-found dropdown as a block and an open or sliding one whole, and prints every part.

// The hidden attribute a closed part carries, or null for one that stays as it is.
export function findable({ hidden, kind }) {
  return hidden && (kind === 'accordion' || kind === 'menu') ? 'until-found' : null;
}

// What a match inside a part does: press its accordion title, unfold its Read more, pick its Menu tab; null when shown.
export function revealFor({ kind, open, shown }) {
  if (kind === 'accordion') return open ? null : 'press';
  if (kind === 'readmore') return open ? null : 'unfold';
  if (kind === 'menu') return shown ? null : 'tab';
  return null;
}

export function bindFindReveal(doc, isFindable = findable, reveal = revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal || !doc.body || !('onbeforematch' in doc.body)) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview');
  const DD = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu[role="tabpanel"]';
  let marked = false; // the canvas, never live, skips the walk until something was marked
  const sync = () => {
    if (!marked && !live()) return;
    marked = true;
    for (const dd of doc.querySelectorAll(DD)) {
      const closed = !dd.parentElement.hasAttribute('data-is-open') && !dd.hasAttribute('data-accordion-moving');
      const v = live() ? isFindable({ hidden: closed, kind: 'accordion' }) : null;
      if (v && dd.getAttribute('hidden') !== v) dd.setAttribute('hidden', v);
      else if (!v && dd.getAttribute('hidden') === 'until-found') dd.removeAttribute('hidden');
    }
    // A menu not shown keeps its hidden attribute; only its value changes (search-find.js and page-state.js read it as true).
    for (const m of doc.querySelectorAll(MENU)) {
      if (!m.hasAttribute('hidden')) continue;
      const v = (live() && isFindable({ hidden: true, kind: 'menu' })) || '';
      if (m.getAttribute('hidden') !== v) m.setAttribute('hidden', v);
    }
  };
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live() || !el.matches) return;
    if (el.matches(DD)) {
      const li = el.parentElement;
      if (reveal({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) === 'press') li.querySelector('.accordion-item__click-target')?.click();
    } else if (el.matches(MENU)) {
      const block = el.closest('.menu-block'), menus = [...block.querySelectorAll('.menus > .menu')];
      const tab = [...block.querySelectorAll('.menu-selects .menu-select-labels')][menus.indexOf(el)];
      if (reveal({ kind: 'menu', shown: !el.hidden }) === 'tab') tab?.click();
    }
  }, true);
  // Find scrolls a clipped box (overflow: hidden) to its match; scroll events do not bubble, so this listens in capture.
  doc.addEventListener('scroll', (e) => {
    const box = e.target, w = box?.parentElement;
    if (!live() || !box.classList?.contains('fe-more-box') || !w?.classList.contains('is-cut') || !box.scrollTop) return;
    if (reveal({ kind: 'readmore', open: w.classList.contains('is-open') }) !== 'unfold') return;
    const y = box.scrollTop;
    box.scrollTop = 0;
    w.querySelector(':scope > .fe-more-btn')?.click();
    win.scrollBy(0, y);
  }, true);
  new win.MutationObserver(sync).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden', 'role'] });
  new win.MutationObserver(sync).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  sync();
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
