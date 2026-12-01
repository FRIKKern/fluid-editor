// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do): a
// closed accordion item's dropdown and a Menu block's other menus are hidden="until-found" instead of display: none, so Find
// matches their words and fires beforematch; the item then opens as a press on its title does (sliding, setting the address),
// or the menu's own tab is pressed. Read more's fold is a clipped box (text-readmore.js): Find already reaches its words and
// scrolls the box, and that scroll unfolds it, as a press on Read more does. A browser without until-found keeps today's
// behaviour. The closed parts stay closed and out of the screen reader's reach until found. The editor canvas is left alone;
// Preview, page.html, Export HTML and Export Site run it (ACCORDION_MOTION_SCRIPT carries FIND_REVEAL_SCRIPT).
// site.css draws a closed dropdown with until-found as a box (its words skipped), shows it at once when it opens or slides,
// and prints every part.

// How a closed part is kept findable: until-found, or clip for Read more's fold (its words are drawn, cut off); null when shown.
export function findable(part) {
  if (!part?.hidden) return null;
  return part.kind === 'readmore' ? 'clip' : part.kind === 'accordion' || part.kind === 'menu' ? 'until-found' : null;
}

// What a match in a part does: press the accordion title, unfold Read more, or press the menu's tab; null when it shows.
export function revealFor(part) {
  if (part?.kind === 'accordion') return part.open ? null : 'press';
  if (part?.kind === 'readmore') return part.open ? null : 'unfold';
  if (part?.kind === 'menu') return part.shown ? null : 'tab';
  return null;
}

// findableOf and revealOf are findable and revealFor, passed in, since the page runs this as text (FIND_REVEAL_SCRIPT).
export function bindFindReveal(doc, findableOf, revealOf) {
  const win = doc.defaultView;
  if (win.__findReveal || !('onbeforematch' in doc.documentElement)) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || !!doc.body?.classList.contains('is-preview');
  const ours = new WeakSet();
  // want: until-found on; else take ours off, a menu staying hidden as menu-tabs.js left it.
  const set = (el, want, stayHidden) => {
    if (want) {
      if (el.getAttribute('hidden') !== 'until-found') el.setAttribute('hidden', 'until-found');
      ours.add(el);
    } else if (ours.has(el)) {
      ours.delete(el);
      if (el.getAttribute('hidden') === 'until-found') { if (stayHidden) el.setAttribute('hidden', ''); else el.removeAttribute('hidden'); }
    }
  };
  const menuParts = (block) => ({ tabs: [...block.querySelectorAll('.menu-selects .menu-select-labels')], menus: [...block.querySelectorAll('.menus > .menu')] });
  const sync = () => {
    const on = live();
    for (const dd of doc.querySelectorAll('.accordion-item > .accordion-item__dropdown')) {
      // A dropdown sliding shut (accordion-motion.js) waits for the end of its slide.
      const closed = !dd.parentElement.hasAttribute('data-is-open') && !dd.hasAttribute('data-accordion-moving');
      set(dd, on && findableOf({ kind: 'accordion', hidden: closed }) === 'until-found', false);
    }
    for (const block of doc.querySelectorAll('.menu-block')) {
      const { tabs, menus } = menuParts(block);
      if (tabs.length < 2 || tabs.length !== menus.length) continue;
      for (const m of menus) set(m, on && findableOf({ kind: 'menu', hidden: m.hasAttribute('hidden') }) === 'until-found', true);
    }
  };
  // The browser lifts hidden itself after this event; the press does the rest, as a visitor's would.
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!ours.has(el) || !live()) return;
    if (el.matches('.accordion-item__dropdown')) {
      const li = el.parentElement;
      if (revealOf({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) === 'press') li.querySelector('.accordion-item__click-target')?.click();
    } else if (el.matches('.menus > .menu')) {
      const { tabs, menus } = menuParts(el.closest('.menu-block'));
      if (revealOf({ kind: 'menu', shown: false }) === 'tab') tabs[menus.indexOf(el)]?.click();
    }
  });
  // Find scrolls a match in Read more's fold into its clipped box; nothing else scrolls that box, so the scroll unfolds it.
  doc.addEventListener('scroll', (e) => {
    const box = e.target, w = box?.parentElement;
    if (!box?.classList?.contains('fe-more-box') || !box.scrollTop || !w.matches('.fe-more.is-cut:not(.is-open)') || !live()) return;
    if (revealOf({ kind: 'readmore', open: false }) !== 'unfold') return;
    const y = box.scrollTop;
    box.scrollTop = 0;
    w.querySelector(':scope > .fe-more-btn')?.click();
    const top = box.getBoundingClientRect().top + y;
    if (top < 0 || top > win.innerHeight - 40) win.scrollBy({ top: top - win.innerHeight / 3, behavior: 'instant' });
  }, true);
  new win.MutationObserver(sync).observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden'] });
  // Into and out of Preview on the canvas.
  if (doc.body) new win.MutationObserver(sync).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  sync();
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
