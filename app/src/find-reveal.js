// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches closed parts (ours, as modern docs pages do; not read on
// the oracle, 0005). A closed accordion item's dropdown and a Menu block's menus not shown carry hidden="until-found": still
// out of sight and out of the reading order for a screen reader, yet Find matches in them and fires beforematch, and this
// opens the part as a press would: the item's own title is pressed (it slides, and the address names it, ACCORDION_SCRIPT),
// or the menu's own tab (menu-tabs.js). A Text block's Read more fold is clipped, not hidden (text-readmore.js): Find reaches
// its words already and scrolls the clipped box to them, and that scroll unfolds it as its button does, the match kept where
// Find showed it. A browser without until-found keeps today's behaviour; the canvas while editing is left alone. The page's
// own Search Field (search-find.js) opens and shuts these parts itself, and this follows. Print shows them (site.css, and below).
// FIND_REVEAL_SCRIPT runs before accordion-motion.js's watcher, so an opening item is shown before the slide measures it.

// The hidden value a closed part carries so Find reaches it, or null to carry none: the part ({ hidden, kind }) is shut or
// not, and is an accordion dropdown, a Menu menu or a Read more fold (clipped, so nothing to carry).
export function findable(part) {
  return part && part.hidden && (part.kind === 'accordion' || part.kind === 'menu') ? 'until-found' : null;
}

// What opens a part Find matched in: a press on an accordion title, a Read more unfold, a Menu tab; null when it is open.
export function revealFor(part) {
  if (!part) return null;
  if (part.kind === 'accordion') return part.open ? null : 'press';
  if (part.kind === 'readmore') return part.open ? null : 'unfold';
  if (part.kind === 'menu') return part.shown ? null : 'tab';
  return null;
}

// The page's script; findable and revealFor come in as arguments, so it names nothing outside itself.
export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal || !('onbeforematch' in win.HTMLElement.prototype)) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body?.classList.contains('is-preview');
  const DROP = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu', FOLD = '.fe-more.is-cut:not(.is-open) > .fe-more-box';
  const style = doc.createElement('style');
  style.className = 'fe-find-reveal-css';
  style.textContent = `@media screen { ${DROP}[hidden="until-found"] { display: block; height: 0; margin: 0; padding: 0; border: 0; } ${MENU}[hidden="until-found"] { height: 0; margin: 0; padding: 0; border: 0; } }`
    + ` @media print { ${DROP}[hidden="until-found"], ${MENU}[hidden="until-found"] { content-visibility: visible !important; } }`;
  (doc.head || doc.documentElement).append(style);
  const mine = new WeakSet();
  const tabsOf = (m) => { const b = m.closest('.menu-block'); return b ? [...b.querySelectorAll('.menu-selects .menu-select-labels')] : []; };
  const menusOf = (m) => [...m.parentElement.children].filter((x) => x.matches(MENU));
  const tabFor = (m) => { const t = tabsOf(m)[menusOf(m).indexOf(m)]; return t?.getAttribute('role') === 'tab' ? t : null; };
  const set = (el, value) => {
    if (value) { if (el.getAttribute('hidden') !== value) { el.setAttribute('hidden', value); mine.add(el); } }
    else if (el.getAttribute('hidden') === 'until-found') el.removeAttribute('hidden');
  };
  // An open item shows at once; a shut one hides on the next turn, after accordion-motion.js has begun its slide shut
  // (data-accordion-moving keeps it drawn until the slide ends, and that change brings this back).
  let later = 0;
  const hide = () => {
    later = 0;
    if (!live()) return;
    for (const dd of doc.querySelectorAll(DROP)) {
      const shut = !dd.parentElement.hasAttribute('data-is-open') && !dd.hasAttribute('data-accordion-moving');
      if (shut) set(dd, findable({ hidden: true, kind: 'accordion' }));
    }
  };
  const sync = () => {
    if (!live()) {
      // Back to editing: every part this made findable goes back as it was (a menu stays hidden, a dropdown to its CSS).
      for (const dd of doc.querySelectorAll(DROP)) if (mine.has(dd)) { mine.delete(dd); set(dd, null); }
      for (const m of doc.querySelectorAll(MENU)) if (mine.has(m) && m.getAttribute('hidden') === 'until-found') { mine.delete(m); m.hidden = true; }
      return;
    }
    for (const dd of doc.querySelectorAll(DROP)) if (dd.parentElement.hasAttribute('data-is-open') || dd.hasAttribute('data-accordion-moving')) set(dd, null);
    // A menu not shown, in a block whose names are tabs (menu-tabs.js), is findable; one shown is left as it is.
    for (const m of doc.querySelectorAll(MENU)) if (m.hasAttribute('hidden') && tabFor(m)) set(m, findable({ hidden: true, kind: 'menu' }));
    if (!later) later = win.setTimeout(hide, 0);
  };
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live() || !el.matches) return;
    if (el.matches(DROP)) {
      const li = el.parentElement, btn = li.querySelector('.accordion-item__click-target');
      if (revealFor({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) !== 'press' || !btn) return;
      el.removeAttribute('hidden'); // shown before the press, so the slide measures its full height
      btn.click();
    } else if (el.matches(MENU)) {
      const t = tabFor(el);
      if (t && revealFor({ kind: 'menu', shown: !el.hasAttribute('hidden') }) === 'tab') t.click();
    }
  });
  // Find scrolls a clipped fold to its match, and may scroll an item's dropdown while it slides open (its overflow is hidden
  // then); nothing else scrolls either. The box goes back to its top and the page moves instead, so the match stays where
  // Find showed it; a fold unfolds as its button does.
  doc.addEventListener('scroll', (e) => {
    const box = e.target;
    if (!live() || !box.matches || !box.scrollTop || !(box.matches(FOLD) || box.matches(DROP))) return;
    const btn = box.matches(FOLD) ? box.parentElement.querySelector(':scope > .fe-more-btn') : null;
    const by = box.scrollTop;
    box.scrollTop = 0;
    if (btn && revealFor({ kind: 'readmore', open: false }) === 'unfold') btn.click();
    win.scrollBy(0, by);
  }, true);
  new win.MutationObserver(sync).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden', 'role'] });
  if (doc.body) new win.MutationObserver(sync).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  sync();
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
