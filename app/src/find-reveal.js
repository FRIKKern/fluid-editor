// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do; not
// on the oracle, 0005). A closed accordion item's dropdown and a Menu block's menus not shown are hidden="until-found":
// undrawn and out of the reading order, yet Find reaches them and fires beforematch, where the item's title or the menu's
// tab is pressed, so it slides open and takes the address as a press does. A Read more fold (text-readmore.js) is clipped,
// not hidden: Find scrolls its box to the match, and that scroll presses Read more. A browser without until-found keeps
// today's page. The page's Search Field (search-find.js) works as before. ACCORDION_MOTION_SCRIPT carries this ahead of the
// slide, so an opened dropdown is drawn again before the slide measures it.

// The hidden value a closed part gets: { kind, hidden } of an accordion dropdown or a menu; null leaves it as it is.
export function findable(el) {
  return el?.hidden && (el.kind === 'accordion' || el.kind === 'menu') ? 'until-found' : null;
}

// What opens a part Find matched: 'press' an accordion item's title, 'unfold' Read more, 'tab' a menu's tab; null when shown.
export function revealFor(el) {
  if (el?.kind === 'accordion') return el.open ? null : 'press';
  if (el?.kind === 'readmore') return el.open ? null : 'unfold';
  if (el?.kind === 'menu') return el.shown ? null : 'tab';
  return null;
}

export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal || !doc.body || !('onbeforematch' in doc.body)) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview'); // while editing the canvas is left alone
  const DD = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu';
  const tabOf = (m) => {
    const block = m.closest('.menu-block'), menus = [...block.querySelectorAll('.menus > .menu')], tabs = [...block.querySelectorAll('.menu-selects .menu-select-labels')];
    return tabs.length > 1 && tabs.length === menus.length ? tabs[menus.indexOf(m)] : null;
  };
  // Shown parts lose until-found at once; a shut dropdown gets it only once its slide shut is over (hide).
  const sync = (hide) => {
    const on = live();
    for (const dd of doc.querySelectorAll(DD)) {
      const want = on ? findable({ kind: 'accordion', hidden: !dd.parentElement.hasAttribute('data-is-open') && !dd.hasAttribute('data-accordion-moving') }) : null, has = dd.getAttribute('hidden');
      if (want && has !== want && hide) dd.setAttribute('hidden', want);
      else if (!want && has === 'until-found') dd.removeAttribute('hidden');
    }
    for (const m of doc.querySelectorAll(MENU)) {
      const want = on && tabOf(m) ? findable({ kind: 'menu', hidden: m.hasAttribute('hidden') }) : null, has = m.getAttribute('hidden');
      if (want && has !== want) m.setAttribute('hidden', want);
      else if (!want && has === 'until-found') m.setAttribute('hidden', '');
    }
  };
  let queued = false;
  new win.MutationObserver((records) => {
    if (!records.some((r) => r.attributeName !== 'class' || r.target === doc.body)) return;
    sync(false);
    if (!queued) { queued = true; win.setTimeout(() => { queued = false; sync(true); }, 0); }
  }).observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden', 'class'] });
  sync(true);
  doc.addEventListener('beforematch', (e) => {
    const t = e.target;
    if (!live() || !t.matches) return;
    if (t.matches(DD) && revealFor({ kind: 'accordion', open: t.parentElement.hasAttribute('data-is-open') }) === 'press') {
      t.removeAttribute('hidden');
      t.parentElement.querySelector('.accordion-item__click-target')?.click();
    } else if (t.matches(MENU) && revealFor({ kind: 'menu', shown: !t.hasAttribute('hidden') }) === 'tab') tabOf(t)?.click();
  }, true);
  // Find scrolls a clipped Read more box to the match: unfold it, keeping the match where Find put it.
  doc.addEventListener('scroll', (e) => {
    const box = e.target;
    if (!live() || !box.matches?.('.fe-more.is-cut > .fe-more-box')) return;
    const w = box.parentElement, s = box.scrollTop;
    if (!s || revealFor({ kind: 'readmore', open: w.classList.contains('is-open') }) !== 'unfold') return;
    box.scrollTop = 0;
    w.querySelector(':scope > .fe-more-btn')?.click();
    win.scrollBy({ top: s, behavior: 'instant' });
  }, true);
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
