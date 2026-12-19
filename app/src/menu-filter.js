// A published Menu block's filter chips (ours): marks the owner already writes on an item's name or description, in
// brackets or between slashes, such as (V), (GF) or /vg/, become a row of chips above the shown menu, one per mark found in
// any of the block's menus, named from MARK_NAMES or by the mark itself. Pressing chips (buttons with aria-pressed) shows
// only the items carrying every picked mark, a polite live line says 'Showing 2 of 3' of the shown menu, sections left
// empty fold away, and Clear shows them all. The pick holds across the block's menu names (menu-tabs.js). A block with
// no marks gets no row. The editor canvas is unchanged: this runs on the published page, Export and Preview, appended to
// MENU_TABS_SCRIPT, so it names nothing outside itself and its arguments.
export const MARK_NAMES = { V: 'Vegetarian', VG: 'Vegan', VE: 'Vegan', GF: 'Gluten free', DF: 'Dairy free', N: 'Contains nuts', S: 'Spicy' };

// The marks in a line, in order, each once, upper case: '(V)', '(V, GF)' or '/gf/' of one to three letters each. A known
// mark may be written in any case; another must be capitals in brackets, so '(add)' or 'Tea / no marks' carry none.
// A Set says which are found already: out.includes read the whole list for every mark, so time grew with the square of
// the marks (18,000 different ones took about 1.2 s, read again on every chip press).
export function marksOf(text) {
  const known = { V: 1, VG: 1, VE: 1, GF: 1, DF: 1, N: 1, S: 1 }, out = [], seen = new Set();
  for (const m of String(text ?? '').matchAll(/\(([A-Za-z]{1,3}(?:\s*,\s*[A-Za-z]{1,3})*)\)|(?:^|\s)\/([A-Za-z]{1,3})\/(?=\s|$|[.,;])/g)) {
    for (const raw of (m[1] ?? m[2]).split(/\s*,\s*/)) {
      const k = raw.toUpperCase();
      if ((known[k] || (m[1] && raw === k)) && !seen.has(k)) { seen.add(k); out.push(k); }
    }
  }
  return out;
}

export function bindMenuFilter(doc, marksOf, names) {
  const win = doc.defaultView;
  if (win.__menuFilter) return;
  win.__menuFilter = true;
  const picks = new Map(); // a block's id: its picked marks, kept across a redraw of the page
  const keyOf = (block) => block.closest('.sqs-block')?.id || '';
  const itemMarks = (it) => marksOf([...it.querySelectorAll('.menu-item-title, .menu-item-description, .menu-item-option')].map((e) => e.textContent).join(' '));
  const apply = (block) => {
    const row = block.querySelector(':scope > .menu-filter');
    const on = row ? [...row.querySelectorAll('.menu-filter-chip[aria-pressed="true"]')].map((b) => b.dataset.mark) : [];
    if (row) picks.set(keyOf(block), on);
    const narrowed = on.length > 0 || !!block.querySelector('.menus .menu-item[data-find-out]');
    for (const sec of block.querySelectorAll('.menus > .menu .menu-section')) {
      let any = false;
      for (const it of sec.querySelectorAll('.menu-item')) {
        // A Set of the item's marks: has.includes read them all for every picked chip, so pressing every chip of an item
        // with many marks took time with the square of the marks (18,000 took about 1.3 s a press).
        const has = new Set(itemMarks(it)), ok = on.every((k) => has.has(k)) && !it.hasAttribute('data-find-out');
        if (it.hidden !== !ok) it.hidden = !ok;
        any = any || ok;
      }
      if (sec.hidden !== (!any && narrowed)) sec.hidden = !any && narrowed;
    }
    if (!row) return;
    const shown = block.querySelector('.menus > .menu:not([hidden])'), all = shown ? shown.querySelectorAll('.menu-item') : [];
    row.querySelector('.menu-filter-clear').hidden = !on.length;
    // Words in the Find a dish box (menu-find.js): its own line gives the count.
    row.querySelector('.menu-filter-count').textContent = on.length && !block.dataset.find ? `Showing ${[...all].filter((e) => !e.hidden).length} of ${all.length}` : '';
  };
  const upgrade = () => {
    for (const block of doc.querySelectorAll('.menu-block')) {
      if (block.querySelector(':scope > .menu-filter')) continue;
      const found = [], seen = new Set();
      for (const it of block.querySelectorAll('.menus .menu-item')) for (const k of itemMarks(it)) if (!seen.has(k)) { seen.add(k); found.push(k); }
      if (!found.length) continue;
      // The picks kept across a redraw, as a Set: kept.includes read them all for every chip, the same square.
      const kept = new Set(picks.get(keyOf(block)) || []);
      const row = doc.createElement('div');
      row.className = 'menu-filter';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Filter the menu');
      for (const k of found) {
        const b = doc.createElement('button');
        b.type = 'button'; b.className = 'menu-filter-chip'; b.dataset.mark = k;
        b.textContent = names[k] || k;
        b.setAttribute('aria-pressed', String(kept.has(k)));
        row.append(b);
      }
      const clear = doc.createElement('button');
      clear.type = 'button'; clear.className = 'menu-filter-clear'; clear.textContent = 'Clear';
      const count = doc.createElement('div');
      count.className = 'menu-filter-count';
      count.setAttribute('aria-live', 'polite');
      row.append(clear, count);
      block.querySelector(':scope > .menus')?.before(row);
      // Another menu name shown: the pick holds, the count reads the menu now shown.
      for (const m of block.querySelectorAll(':scope > .menus > .menu')) new win.MutationObserver(() => apply(block)).observe(m, { attributes: true, attributeFilter: ['hidden'] });
      apply(block);
    }
  };
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('.menu-filter button');
    if (!b || !doc.contains(b)) return;
    const block = b.closest('.menu-block');
    if (b.classList.contains('menu-filter-clear')) {
      for (const c of block.querySelectorAll('.menu-filter-chip')) c.setAttribute('aria-pressed', 'false');
      block.querySelector('.menu-filter-chip')?.focus();
    } else b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    apply(block);
  });
  // The Find a dish box marked items data-find-out (menu-find.js): hide them with the chips' pick.
  doc.addEventListener('menu-narrow', (e) => { if (e.target.matches?.('.menu-block')) apply(e.target); });
  upgrade();
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const MENU_FILTER_SCRIPT = `(${bindMenuFilter})(document, ${marksOf}, ${JSON.stringify(MARK_NAMES)});`;
