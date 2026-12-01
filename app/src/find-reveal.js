// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches text one press away (ours, as modern docs pages do):
// a closed accordion item's description and a Menu block's other menus carry hidden="until-found" while shut, so Find
// reads them, and before it shows a match there the item opens as a press on its title does (sliding, and setting the
// address) or the menu's own tab is pressed. A Read more's folded part (text-readmore.js) is clipped, not hidden: Find
// scrolls the clipped box to its match, and that unfolds it as its button does. A browser without until-found keeps
// today's behaviour; the shut parts stay shut and hidden from screen readers until found. The editor canvas, while not
// previewing, is left alone. The site's Search Field (search-find.js) still opens what it steps to.

// How a shut part is kept: until-found when Find should reach it, else null (left as it is).
export const findable = (s) => (s && s.hidden && (s.kind === 'accordion' || s.kind === 'menu') ? 'until-found' : null);
// What a match in a part asks for: 'press' an accordion title, 'unfold' a Read more, pick a menu's 'tab'; null when shown.
export const revealFor = (s) => {
  if (!s) return null;
  if (s.kind === 'accordion') return s.open ? null : 'press';
  if (s.kind === 'readmore') return s.open ? null : 'unfold';
  if (s.kind === 'menu') return s.shown ? null : 'tab';
  return null;
};

export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body?.classList.contains('is-preview');
  const until = !!doc.body && 'onbeforematch' in doc.body;
  const ITEM = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu[role="tabpanel"]';
  if (until) {
    // site.css hides a shut dropdown with display: none, which Find cannot reach; until-found hides it instead. While a
    // press slides it shut it stays drawn, and a printed page shows every part, as before.
    const css = doc.createElement('style');
    css.className = 'fe-find-reveal-css';
    css.textContent = `${ITEM}[hidden="until-found"] { display: block; }`
      + ` ${ITEM}[data-accordion-moving][hidden] { content-visibility: visible; }`
      + ` @media print { ${ITEM}[hidden], .menu-block .menus > .menu[hidden] { content-visibility: visible; } }`;
    (doc.head || doc.documentElement).appendChild(css);
  }
  const set = (el, want) => {
    const has = el.getAttribute('hidden');
    if (want === has) return;
    if (want === null) el.removeAttribute('hidden'); else el.setAttribute('hidden', want);
  };
  const sync = () => {
    const on = until && live();
    for (const dd of doc.querySelectorAll(ITEM)) set(dd, on ? findable({ kind: 'accordion', hidden: !dd.parentElement.hasAttribute('data-is-open') }) : null);
    for (const m of doc.querySelectorAll(MENU)) {
      if (!m.hasAttribute('hidden')) continue;
      set(m, (on && findable({ kind: 'menu', hidden: true })) || '');
    }
  };
  // Find is about to show a match in a shut part: open it the way a visitor would.
  doc.addEventListener('beforematch', (e) => {
    if (!live()) return;
    const el = e.target;
    if (el.matches?.(ITEM)) {
      const li = el.parentElement;
      if (revealFor({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) === 'press') li.querySelector('.accordion-item__click-target')?.click();
    } else if (el.matches?.(MENU)) {
      const block = el.closest('.menu-block'), k = [...block.querySelectorAll('.menus > .menu')].indexOf(el);
      const tab = block.querySelectorAll('.menu-selects .menu-select-labels')[k];
      if (tab && revealFor({ kind: 'menu', shown: false }) === 'tab') tab.click();
    }
  }, true);
  // Find scrolls a folded Read more's clipped box to its match: unfold it instead, keeping the match where it was on screen.
  doc.addEventListener('scroll', (e) => {
    const box = e.target, w = box?.parentElement;
    if (!box?.matches?.('.fe-more-box') || !w.matches('.fe-more.is-cut') || !live() || !box.scrollTop) return;
    if (revealFor({ kind: 'readmore', open: w.classList.contains('is-open') }) !== 'unfold') return;
    const s = box.scrollTop;
    box.scrollTop = 0;
    w.querySelector(':scope > .fe-more-btn')?.click();
    Promise.all((box.getAnimations?.() || []).map((a) => a.finished)).catch(() => {}).then(() => win.scrollBy(0, s));
  }, true);
  new win.MutationObserver(sync).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'hidden', 'role'] });
  if (doc.body) new win.MutationObserver(sync).observe(doc.body, { attributes: true, attributeFilter: ['class'] }); // Preview on and off
  sync();
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
