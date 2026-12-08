// Expand all and Collapse all on a published accordion of four or more items, in Export HTML and in Preview (ours, a common
// long-FAQ pattern, not on the oracle, 0005). A small button above the first title opens every item at once, even in a block
// set to one open item at a time, and reads Collapse all once all are open. The next single press brings the open-one rule
// back. Alt+Shift+ArrowDown and Alt+Shift+ArrowUp on a focused title do the same. accordion-motion.js slides each item, as
// for a pressed title; the pressed button or focused title keeps its place on screen; the address is left alone. A list of
// more than ten items folds after the tenth (accordion-more.js). Each item's title row gets a Copy link button (accordion-link.js).
import { foldAt, moreLabel, unfoldFor, bindAccordionMore } from './accordion-more.js';
import { itemLink, bindItemLinks } from './accordion-link.js';

export function bindAccordionAll(doc) {
  const win = doc.defaultView;
  if (win.__accordionAll) return;
  win.__accordionAll = true;
  const live = () => !win.frameElement || doc.body?.classList.contains('is-preview'); // while editing a press selects
  const itemsOf = (ul) => [...ul.children].filter((li) => li.matches('.accordion-item'));
  const allOpen = (ul) => itemsOf(ul).every((li) => li.hasAttribute('data-is-open'));
  const isList = (el) => el?.matches('ul.accordion-items-container');
  const buttonOf = (ul) => (ul.previousElementSibling?.classList.contains('accordion-all') ? ul.previousElementSibling : null);
  const scan = () => {
    const on = live();
    bindItemLinks(doc, itemLink);
    for (const ul of doc.querySelectorAll('ul.accordion-items-container')) {
      let btn = buttonOf(ul);
      bindAccordionMore(ul);
      if (!on || itemsOf(ul).length < 4) { btn?.remove(); continue; }
      if (!btn) {
        btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'accordion-all';
        btn.style.cssText = 'display:block;margin:0 0 4px auto;padding:4px 0;border:0;background:none;color:inherit;font:inherit;font-size:0.85em;text-decoration:underline;cursor:pointer';
        ul.before(btn);
      }
      const text = allOpen(ul) ? 'Collapse all' : 'Expand all';
      if (btn.textContent !== text) btn.textContent = text;
    }
  };
  // The anchor stays where it was on screen while the items above it slide.
  const hold = (el, top) => {
    const end = win.performance.now() + 350;
    const step = () => {
      const d = el.getBoundingClientRect().top - top;
      if (Math.abs(d) >= 0.5) win.scrollBy(0, d);
      if (win.performance.now() < end) win.requestAnimationFrame(step);
    };
    step();
  };
  let keyed = null;
  // In a one-at-a-time block with several open, a press on an open title leaves it the only one open: it is marked shut
  // here, before ACCORDION_SCRIPT's handler, which then opens it and shuts the rest.
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('.accordion-item__click-target');
    if (!b || !live()) return;
    const li = b.closest('.accordion-item'), ul = li?.parentElement;
    if (!isList(ul) || ul.dataset.shouldAllowMultipleOpenItems === 'true' || !li.hasAttribute('data-is-open') || ul.querySelectorAll(':scope > .accordion-item[data-is-open]').length < 2) return;
    li.removeAttribute('data-is-open');
  }, true);
  doc.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.accordion-all');
    const ul = btn?.nextElementSibling;
    const k = keyed;
    keyed = null;
    if (!isList(ul) || !live()) return;
    const open = k ? k.open : !allOpen(ul), anchor = k ? k.anchor : btn, top = anchor.getBoundingClientRect().top;
    for (const li of itemsOf(ul)) {
      const t = li.querySelector(':scope > .accordion-item__title-wrapper > .accordion-item__click-target');
      if (!t) continue;
      if (open) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open');
      t.setAttribute('aria-expanded', String(open));
    }
    scan();
    hold(anchor, top);
  });
  // The keys go through the button's click, so accordion-motion.js knows the change was asked for and slides it.
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const b = e.target.closest?.('.accordion-item__click-target');
    if (!b || !e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey || !live()) return;
    const ul = b.closest('.accordion-item')?.parentElement;
    if (!isList(ul)) return;
    const btn = buttonOf(ul);
    if (!btn) return;
    e.preventDefault();
    keyed = { open: e.key === 'ArrowDown', anchor: b };
    btn.click();
  });
  const start = () => {
    const watch = new win.MutationObserver(scan);
    watch.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'id'] });
    watch.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
    scan();
  };
  if (doc.body) start(); else doc.addEventListener('DOMContentLoaded', start);
}
export const ACCORDION_ALL_SCRIPT = `(() => {
${foldAt}
${moreLabel}
${unfoldFor}
${bindAccordionMore}
${itemLink}
${bindItemLinks}
(${bindAccordionAll})(document);
})();`;
