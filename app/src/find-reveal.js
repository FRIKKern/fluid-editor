// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do). A
// closed accordion item's dropdown and a Menu block's hidden menus become hidden="until-found": still shut and out of the
// reading order, yet Find matches in them; its beforematch presses the item's title (it slides, and the address names it,
// as a press does) or the menu's own tab. A Read more fold is clipped, not hidden: Find scrolls its box to the match, and
// that scroll unfolds it (the Read more button's own press) and brings the place into view. A browser without until-found
// keeps today's behaviour. The editor canvas keeps its own; Preview, page.html and the exports run it (ACCORDION_MOTION_SCRIPT).

// What a closed part's hidden attribute should be: until-found for a shut accordion item or a hidden menu, else none.
export const findable = (p) => (p && p.hidden && (p.kind === 'accordion' || p.kind === 'menu') ? 'until-found' : null);
// What Find's match does to the part holding it: press a closed item's title, unfold Read more, show a menu's tab.
export const revealFor = (p) => {
  if (!p) return null;
  if (p.kind === 'accordion') return p.open ? null : 'press';
  if (p.kind === 'readmore') return p.open ? null : 'unfold';
  if (p.kind === 'menu') return p.shown ? null : 'tab';
  return null;
};

export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal || !win.HTMLElement || !('onbeforematch' in win.HTMLElement.prototype)) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview');
  const MARK = 'data-find-reveal', DD = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu';
  // Shut yet findable: drawn as a block of no height; open, or sliding shut, it shows at once (the Search Field opens it so).
  const css = doc.createElement('style');
  css.className = 'fe-find-reveal-css';
  css.textContent = `.accordion-item__dropdown[hidden="until-found"] { display: block; }
[data-is-open] > .accordion-item__dropdown[hidden], .accordion-item__dropdown[data-accordion-moving][hidden] { content-visibility: visible; }
@media print { [${MARK}][hidden] { content-visibility: visible !important; } }`;
  doc.head.appendChild(css);
  const tabsOf = (block) => [...block.querySelectorAll('.menu-selects .menu-select-labels')];
  const menusOf = (block) => [...block.querySelectorAll('.menus > .menu')];
  const sync = () => {
    const on = live();
    for (const dd of doc.querySelectorAll(DD)) {
      const want = on && findable({ kind: 'accordion', hidden: !dd.parentElement.hasAttribute('data-is-open') });
      if (want) { if (dd.getAttribute('hidden') !== want) { dd.setAttribute('hidden', want); dd.setAttribute(MARK, ''); } }
      else if (dd.hasAttribute(MARK)) { dd.removeAttribute('hidden'); dd.removeAttribute(MARK); }
    }
    for (const m of doc.querySelectorAll(MENU)) {
      const tabbed = tabsOf(m.closest('.menu-block'))[0]?.getAttribute('role') === 'tab';
      const want = on && tabbed && findable({ kind: 'menu', hidden: m.hasAttribute('hidden') });
      if (want) { if (m.getAttribute('hidden') !== want) { m.setAttribute('hidden', want); m.setAttribute(MARK, ''); } }
      else if (m.hasAttribute(MARK)) { m.removeAttribute(MARK); if (m.hasAttribute('hidden')) m.setAttribute('hidden', ''); }
    }
  };
  new win.MutationObserver((records) => {
    if (records.some((r) => r.type === 'childList' || r.target === doc.body || r.target.matches?.(`.accordion-item, ${MENU}, .menu-select-labels`))) sync();
  }).observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-is-open', 'hidden', 'role', 'class'] });
  sync();
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live() || !el.hasAttribute?.(MARK)) return;
    if (el.matches(DD)) {
      const li = el.parentElement;
      if (revealFor({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) !== 'press') return;
      el.removeAttribute('hidden'); // first, so the slide measures the whole dropdown
      el.removeAttribute(MARK);
      li.querySelector('.accordion-item__click-target')?.click();
    } else if (el.matches(MENU)) {
      if (revealFor({ kind: 'menu', shown: false }) !== 'tab') return;
      const block = el.closest('.menu-block');
      el.removeAttribute(MARK);
      tabsOf(block)[menusOf(block).indexOf(el)]?.click();
    }
  }, true);
  // Find scrolls a folded Read more box (overflow hidden) to its match: unfold it and keep the match's place in view.
  doc.addEventListener('scroll', (e) => {
    const box = e.target;
    if (!live() || !box.matches?.('.fe-more.is-cut:not(.is-open) > .fe-more-box') || !box.scrollTop) return;
    if (revealFor({ kind: 'readmore', open: false }) !== 'unfold') return;
    const y = box.scrollTop;
    box.scrollTop = 0;
    box.parentElement.querySelector(':scope > .fe-more-btn')?.click();
    win.scrollBy({ top: box.getBoundingClientRect().top + y - win.innerHeight / 3, behavior: 'instant' });
  }, true);
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
