// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do): a
// closed accordion item's dropdown and a Menu block's other menus carry hidden="until-found" in place of being undrawn, so
// Find reads them; on a match the browser fires beforematch and this presses the item's title (it slides and sets the
// address as a press does) or the menu's tab. A Read more Text block's folded part (text-readmore.js) is drawn but cut, so
// Find scrolls its box to the match: that scroll unfolds it, as a press on Read more, and brings the match into view.
// Closed parts stay closed, and out of the accessibility tree, until found. A browser without until-found keeps today's
// page: nothing here runs. page.html, Export HTML and Export Site run it with ACCORDION_SCRIPT, and so does Preview; the
// editing canvas is left alone. The site's own Search Field (search-find.js) still opens what it marks.

// The hidden attribute a part takes: { hidden, kind } -> 'until-found' for a closed accordion item or menu, else null.
// A Read more fold takes none: its box is cut, not hidden.
export function findable(el) {
  return el && el.hidden && (el.kind === 'accordion' || el.kind === 'menu') ? 'until-found' : null;
}
// What a Find match inside the part does: press the title, unfold Read more, or press the menu's tab; null when shown.
export function revealFor(el) {
  if (!el) return null;
  if (el.kind === 'accordion') return el.open ? null : 'press';
  if (el.kind === 'readmore') return el.open ? null : 'unfold';
  if (el.kind === 'menu') return el.shown ? null : 'tab';
  return null;
}

export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal) return;
  const probe = doc.createElement('div');
  probe.hidden = 'until-found';
  if (probe.hidden !== 'until-found') return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview');
  const DD = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu';
  // A found dropdown is drawn as an empty block until found; an open or closing one shows whatever its attribute says.
  const CSS = `${DD}[hidden="until-found"] { display: block; }`
    + ` [data-is-open] > .accordion-item__dropdown[hidden], .accordion-item__dropdown[data-accordion-moving][hidden] { content-visibility: visible; }`
    + ` @media print { ${DD}[hidden], ${MENU}[hidden] { content-visibility: visible !important; } }`;
  const tabFor = (menu) => {
    const block = menu.closest('.menu-block'), k = [...block.querySelectorAll('.menus > .menu')].indexOf(menu);
    const t = block.querySelectorAll('.menu-selects .menu-select-labels')[k];
    return t && t.getAttribute('role') === 'tab' ? t : null;
  };
  const set = (el, v) => {
    if (v === null) { if (el.hasAttribute('hidden')) el.removeAttribute('hidden'); } else if (el.getAttribute('hidden') !== v) el.setAttribute('hidden', v);
  };
  const sync = () => {
    const on = live();
    if (on && !doc.querySelector('style.fe-find-reveal-css')) {
      const st = doc.createElement('style');
      st.className = 'fe-find-reveal-css';
      st.textContent = CSS;
      doc.head.append(st);
    }
    for (const dd of doc.querySelectorAll(DD)) {
      const closed = !dd.parentElement.hasAttribute('data-is-open');
      if (on) set(dd, findable({ hidden: closed, kind: 'accordion' }));
      else if (dd.getAttribute('hidden') === 'until-found') dd.removeAttribute('hidden');
    }
    for (const m of doc.querySelectorAll(MENU)) {
      if (!m.hasAttribute('hidden')) continue;
      if (on && tabFor(m)) set(m, findable({ hidden: true, kind: 'menu' }));
      else set(m, '');
    }
  };
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live() || !el.matches) return;
    if (el.matches(DD)) {
      const li = el.parentElement;
      if (revealFor({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) === 'press') li.querySelector(':scope > .accordion-item__title-wrapper .accordion-item__click-target')?.click();
    } else if (el.matches(MENU)) {
      if (revealFor({ kind: 'menu', shown: !el.hidden }) === 'tab') tabFor(el)?.click();
    }
  }, true);
  // Find scrolls a cut Read more box to a match below its fold: put the box back, unfold it and show the match's spot.
  doc.addEventListener('scroll', (e) => {
    const box = e.target;
    if (!box.matches?.('.fe-more.is-cut > .fe-more-box') || !box.scrollTop || !live()) return;
    const w = box.parentElement, s = box.scrollTop, h = box.clientHeight;
    box.scrollTop = 0;
    if (revealFor({ kind: 'readmore', open: w.classList.contains('is-open') }) !== 'unfold') return;
    w.querySelector(':scope > .fe-more-btn')?.click();
    const y = box.getBoundingClientRect().top + s + h / 2;
    win.scrollTo({ top: win.scrollY + y - win.innerHeight / 2, behavior: 'instant' });
  }, true);
  const start = () => {
    sync();
    // The page's parts as they come and change, and Preview coming and going (the body's is-preview).
    const again = () => { if (live() || doc.querySelector('[hidden="until-found"]')) sync(); };
    new win.MutationObserver(again).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'hidden', 'role'] });
    new win.MutationObserver(again).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  };
  if (doc.body) start(); else doc.addEventListener('DOMContentLoaded', start);
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
