// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do; not
// on the oracle, 0005). A closed accordion item's dropdown and a Menu block's menus not shown are hidden="until-found": out of
// view and of the reading order, yet Find searches them, and on a match the browser fires beforematch, where the item's
// title or the menu's tab is pressed (the item slides and the address names it, as a press does). The folded part of a Read
// more Text block stays drawn but clipped: Find scrolls its box to the match, and that scroll unfolds it as its button does.
// A browser without until-found keeps the parts as they were. The editor canvas is left alone; Preview, page.html and the
// exports run this with ACCORDION_SCRIPT (accordion-motion.js). The site's Search Field (search-find.js) is unchanged.

// The hidden value a part takes: until-found for a shut accordion dropdown or menu, null to leave it as it is.
export function findable(el) {
  if (!el?.hidden) return null;
  return el.kind === 'accordion' || el.kind === 'menu' ? 'until-found' : null;
}

// What brings a found part into view: press its title, unfold its Read more, pick its tab; null when it is shown already.
export function revealFor(el) {
  if (el?.kind === 'accordion') return el.open ? null : 'press';
  if (el?.kind === 'readmore') return el.open ? null : 'unfold';
  if (el?.kind === 'menu') return el.shown ? null : 'tab';
  return null;
}

// Runs as text in the page: findable and revealFor come in as arguments.
export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal || !('onbeforematch' in doc.documentElement)) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview');
  const MENU = '.menu-block .menus > .menu';
  const sync = () => {
    const on = live();
    for (const dd of doc.querySelectorAll('.accordion-item > .accordion-item__dropdown')) {
      const li = dd.parentElement;
      const want = on ? findable({ kind: 'accordion', hidden: !li.hasAttribute('data-is-open') && !dd.hasAttribute('data-accordion-moving') }) : null;
      if (want && dd.getAttribute('hidden') !== want) dd.setAttribute('hidden', want);
      else if (!want && dd.hasAttribute('hidden')) dd.removeAttribute('hidden');
    }
    for (const m of doc.querySelectorAll(MENU)) {
      if (!m.hasAttribute('hidden')) continue;
      const tabbed = m.closest('.menu-block').querySelector('.menu-selects [role="tab"]');
      const want = (on && tabbed && findable({ kind: 'menu', hidden: true })) || '';
      if (m.getAttribute('hidden') !== want) m.setAttribute('hidden', want);
    }
  };
  const obs = new win.MutationObserver(sync);
  obs.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden', 'role'] });
  obs.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  sync();
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live() || !el.matches) return;
    if (el.matches('.accordion-item > .accordion-item__dropdown')) {
      const li = el.parentElement;
      if (revealFor({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) !== 'press') return;
      el.removeAttribute('hidden');
      li.querySelector(':scope > .accordion-item__title-wrapper .accordion-item__click-target')?.click();
    } else if (el.matches(MENU)) {
      const block = el.closest('.menu-block'), k = [...el.parentElement.children].indexOf(el);
      if (revealFor({ kind: 'menu', shown: false }) === 'tab') block.querySelectorAll('.menu-selects .menu-select-labels')[k]?.click();
    }
  });
  // Find scrolls a clipped box to its match: a folded Read more, or a dropdown still sliding open. The box goes back to its
  // top, the Read more unfolds, and the page brings the place the match was at into view.
  doc.addEventListener('scroll', (e) => {
    const box = e.target;
    if (!box?.matches?.('.fe-more-box, .accordion-item__dropdown') || !box.scrollTop || !live()) return;
    const s = box.scrollTop, w = box.parentElement;
    box.scrollTop = 0;
    if (w.matches('.fe-more.is-cut') && revealFor({ kind: 'readmore', open: w.classList.contains('is-open') }) === 'unfold') w.querySelector(':scope > .fe-more-btn')?.click();
    const y = box.getBoundingClientRect().top + s;
    if (y < 0 || y > win.innerHeight - 40) win.scrollBy({ top: y - win.innerHeight / 3, behavior: 'instant' });
  }, true);
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
