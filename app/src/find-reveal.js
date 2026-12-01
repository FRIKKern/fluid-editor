// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do; not on
// the oracle, 0005). Once the visitor presses the Find keys, a closed accordion item's dropdown and a Menu block's menus not
// shown carry hidden="until-found": still shut and out of the reading order, yet Find reads their words and fires
// beforematch, and here the item's title is pressed (it slides and names the address, as a press does) or the menu's own tab.
// A cut Read more Text is clipped, not hidden: when Find scrolls its folded box to a match, its button is pressed and the page
// keeps the match where it was. When the page has the focus again the parts go back to plain hidden, so a page nobody
// searches is drawn and measured as before. A browser without until-found keeps today's behaviour. The canvas is left alone;
// Preview, page.html and the exports run it (ACCORDION_MOTION_SCRIPT). site.css draws an until-found dropdown as a block.

// The hidden attribute a closed part carries while Find may look, or null for one that stays as it is.
export function findable({ hidden, kind }) {
  return hidden && (kind === 'accordion' || kind === 'menu') ? 'until-found' : null;
}

// What a match inside a part does: press its accordion title, unfold its Read more, pick its Menu tab; null when shown.
export function revealFor({ kind, open, shown }) {
  if (kind === 'accordion') return open ? null : 'press';
  if (kind === 'readmore') return open ? null : 'unfold';
  if (kind === 'menu') return shown ? null : 'tab';
  return null;
}

export function bindFindReveal(doc, isFindable = findable, reveal = revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal || !doc.body || !('onbeforematch' in doc.body)) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview');
  const DD = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu[role="tabpanel"]';
  let armed = false;
  const sync = () => {
    const on = armed && live();
    if (!on && !doc.querySelector('[hidden="until-found"]')) return;
    for (const dd of doc.querySelectorAll(DD)) {
      const closed = !dd.parentElement.hasAttribute('data-is-open') && !dd.hasAttribute('data-accordion-moving');
      const v = on ? isFindable({ hidden: closed, kind: 'accordion' }) : null;
      if (v) { if (dd.getAttribute('hidden') !== v) dd.setAttribute('hidden', v); } else if (dd.getAttribute('hidden') === 'until-found') dd.removeAttribute('hidden');
    }
    // A menu not shown keeps its hidden attribute; only its value changes (menu-tabs.js and search-find.js read it as true).
    for (const m of doc.querySelectorAll(MENU)) {
      if (!m.hasAttribute('hidden')) continue;
      const v = (on && isFindable({ hidden: true, kind: 'menu' })) || '';
      if (m.getAttribute('hidden') !== v) m.setAttribute('hidden', v);
    }
  };
  // The part is opened before the browser lifts the attribute, so the slide reads the item's full height.
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live() || !el?.matches) return;
    if (el.matches(DD)) {
      const li = el.parentElement;
      if (reveal({ kind: 'accordion', open: li.hasAttribute('data-is-open') }) !== 'press') return;
      el.removeAttribute('hidden');
      li.querySelector(':scope > .accordion-item__title-wrapper .accordion-item__click-target')?.click();
    } else if (el.matches(MENU)) {
      const block = el.closest('.menu-block'), menus = [...block.querySelectorAll('.menus > .menu')];
      const tab = [...block.querySelectorAll('.menu-selects .menu-select-labels')][menus.indexOf(el)];
      if (reveal({ kind: 'menu', shown: !el.hasAttribute('hidden') }) === 'tab') tab?.click();
    }
  }, true);
  // Find scrolls a clipped box (overflow: hidden) to its match; scroll events do not bubble, so this listens in capture.
  doc.addEventListener('scroll', (e) => {
    const box = e.target, w = box?.parentElement;
    if (!armed || !live() || !box.classList?.contains('fe-more-box') || !w?.classList.contains('is-cut') || !box.scrollTop) return;
    if (reveal({ kind: 'readmore', open: w.classList.contains('is-open') }) !== 'unfold') return;
    const y = box.scrollTop;
    box.scrollTop = 0;
    w.querySelector(':scope > .fe-more-btn')?.click();
    win.scrollBy(0, y);
  }, true);
  // The Find keys arm it (a key the page took for itself does not); the page's focus coming back, as Find closes, disarms it.
  win.addEventListener('keydown', (e) => {
    const find = ((e.metaKey || e.ctrlKey) && !e.altKey && (e.code === 'KeyF' || e.code === 'KeyG')) || e.key === 'F3';
    if (!find || e.defaultPrevented || !live()) return;
    armed = true;
    sync();
  });
  win.addEventListener('focus', () => { if (armed) { armed = false; sync(); } });
  new win.MutationObserver(sync).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden', 'role'] });
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
