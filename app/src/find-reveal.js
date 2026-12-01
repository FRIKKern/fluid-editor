// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do; not on
// the oracle, 0005). A closed accordion item's dropdown and a Menu block's menus not shown carry hidden="until-found": still
// shut and out of the reading order, yet Find matches the words in them, and its beforematch opens the item with a press on
// its title (it slides, and the address names it, as a press does) or presses the menu's tab. A Read more Text block's folded
// part (text-readmore.js) is cut by its box's height, not hidden: Find scrolls that box to the match, which unfolds it as its
// button does and brings the words into view. A browser without until-found keeps the parts as they were. The Search Field
// (search-find.js) opens what it finds as before. Runs with ACCORDION_SCRIPT (accordion-motion.js): page.html, Preview and the
// exports. The canvas while editing is left alone.

// The hidden value a closed part carries: { kind, hidden }; a Read more fold is cut, not hidden, so it carries none.
export function findable(part) {
  return part?.hidden && (part.kind === 'accordion' || part.kind === 'menu') ? 'until-found' : null;
}

// What a match in a part does: an accordion item { open } is pressed, a Read more { open } unfolds, a menu { shown } gets
// its tab pressed; an open part needs nothing.
export function revealFor(part) {
  if (part?.kind === 'accordion') return part.open ? null : 'press';
  if (part?.kind === 'readmore') return part.open ? null : 'unfold';
  if (part?.kind === 'menu') return part.shown ? null : 'tab';
  return null;
}

// Run as text on the page: findable and revealFor come in as arguments.
export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal || !('onbeforematch' in doc.documentElement)) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body?.classList.contains('is-preview');
  const DD = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu', FOLD = '.fe-more.is-cut > .fe-more-box';
  // A menu's own tab, once menu-tabs.js has made the names tabs.
  const tabFor = (menu) => {
    const block = menu.closest('.menu-block'), menus = [...block.querySelectorAll('.menus > .menu')];
    const t = block.querySelectorAll('.menu-selects .menu-select-labels')[menus.indexOf(menu)];
    return t?.getAttribute('role') === 'tab' ? t : null;
  };
  const partOf = (el) => {
    if (el.matches(DD)) {
      const open = el.parentElement.hasAttribute('data-is-open');
      return { kind: 'accordion', open, hidden: !open && !el.hasAttribute('data-accordion-moving') }; // a shutting slide stays drawn
    }
    if (el.matches(MENU)) return tabFor(el) ? { kind: 'menu', shown: !el.hidden, hidden: !!el.hidden } : null;
    if (el.matches(FOLD)) return { kind: 'readmore', open: el.parentElement.classList.contains('is-open') };
    return null;
  };
  // Each closed part carries until-found, each open one none; a menu that leaves until-found is plainly hidden again.
  const sync = () => {
    const on = live();
    for (const el of doc.querySelectorAll(`${DD}, ${MENU}`)) {
      const part = on ? partOf(el) : null, want = part && findable(part), has = el.getAttribute('hidden');
      if (want) { if (has !== want) el.setAttribute('hidden', want); }
      else if (has === 'until-found') { if (el.matches(DD)) el.removeAttribute('hidden'); else el.hidden = true; }
    }
  };
  new win.MutationObserver((records) => {
    if (records.some((r) => r.type === 'childList' || r.attributeName !== 'class' || r.target === doc.body)) sync();
  }).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden', 'role', 'class'] });
  sync();
  doc.addEventListener('beforematch', (e) => {
    const el = e.target, part = live() && el.matches ? partOf(el) : null, how = part && revealFor(part);
    if (how === 'press') {
      el.removeAttribute('hidden'); // drawn before the slide measures it
      el.parentElement.querySelector('.accordion-item__click-target')?.click();
    } else if (how === 'tab') tabFor(el)?.click();
  });
  // Find scrolls a folded box to its match: unfold it and show the words where they now are.
  doc.addEventListener('scroll', (e) => {
    const box = e.target;
    if (!box?.matches?.(FOLD) || !box.scrollTop || !live() || revealFor(partOf(box)) !== 'unfold') return;
    const y = box.scrollTop;
    box.scrollTop = 0;
    box.parentElement.querySelector(':scope > .fe-more-btn')?.click();
    const at = box.getBoundingClientRect().top + y;
    if (at < 0 || at > win.innerHeight - 40) win.scrollBy({ top: at - win.innerHeight / 3, behavior: 'instant' });
  }, true);
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
