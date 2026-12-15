// Find a dish (ours; the oracle has none): a published Menu block of more than twelve items gets a search box above its
// items, beside the filter chips (menu-filter.js). Typing shows only the items whose name or description (marks among
// them, prices not) hold every typed word, any case, inside words, accents ignored. It marks the others data-find-out and
// asks the chips' own apply to hide them (a 'menu-narrow' event), so chips and words narrow together and empty sections
// fold away; the words hold across the block's menu names. A polite line says 'Showing 3 of 24' of the shown menu, or
// No dishes found; Clear or Escape empties the box. Appended to MENU_TABS_SCRIPT, so it names nothing outside itself.
export const MENU_FIND_MIN = 13;

// Lower case, accents gone: 'Crème Brûlée' is 'creme brulee'.
export function foldWords(s) {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// True when the text holds every word, folded, anywhere (inside words too); no words match all.
export function itemMatches(text, words) {
  const fold = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const t = fold(text);
  return words.every((w) => t.includes(fold(w)));
}

export function bindMenuFind(doc, fold, matches, min) {
  const win = doc.defaultView;
  if (win.__menuFind) return;
  win.__menuFind = true;
  const kept = new Map(); // a block's id: its typed words, kept across a redraw of the page
  const keyOf = (block) => block.closest('.sqs-block')?.id || '';
  const textOf = (it) => [...it.querySelectorAll('.menu-item-title, .menu-item-description, .menu-item-option')].map((e) => e.textContent).join(' ');
  const count = (block) => {
    const box = block.querySelector(':scope > .menu-find');
    if (!box) return;
    const typed = box.querySelector('input').value.trim() !== '';
    const shown = block.querySelector('.menus > .menu:not([hidden])'), all = shown ? [...shown.querySelectorAll('.menu-item')] : [];
    const n = all.filter((e) => !e.hidden).length, line = box.querySelector('.menu-find-count');
    const text = !typed ? '' : n ? `Showing ${n} of ${all.length}` : 'No dishes found';
    if (line.textContent !== text) line.textContent = text;
    box.querySelector('.menu-find-clear').hidden = !typed;
  };
  const apply = (block) => {
    const input = block.querySelector(':scope > .menu-find input');
    if (!input) return;
    kept.set(keyOf(block), input.value);
    const words = fold(input.value).split(/\s+/).filter(Boolean);
    if (words.length) block.dataset.find = '1'; else delete block.dataset.find;
    for (const it of block.querySelectorAll('.menus .menu-item')) it.toggleAttribute('data-find-out', !matches(textOf(it), words));
    block.dispatchEvent(new win.Event('menu-narrow', { bubbles: true }));
    count(block);
  };
  const upgrade = () => {
    for (const block of doc.querySelectorAll('.menu-block')) {
      if (block.querySelector(':scope > .menu-find')) continue;
      const menus = block.querySelector(':scope > .menus');
      if (!menus || menus.querySelectorAll('.menu-item').length < min) continue;
      const box = doc.createElement('div');
      box.className = 'menu-find';
      box.setAttribute('role', 'search');
      const input = doc.createElement('input');
      input.type = 'search'; input.className = 'menu-find-input'; input.placeholder = 'Find a dish';
      input.setAttribute('aria-label', 'Find a dish');
      input.value = kept.get(keyOf(block)) || '';
      const clear = doc.createElement('button');
      clear.type = 'button'; clear.className = 'menu-find-clear'; clear.textContent = 'Clear'; clear.hidden = true;
      const line = doc.createElement('div');
      line.className = 'menu-find-count';
      line.setAttribute('aria-live', 'polite');
      box.append(input, clear, line);
      menus.before(box);
      input.addEventListener('input', () => apply(block));
      input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value) { e.preventDefault(); input.value = ''; apply(block); } });
      clear.addEventListener('click', () => { input.value = ''; apply(block); input.focus(); });
      // A chip pressed or another menu name shown hides other items: the line reads them again.
      new win.MutationObserver(() => count(block)).observe(menus, { attributes: true, attributeFilter: ['hidden'], subtree: true });
      apply(block);
    }
  };
  upgrade();
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const MENU_FIND_SCRIPT = `(${bindMenuFind})(document, ${foldWords}, ${itemMatches}, ${MENU_FIND_MIN});`;
