// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches closed parts (ours, as modern docs pages do). A closed
// accordion item's dropdown and a Menu block's menus not shown carry hidden="until-found": undrawn and out of the reading
// order, but Find can match them, and then the browser fires beforematch. Here that presses the item's title (it slides open
// and the address names it, as a press does) or the menu's tab. A Read more cut (text-readmore.js) is clipped, not hidden:
// Find scrolls the clipped box to its match, and that scroll unfolds it as Read more does and keeps the match in view.
// A browser without until-found keeps the closed parts as they were. The editor canvas is left alone; Preview runs it.

// The hidden value a closed part gets: { kind, hidden } where kind is 'accordion', 'menu' or 'readmore'.
export function findable(el) {
  return el?.hidden && (el.kind === 'accordion' || el.kind === 'menu') ? 'until-found' : null;
}
// What a match in a closed part does: { kind, open } for an accordion item or Read more, { kind, shown } for a menu.
export function revealFor(el) {
  if (el?.kind === 'accordion') return el.open ? null : 'press';
  if (el?.kind === 'readmore') return el.open ? null : 'unfold';
  if (el?.kind === 'menu') return el.shown ? null : 'tab';
  return null;
}

export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal) return;
  win.__findReveal = true;
  const can = !!doc.documentElement && 'onbeforematch' in doc.documentElement;
  const live = () => !win.frameElement || !!doc.body?.classList.contains('is-preview');
  const DD = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu';
  const tabOf = (m) => {
    const block = m.closest('.menu-block'), tabs = [...block.querySelectorAll('.menu-selects .menu-select-labels')];
    const t = tabs[[...block.querySelectorAll('.menus > .menu')].indexOf(m)];
    return t?.getAttribute('role') === 'tab' ? t : null;
  };
  // A dropdown is shut when its item is not open and it is not sliding shut (accordion-motion.js measures it while it moves).
  const ddShut = (dd) => !dd.parentElement.hasAttribute('data-is-open') && !dd.hasAttribute('data-accordion-moving');
  const syncDd = (dd) => {
    const want = can && live() && findable({ kind: 'accordion', hidden: ddShut(dd) });
    if (want && dd.getAttribute('hidden') !== want) dd.setAttribute('hidden', want);
    else if (!want && dd.getAttribute('hidden') === 'until-found') dd.removeAttribute('hidden');
  };
  const syncMenu = (m) => {
    if (!m.hasAttribute('hidden')) return;
    const want = can && live() && tabOf(m) && findable({ kind: 'menu', hidden: true });
    if (want && m.getAttribute('hidden') !== want) m.setAttribute('hidden', want);
    else if (!want && m.getAttribute('hidden') === 'until-found') m.setAttribute('hidden', '');
  };
  const scan = () => { for (const dd of doc.querySelectorAll(DD)) syncDd(dd); for (const m of doc.querySelectorAll(MENU)) syncMenu(m); };
  if (can) {
    let later = 0;
    // Opening shows the dropdown at once (before the slide measures it); shutting hides it a moment later, once a slide began.
    new win.MutationObserver((records) => {
      let again = false;
      for (const r of records) {
        const el = r.target;
        if (r.type === 'childList' || el === doc.body) again = true;
        else if (el.matches?.('.accordion-item')) { const dd = el.querySelector(':scope > .accordion-item__dropdown'); if (dd && !ddShut(dd)) syncDd(dd); else again = true; }
        else if (el.matches?.(DD)) { if (!ddShut(el)) syncDd(el); else again = true; }
        else if (r.attributeName === 'hidden' && el.matches?.(MENU)) syncMenu(el);
      }
      if (again && !later) later = win.setTimeout(() => { later = 0; scan(); }, 0);
    }).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden', 'class'] });
    if (doc.body) scan(); else doc.addEventListener('DOMContentLoaded', scan);
    doc.addEventListener('beforematch', (e) => {
      const el = e.target;
      if (!live()) return;
      if (el.matches?.(DD) && revealFor({ kind: 'accordion', open: el.parentElement.hasAttribute('data-is-open') }) === 'press') {
        el.removeAttribute('hidden');
        el.parentElement.querySelector('.accordion-item__click-target')?.click();
      } else if (el.matches?.(MENU)) {
        const t = tabOf(el);
        if (t && revealFor({ kind: 'menu', shown: t.classList.contains('is-on') }) === 'tab') t.click();
      }
    });
  }
  // Find scrolls a clipped Read more box to its match: unfold it as its button does and keep the match where Find put it.
  doc.addEventListener('scroll', (e) => {
    const box = e.target;
    if (!box?.matches?.('.fe-more.is-cut > .fe-more-box') || !box.scrollTop || !live()) return;
    const w = box.parentElement, s = box.scrollTop;
    if (revealFor({ kind: 'readmore', open: w.classList.contains('is-open') }) !== 'unfold') return;
    box.scrollTop = 0;
    w.querySelector(':scope > .fe-more-btn')?.click();
    win.scrollBy(0, s);
  }, true);
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
