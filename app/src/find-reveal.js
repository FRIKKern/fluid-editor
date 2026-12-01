// The browser's own Find (Ctrl+F, Cmd+F) on a published page reaches the closed parts (ours, as modern docs pages do; not on
// the oracle, 0005). A closed accordion item's dropdown and a Menu block's tabs not shown are hidden="until-found": out of
// sight and of the reading order, yet Find matches in them, and its beforematch presses the item's title (it slides, and the
// address names it, as a press does) or the menu's tab. Read more's folded part is only clipped (text-readmore.js), so Find
// already matches there and scrolls the clipped box to it; that scroll presses Read more and keeps the match in its place.
// A browser without until-found keeps today's behaviour. The editor canvas is left alone; Preview runs it. ACCORDION_MOTION_SCRIPT
// carries FIND_REVEAL_SCRIPT, so page.html, exportPage and Preview have it wherever ACCORDION_SCRIPT runs.

// The hidden value a closed part gets: until-found for an accordion dropdown or a menu, else null (Read more is not hidden).
export function findable(part) {
  return part?.hidden && (part.kind === 'accordion' || part.kind === 'menu') ? 'until-found' : null;
}

// What a match in the part does: press its accordion title, unfold its Read more, pick its menu tab, or null when it shows.
export function revealFor(part) {
  if (part?.kind === 'accordion') return part.open ? null : 'press';
  if (part?.kind === 'readmore') return part.open ? null : 'unfold';
  if (part?.kind === 'menu') return part.shown ? null : 'tab';
  return null;
}

export function bindFindReveal(doc, findable, revealFor) {
  const win = doc.defaultView;
  if (win.__findReveal || !('onbeforematch' in doc.documentElement)) return;
  win.__findReveal = true;
  const live = () => !win.frameElement || doc.body?.classList.contains('is-preview');
  const DD = '.accordion-item > .accordion-item__dropdown', MENU = '.menu-block .menus > .menu';
  const style = doc.createElement('style');
  style.className = 'fe-find-reveal-css';
  // site.css shuts a dropdown with display: none, which Find never reaches; until-found draws nothing instead. Print shows all.
  style.textContent = `${DD}[hidden="until-found"] { display: block; } @media print { ${DD}[hidden], ${MENU}[hidden] { content-visibility: visible !important; } }`;
  doc.head.append(style);
  const partOf = (el) => el.matches(DD)
    ? { kind: 'accordion', open: el.parentElement.hasAttribute('data-is-open'), hidden: !el.parentElement.hasAttribute('data-is-open') && !el.hasAttribute('data-accordion-moving') }
    : { kind: 'menu', shown: !el.hasAttribute('hidden'), hidden: el.hasAttribute('hidden') };
  // Keeps one part's hidden in step: until-found while closed (a dropdown sliding shut stays drawn until it ends), and back
  // to what the page's own scripts set on the canvas.
  const sync = (el) => {
    const part = partOf(el), want = live() ? findable(part) : null, has = el.getAttribute('hidden');
    if (part.kind === 'accordion') {
      if (want && has !== want) el.setAttribute('hidden', want);
      else if (!want && has === 'until-found') el.removeAttribute('hidden');
    } else if (part.hidden && has !== (want || '')) el.setAttribute('hidden', want || '');
  };
  const scan = () => { for (const el of doc.querySelectorAll(`${DD}, ${MENU}`)) sync(el); };
  new win.MutationObserver((records) => {
    for (const r of records) {
      const t = r.target;
      if (r.type === 'childList') { if ([...r.addedNodes].some((n) => n.nodeType === 1)) return scan(); continue; }
      if (t.matches(DD) || t.matches(MENU)) sync(t);
      else if (t.matches('.accordion-item')) { const dd = t.querySelector(':scope > .accordion-item__dropdown'); if (dd) sync(dd); }
    }
  }).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-is-open', 'data-accordion-moving', 'hidden'] });
  // Preview turns on and off with the body's is-preview.
  new win.MutationObserver(scan).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  scan();
  doc.addEventListener('beforematch', (e) => {
    const el = e.target;
    if (!live() || !el.matches?.(`${DD}, ${MENU}`)) return;
    const how = revealFor(partOf(el));
    if (how === 'press') {
      const b = el.parentElement.querySelector('.accordion-item__click-target');
      el.removeAttribute('hidden'); // first, so the slide measures the drawn dropdown
      b?.click();
      // Once slid open, a dropdown below the window comes into view; Find's own scroll ran at the slide's start.
      win.setTimeout(() => {
        const r = el.getBoundingClientRect();
        if (r.top > win.innerHeight || r.bottom < 0) el.scrollIntoView({ block: 'nearest' });
      }, 320);
    } else if (how === 'tab') {
      const block = el.closest('.menu-block'), k = [...el.parentElement.children].indexOf(el);
      block.querySelectorAll('.menu-selects .menu-select-labels')[k]?.click();
    }
  });
  // Find scrolls Read more's clipped box to a match in its folded part: unfold, and move the page by as much instead.
  doc.addEventListener('scroll', (e) => {
    const box = e.target, w = box?.parentElement;
    if (!live() || !box.matches?.('.fe-more > .fe-more-box') || !box.scrollTop) return;
    if (revealFor({ kind: 'readmore', open: !w.classList.contains('is-cut') || w.classList.contains('is-open') }) !== 'unfold') return;
    const by = box.scrollTop;
    box.scrollTop = 0;
    w.querySelector(':scope > .fe-more-btn')?.click();
    win.scrollBy(0, by);
  }, true);
}
export const FIND_REVEAL_SCRIPT = `(${bindFindReveal})(document, ${findable}, ${revealFor});`;
