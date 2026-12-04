// A published accordion of more than ten items shows its first ten and a 'Show 14 more' button under them (ours, as long FAQ
// lists do; not on the oracle, 0005). A press shows the rest, sliding in (at once for less motion), and the button reads Show
// fewer, which folds them back and keeps the button in view. A folded item is hidden="until-found": out of the reading order,
// yet the browser's Find reaches it (beforematch). An item opened by its address, the page's Search Field (search-find.js) or
// Expand all (accordion-all.js) opens the fold to it. Print shows every item (site.css). The editor canvas shows every item.
// accordion-all.js runs bindAccordionMore on each list from its scan; ACCORDION_ALL_SCRIPT carries these four as text.

// How many items stay shown of n, or null when there is nothing to fold.
export function foldAt(n, keep) {
  return n > keep ? keep : null;
}

export function moreLabel(hidden, open) {
  return open ? 'Show fewer' : `Show ${hidden} more`;
}

// Opens the fold of the item's list and brings the item into view; false when it was not folded.
export function unfoldFor(item) {
  const ul = item.parentElement, btn = ul?.nextElementSibling;
  if (!btn?.classList.contains('accordion-more') || btn.getAttribute('aria-expanded') === 'true') return false;
  btn.setAttribute('aria-expanded', 'true');
  bindAccordionMore(ul);
  item.scrollIntoView?.({ block: 'nearest' });
  return true;
}

// Folds or unfolds one list to its button's state; safe to run on every change of the page.
export function bindAccordionMore(ul) {
  const doc = ul.ownerDocument, win = doc.defaultView;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview'); // while editing every item shows
  const items = [...ul.children].filter((li) => li.matches('.accordion-item'));
  const keep = live() ? foldAt(items.length, 10) : null;
  let btn = ul.nextElementSibling?.classList.contains('accordion-more') ? ul.nextElementSibling : null;
  if (keep === null) {
    for (const li of items) if (li.hasAttribute('hidden')) li.removeAttribute('hidden');
    if (btn) {
      if (btn.dataset.ownId) ul.removeAttribute('id');
      btn.remove();
    }
    return;
  }
  if (!btn) {
    btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'accordion-more';
    btn.style.cssText = 'display:block;margin:8px 0 0;padding:4px 0;border:0;background:none;color:inherit;font:inherit;font-size:0.85em;text-decoration:underline;cursor:pointer';
    if (!ul.id) {
      ul.id = 'accordion-list-' + (items[0].querySelector('.accordion-item__click-target')?.id.replace(/^button-/, '') || Math.random().toString(36).slice(2));
      btn.dataset.ownId = '1';
    }
    btn.setAttribute('aria-controls', ul.id);
    btn.setAttribute('aria-expanded', 'false');
    ul.after(btn);
  }
  if (!win.__accordionMore) {
    win.__accordionMore = true;
    doc.addEventListener('click', (e) => {
      const b = e.target.closest?.('.accordion-more'), list = b?.previousElementSibling;
      if (!list?.classList.contains('accordion-items-container') || !live()) return;
      const open = b.getAttribute('aria-expanded') !== 'true', was = [...list.children].filter((li) => li.hasAttribute('hidden'));
      b.setAttribute('aria-expanded', String(open));
      // Folding back shuts what is open below the fold, so it stays folded.
      if (!open) for (const li of [...list.children].slice(10)) if (li.hasAttribute('data-is-open')) { li.removeAttribute('data-is-open'); li.querySelector('.accordion-item__click-target')?.setAttribute('aria-expanded', 'false'); }
      bindAccordionMore(list);
      if (!open) b.scrollIntoView?.({ block: 'nearest' });
      else if (!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        for (const li of was) li.animate?.({ opacity: [0, 1], transform: ['translateY(-8px)', 'none'] }, { duration: 300, easing: 'ease' });
      }
    });
    // The browser's Find lifts hidden="until-found" itself; the rest of the fold opens with it.
    doc.addEventListener('beforematch', (e) => { if (e.target.matches?.('.accordion-item')) unfoldFor(e.target); });
    // The Search Field's current match in a folded title (a match in a description opens its item, below).
    new win.MutationObserver(() => {
      const li = doc.querySelector('.accordion-item[hidden] mark.fe-find.is-current')?.closest('.accordion-item');
      if (li) unfoldFor(li);
    }).observe(doc.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  if (btn.getAttribute('aria-expanded') !== 'true') {
    const opened = items.slice(keep).find((li) => li.hasAttribute('data-is-open'));
    if (opened) { unfoldFor(opened); return; }
  }
  const open = btn.getAttribute('aria-expanded') === 'true';
  items.forEach((li, i) => {
    const fold = !open && i >= keep;
    if (fold && li.getAttribute('hidden') !== 'until-found') li.setAttribute('hidden', 'until-found');
    else if (!fold && li.hasAttribute('hidden')) li.removeAttribute('hidden');
  });
  const text = moreLabel(items.length - keep, open);
  if (btn.textContent !== text) btn.textContent = text;
}
