// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the text one press away (ours, as modern docs pages do;
// not read on the oracle, 0005). A closed accordion item's dropdown and a Menu block's other menus carry hidden="until-found":
// still hidden, and from screen readers too, but Find matches inside them and fires beforematch, where this presses the
// item's title (it slides, and the address names it, as a press does) or the menu's own tab. Read more's folded part
// (text-readmore.js) is clipped, not hidden: Find scrolls the clipped box to its match, and that scroll unfolds it. A browser
// without until-found keeps today's behaviour. The page (page.html, exportPage) and Preview run this with ACCORDION_SCRIPT;
// the editing canvas does not. The Search Field (search-find.js) opens and shuts the same parts and is left as it was.

// The state a closed part takes so Find can reach it: { hidden, kind } -> 'until-found' or null.
export function findable(p) {
  return p?.hidden && (p.kind === 'accordion' || p.kind === 'menu') ? 'until-found' : null;
}
// What a match inside a part does: { kind, open, shown } -> 'press' (an accordion title), 'unfold' (Read more), 'tab' or null.
export function revealFor(p) {
  if (p?.kind === 'accordion') return p.open ? null : 'press';
  if (p?.kind === 'readmore') return p.open ? null : 'unfold';
  if (p?.kind === 'menu') return p.shown ? null : 'tab';
  return null;
}

export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal || !doc.body || !('onbeforematch' in doc.body)) return;
  win.__findReveal = true;
  const UF = 'until-found', DD = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu';
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview'); // while editing nothing is folded for Find
  const css = doc.createElement('style');
  css.textContent = `.accordion-item__dropdown[hidden="${UF}"] { display: block; } .menu-block .menus > .menu[hidden="${UF}"] { margin: 0; padding: 0; border: 0; }`
    + ` @media print { .accordion-item__dropdown[hidden="${UF}"], .menu-block .menus > .menu[hidden="${UF}"] { content-visibility: visible; } }`;
  doc.head.append(css);
  const set = (el, v) => { if (el.getAttribute('hidden') !== v) { if (v === null) el.removeAttribute('hidden'); else el.setAttribute('hidden', v); } };
  const sync = () => {
    const on = live();
    for (const dd of doc.querySelectorAll(DD)) {
      const shut = !dd.parentElement.hasAttribute('data-is-open') && !dd.hasAttribute('data-accordion-moving');
      if (on && shut) set(dd, findable({ hidden: true, kind: 'accordion' }));
      else if (dd.getAttribute('hidden') === UF) set(dd, null);
    }
    for (const m of doc.querySelectorAll(MENU)) {
      const h = m.getAttribute('hidden');
      if (on && h === '') set(m, findable({ hidden: true, kind: 'menu' }));
      else if (!on && h === UF) set(m, '');
    }
  };
  let queued = false;
  const later = () => { if (!queued) { queued = true; win.setTimeout(() => { queued = false; sync(); }, 0); } };
  // Made before accordion-motion.js's watcher, so an opening item's dropdown is unhidden before that measures its height; a
  // closing one is hidden again only after it, once its slide shut has ended.
  new win.MutationObserver((records) => {
    for (const r of records) {
      if (r.attributeName === 'data-is-open' && r.target.hasAttribute('data-is-open')) {
        const dd = r.target.querySelector(':scope > .accordion-item__dropdown');
        if (dd?.getAttribute('hidden') === UF) dd.removeAttribute('hidden');
      }
    }
    later();
  }).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden'], childList: true, subtree: true });
  new win.MutationObserver(later).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live() || !el.matches) return;
    if (el.matches(DD)) {
      const li = el.parentElement;
      if (revealFor({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) === 'press') li.querySelector(':scope > .accordion-item__title-wrapper .accordion-item__click-target')?.click();
    } else if (el.matches(MENU)) {
      const block = el.closest('.menu-block'), k = [...el.parentElement.children].indexOf(el);
      const tab = block.querySelectorAll('.menu-selects .menu-select-labels')[k];
      if (revealFor({ kind: 'menu', shown: false }) === 'tab' && tab?.getAttribute('role') === 'tab') tab.click();
    }
  }, true);
  // Find scrolls a folded Read more box to its match: unfold it as its button does and keep the match in view.
  doc.addEventListener('scroll', (e) => {
    const box = e.target;
    if (!box.classList?.contains('fe-more-box') || !box.scrollTop || !live()) return;
    const w = box.closest('.fe-more'), btn = w?.querySelector(':scope > .fe-more-btn');
    if (!w?.classList.contains('is-cut') || !btn || revealFor({ kind: 'readmore', open: w.classList.contains('is-open') }) !== 'unfold') return;
    const s = box.scrollTop;
    box.scrollTop = 0;
    btn.click();
    const y = box.getBoundingClientRect().top + s;
    if (y < 0 || y > win.innerHeight - 40) win.scrollBy(0, y - win.innerHeight / 3);
  }, true);
  sync();
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
