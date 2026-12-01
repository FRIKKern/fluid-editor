// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches closed text (ours, as modern docs pages do; not read on
// the oracle, 0005). A closed accordion item's dropdown and a Menu block's other menus are hidden="until-found": drawn as
// nothing and out of the reading order, yet Find matches them, fires beforematch, and this presses the item's title (it
// slides and the address names it, as a press does) or the menu's own tab. A Read more Text block's folded part
// (text-readmore.js) is cut by its box, which Find scrolls to show a match: this puts the box back and unfolds it, keeping
// the match where it was on screen. A browser without until-found keeps today's plain hidden. The editor canvas is left as it
// is; Preview, page.html, Export HTML and Export Site run it with ACCORDION_SCRIPT (accordion-motion.js).

// The hidden attribute a closed part carries: 'until-found' for a closed accordion dropdown or menu, else none.
export function findable(el) {
  return el.hidden && (el.kind === 'accordion' || el.kind === 'menu') ? 'until-found' : null;
}

// What brings a matched part into view: press the title, unfold Read more, pick the tab; null when it is shown already.
export function revealFor(el) {
  if (el.kind === 'accordion') return el.open ? null : 'press';
  if (el.kind === 'readmore') return el.open ? null : 'unfold';
  if (el.kind === 'menu') return el.shown ? null : 'tab';
  return null;
}

export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal) return;
  win.__findReveal = true;
  const can = 'onbeforematch' in doc.documentElement;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview');
  const put = (el, v) => {
    if (v === null) { if (el.hasAttribute('hidden')) el.removeAttribute('hidden'); } else if (el.getAttribute('hidden') !== v) el.setAttribute('hidden', v);
  };
  // Every closed dropdown and hidden menu to until-found while live; back to today's plain state on the editor canvas.
  const sync = () => {
    const on = can && live();
    for (const dd of doc.querySelectorAll('.accordion-item > .accordion-item__dropdown')) {
      put(dd, on ? findable({ kind: 'accordion', hidden: !dd.parentElement.hasAttribute('data-is-open') }) : null);
    }
    for (const m of doc.querySelectorAll('.menu-block .menus > .menu[hidden]')) put(m, on ? findable({ kind: 'menu', hidden: true }) : '');
  };
  doc.addEventListener('beforematch', (e) => {
    const t = e.target;
    if (!live() || !t.matches) return;
    if (t.matches('.accordion-item > .accordion-item__dropdown')) {
      const li = t.parentElement;
      if (revealFor({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) === 'press') li.querySelector('.accordion-item__click-target')?.click();
    } else if (t.matches('.menu-block .menus > .menu')) {
      const block = t.closest('.menu-block'), k = [...block.querySelectorAll('.menus > .menu')].indexOf(t);
      const tab = block.querySelectorAll('.menu-selects .menu-select-labels')[k];
      if (tab && revealFor({ kind: 'menu', shown: tab.classList.contains('is-on') }) === 'tab') tab.click();
    }
  });
  // Find scrolls a cut box to its match: a folded Read more (so does a Search Field step or a Tab into a link there), or a
  // dropdown that has only begun to slide open. The box goes back to its top and the page moves instead, so the match stays
  // where it was on screen and is shown as the box opens.
  doc.addEventListener('scroll', (e) => {
    const box = e.target, w = box.parentElement;
    if (!box.matches || !box.scrollTop || !live()) return;
    const moving = box.matches('.accordion-item__dropdown[data-accordion-moving]');
    if (!moving && !(box.matches('.fe-more > .fe-more-box') && revealFor({ kind: 'readmore', open: !w.classList.contains('is-cut') || w.classList.contains('is-open') }) === 'unfold')) return;
    const by = box.scrollTop;
    box.scrollTop = 0;
    if (!moving) w.querySelector(':scope > .fe-more-btn')?.click();
    win.scrollBy(0, by);
  }, true);
  new win.MutationObserver(sync).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'hidden'] });
  new win.MutationObserver(sync).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  sync();
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
