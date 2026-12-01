// The browser's own Find on a published page reaches closed text (ours, as modern docs pages do; not read on the oracle, 0005).
// A closed accordion item's dropdown and a Menu block's menus not shown carry hidden="until-found": out of sight and out of
// the reading order, yet Find matches in them. The browser then fires beforematch, and here the item's title is pressed (it
// slides open and the address names it, as a press does) or the menu's tab is pressed. A Read more Text block's folded part
// is clipped, not hidden: Find scrolls the clipped box to its match, and that scroll unfolds it (text-readmore.js's button).
// A browser without until-found keeps closed parts as before. The page's Search Field (search-find.js) works as it did.
// Run with ACCORDION_SCRIPT (accordion-motion.js), so page.html, Preview, Export HTML and Export Site all carry it.

// How a closed part is hidden: 'until-found' when Find may open it, else null.
export function findable(el) {
  return el?.hidden && (el.kind === 'accordion' || el.kind === 'menu') ? 'until-found' : null;
}

// What opens a part a match was found in: 'press' its accordion title, 'unfold' its Read more, a Menu 'tab', or null.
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
  const probe = doc.createElement('div');
  probe.setAttribute('hidden', 'until-found');
  if (probe.hidden !== 'until-found') return; // no until-found: today's behaviour
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview'); // while editing every part stays as drawn
  const UF = 'until-found';
  // A menu is a tab panel only once menu-tabs.js has made its names tabs.
  const tabFor = (m) => {
    const block = m.closest('.menu-block'), tabs = block ? [...block.querySelectorAll('.menu-selects .menu-select-labels')] : [];
    const t = tabs[[...m.parentElement.children].indexOf(m)];
    return t?.getAttribute('role') === 'tab' ? t : null;
  };
  // A dropdown shows while its item is open or still sliding shut (accordion-motion.js); closed, Find may open it.
  const syncDropdown = (dd) => {
    const li = dd.parentElement, open = li.hasAttribute('data-is-open') || dd.hasAttribute('data-accordion-moving');
    const want = live() ? findable({ kind: 'accordion', hidden: !open }) : null, has = dd.getAttribute('hidden');
    if (want && has === null) dd.setAttribute('hidden', want);
    else if (!want && has === UF) dd.removeAttribute('hidden');
  };
  const syncMenu = (m) => {
    const has = m.getAttribute('hidden');
    if (has === null) return;
    const want = live() && tabFor(m) ? findable({ kind: 'menu', hidden: true }) : null;
    if (want && has !== want) m.setAttribute('hidden', want);
    else if (!want && has === UF) m.setAttribute('hidden', '');
  };
  const scan = () => {
    for (const dd of doc.querySelectorAll('.accordion-item > .accordion-item__dropdown')) syncDropdown(dd);
    for (const m of doc.querySelectorAll('.menu-block .menus > .menu')) syncMenu(m);
  };
  // Opening shows the dropdown at once, before accordion-motion.js measures it (this observer is made first); shutting waits
  // a microtask, so the slide shut has marked the dropdown moving and it hides when the slide ends.
  new win.MutationObserver((records) => {
    let all = false;
    for (const r of records) {
      const t = r.target;
      if (r.type === 'childList' || t === doc.body) { all = true; continue; }
      if (t.matches?.('.menu-block .menus > .menu')) syncMenu(t);
      const dd = t.matches?.('.accordion-item') ? t.querySelector(':scope > .accordion-item__dropdown') : t.matches?.('.accordion-item > .accordion-item__dropdown') ? t : null;
      if (!dd) continue;
      if (dd.parentElement.hasAttribute('data-is-open')) syncDropdown(dd);
      else queueMicrotask(() => syncDropdown(dd));
    }
    if (all) scan();
  }).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden', 'class'] });
  // Find matched in a closed part: open it as a press does. The browser lifts the hidden attribute itself and scrolls.
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live()) return;
    if (el.matches?.('.accordion-item > .accordion-item__dropdown')) {
      const li = el.parentElement;
      if (revealFor({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) === 'press') li.querySelector(':scope > .accordion-item__title-wrapper .accordion-item__click-target')?.click();
    } else if (el.matches?.('.menu-block .menus > .menu')) {
      const t = tabFor(el);
      if (t && revealFor({ kind: 'menu', shown: t.getAttribute('aria-selected') === 'true' }) === 'tab') t.click();
    }
  });
  // Find (or a Tab into a link) scrolls a folded Read more's clipped box to the match: unfold it, then keep the match in view.
  doc.addEventListener('scroll', (e) => {
    const box = e.target, w = box.matches?.('.fe-more-box') ? box.parentElement : null;
    if (!w || !w.classList.contains('is-cut') || !live() || !box.scrollTop) return;
    if (revealFor({ kind: 'readmore', open: w.classList.contains('is-open') }) !== 'unfold') return;
    const by = box.scrollTop;
    w.querySelector(':scope > .fe-more-btn')?.click();
    box.scrollTop = 0;
    const done = () => win.scrollBy({ top: by, behavior: 'instant' });
    const runs = box.getAnimations?.() || [];
    if (runs.length) Promise.all(runs.map((a) => a.finished)).then(done, () => {}); else done();
  }, true);
  scan();
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
