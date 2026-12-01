// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do; not on
// the oracle, 0005). A closed accordion item's dropdown and a Menu block's menus not shown carry hidden="until-found": still
// out of sight and out of the reading order, yet the browser finds words there and fires beforematch, and this opens what
// holds the match as a press does: the item's title is pressed (it slides, accordion-motion.js, and the address names it,
// render.js ACCORDION_SCRIPT) or the menu's tab (menu-tabs.js). A Read more Text block's fold (text-readmore.js) is a clip,
// not a hidden part: Find scrolls the clipped box to the match, and that scroll unfolds it. A browser without until-found
// keeps today's behaviour. The page's Search Field (search-find.js) still works as it did. ACCORDION_MOTION_SCRIPT carries
// this, so page.html, the export and Preview run it; the editor canvas, while editing, keeps no marks.

// How a closed part is marked for Find: { hidden, kind }; null leaves it as it is.
export function findable(el) {
  return el?.hidden && (el.kind === 'accordion' || el.kind === 'menu') ? 'until-found' : null;
}

// What opens a part Find matched: { kind, open } for an accordion item or a Read more, { kind: 'menu', shown } for a menu.
export function revealFor(el) {
  if (el?.kind === 'accordion') return el.open ? null : 'press';
  if (el?.kind === 'readmore') return el.open ? null : 'unfold';
  if (el?.kind === 'menu') return el.shown ? null : 'tab';
  return null;
}

export function bindFindReveal(doc) {
  const win = doc.defaultView;
  if (win.__findReveal) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body?.classList.contains('is-preview'); // while editing a press selects
  const until = 'onbeforematch' in doc.documentElement;
  const mark = (el, v) => {
    if (v === null) { if (el.hasAttribute('hidden')) el.removeAttribute('hidden'); } else if (el.getAttribute('hidden') !== v) el.setAttribute('hidden', v);
  };
  // Closed dropdowns get the mark and open ones lose it; a menu hidden by its tabs (hidden="") gets it too. Off while editing.
  const sync = () => {
    const on = until && live();
    for (const dd of doc.querySelectorAll('.accordion-item > .accordion-item__dropdown')) {
      const how = findable({ hidden: !dd.parentElement.hasAttribute('data-is-open'), kind: 'accordion' });
      mark(dd, on ? how : null);
    }
    for (const m of doc.querySelectorAll('.menu-block .menus > .menu[hidden]')) mark(m, on ? findable({ hidden: true, kind: 'menu' }) : '');
  };
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live() || !el.matches) return;
    if (el.matches('.accordion-item > .accordion-item__dropdown')) {
      const li = el.parentElement;
      if (revealFor({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) === 'press') li.querySelector(':scope > .accordion-item__title-wrapper .accordion-item__click-target')?.click();
    } else if (el.matches('.menu-block .menus > .menu')) {
      const block = el.closest('.menu-block'), k = [...el.parentElement.children].indexOf(el);
      const tab = block.querySelectorAll('.menu-selects .menu-select-labels')[k];
      if (tab && revealFor({ kind: 'menu', shown: tab.classList.contains('is-on') }) === 'tab') tab.click();
    }
  });
  // Find scrolls a folded Read more's clipped box to the match: unfold it as its button does, and keep the match where it was
  // on screen (the box's own scroll goes back to its top, the page scrolls by as much).
  doc.addEventListener('scroll', (e) => {
    const box = e.target;
    if (!box?.matches?.('.fe-more > .fe-more-box') || !box.scrollTop || !live()) return;
    const w = box.parentElement, s = box.scrollTop;
    if (revealFor({ kind: 'readmore', open: !w.classList.contains('is-cut') || w.classList.contains('is-open') }) !== 'unfold') return;
    w.querySelector(':scope > .fe-more-btn')?.click();
    box.scrollTop = 0;
    win.scrollBy(0, s);
  }, true);
  if (!until) return;
  const start = () => {
    const watch = new win.MutationObserver(sync);
    watch.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'hidden'] });
    watch.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
    sync();
  };
  if (doc.body) start(); else doc.addEventListener('DOMContentLoaded', start);
}
export const FIND_REVEAL_SCRIPT = `(() => {
${findable}
${revealFor}
(${bindFindReveal})(document);
})();`;
