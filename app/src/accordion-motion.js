// A published accordion item slides open and shut (ours, inferred: the published accordion was not read, 0005). ACCORDION_SCRIPT
// still only sets data-is-open; this watches that attribute and grows the item's dropdown from 0 to its height over 0.3 s, or
// shrinks it back, with Web Animations. Only a press on a title moves: a link's #id and Expand First open at once, and so does
// every press for a visitor who asks for less motion. While it shrinks, data-accordion-moving keeps the dropdown shown (site.css).
import { ACCORDION_ALL_SCRIPT } from './accordion-all.js';
import { FIND_REVEAL_SCRIPT } from './find-reveal.js';

export function bindAccordionMotion(doc) {
  const win = doc.defaultView;
  if (win.__accordionMotion) return;
  win.__accordionMotion = true;
  const runs = new WeakMap();
  let pressed = false;
  // Capture runs before ACCORDION_SCRIPT's own click handler, so the attribute changes it makes are known to come from a press;
  // Expand all and Collapse all (accordion-all.js) count as one.
  doc.addEventListener('click', (e) => {
    if (!e.target.closest?.('.accordion-item__click-target, .accordion-all') || (win.frameElement && !doc.body.classList.contains('is-preview'))) return;
    pressed = true;
    win.setTimeout(() => { pressed = false; }, 0);
  }, true);
  const move = (li, open) => {
    const dd = li.querySelector(':scope > .accordion-item__dropdown');
    if (open && dd?.getAttribute('hidden') === 'until-found') dd.removeAttribute('hidden'); // find-reveal.js: drawn, so it measures
    if (!dd?.animate) return;
    const run = runs.get(dd);
    dd.setAttribute('data-accordion-moving', '');
    dd.style.overflow = 'hidden'; // first, so the heights read include the description's margins
    const now = dd.getBoundingClientRect().height;
    run?.cancel();
    const full = dd.getBoundingClientRect().height;
    const from = run ? now : open ? 0 : full, to = open ? full : 0;
    const a = dd.animate({ height: [`${from}px`, `${to}px`] }, { duration: 300, easing: 'ease' });
    runs.set(dd, a);
    // The plus's upright bar turns in step (the arrow has its own transition in site.css).
    li.querySelector(':scope > .accordion-item__title-wrapper .plus__vertical-line')?.animate({ transform: open ? ['rotate(90deg)', 'rotate(0deg)'] : ['rotate(0deg)', 'rotate(90deg)'] }, { duration: 300, easing: 'ease' });
    a.onfinish = () => {
      if (runs.get(dd) !== a) return;
      runs.delete(dd);
      dd.removeAttribute('data-accordion-moving');
      dd.style.overflow = '';
    };
  };
  new win.MutationObserver((records) => {
    if (!pressed || win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new Set();
    for (const r of records) {
      const li = r.target;
      if (seen.has(li) || !li.classList?.contains('accordion-item')) continue;
      seen.add(li);
      // The item's first record holds its state before the press; move only when that state really changed.
      const open = li.hasAttribute('data-is-open'), was = records.filter((x) => x.target === li)[0].oldValue !== null;
      if (open !== was) move(li, open);
    }
  }).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-is-open'], attributeOldValue: true, subtree: true });
}
// The browser's Find opens the closed parts (find-reveal.js).
export const ACCORDION_MOTION_SCRIPT = `(${bindAccordionMotion})(document);${ACCORDION_ALL_SCRIPT}\n${FIND_REVEAL_SCRIPT}`;
