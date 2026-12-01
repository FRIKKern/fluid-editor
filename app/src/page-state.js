// Back, Forward and a reload bring back what the visitor had open on a published page (ours, as apps keep their state on
// Back; not read on the oracle, 0005): the accordion items open, each Menu block's shown menu and the Read more texts
// unfolded. It is kept in this history entry's state (history.state.feOpen, beside page.html's feScroll) on pagehide and
// after a press on one of those buttons, so it lasts neither across visits nor tabs. Each part is named by its block's id,
// so a newer Save that removed a block or an item forgets it. Put back at once, before the page puts back its scroll: no
// slide, no focus. An address naming an element (#button-…, #block-…) wins in the block that holds it; a ?find= search
// wins over all of it. A frame (the editor's canvas, Preview) neither keeps nor puts back.
// READ_MORE_SCRIPT (text-readmore.js) carries PAGE_STATE_SCRIPT, so page.html, Preview, Export HTML and Export Site run it.

// An accordion item's name in the state: its block's element id and its place in the list, counted from 1.
export function stateKey(block, item) {
  return `${block}:${item}`;
}

// { acc: accordion blocks, open: their open items, tabs: { block: shown menu's index from 0 }, more: Read mores unfolded }.
export function pageState(doc) {
  const idOf = (el) => el.closest('.sqs-block')?.id || '';
  const acc = [], open = [], tabs = {}, more = [];
  for (const ul of doc.querySelectorAll('ul.accordion-items-container')) {
    const id = idOf(ul);
    if (!id) continue;
    acc.push(id);
    [...ul.children].filter((li) => li.classList.contains('accordion-item')).forEach((li, i) => { if (li.hasAttribute('data-is-open')) open.push(stateKey(id, i + 1)); });
  }
  for (const m of doc.querySelectorAll('.menu-block')) {
    const id = idOf(m), all = [...m.querySelectorAll('.menu-selects .menu-select-labels')], k = all.findIndex((t) => t.classList.contains('is-on'));
    if (id && all.length > 1 && k >= 0) tabs[id] = k;
  }
  for (const w of doc.querySelectorAll('.fe-more.is-open')) { const id = idOf(w); if (id) more.push(id); }
  return { acc, open, tabs, more };
}

// Puts a kept state back on the page. skip(el) true leaves that block as it is. Anything the page no longer has is passed by.
export function restoreState(doc, state, skip = () => false) {
  if (!state || typeof state !== 'object') return;
  const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  const open = new Set(list(state.open));
  const accs = new Set([...list(state.acc), ...[...open].filter((k) => k.includes(':')).map((k) => k.slice(0, k.lastIndexOf(':')))]);
  for (const id of accs) {
    const el = doc.getElementById(id), ul = el?.querySelector('.accordion-items-container');
    if (!ul || skip(el)) continue;
    [...ul.children].filter((li) => li.classList.contains('accordion-item')).forEach((li, i) => {
      const on = open.has(stateKey(id, i + 1));
      if (on) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open');
      li.querySelector('.accordion-item__click-target')?.setAttribute('aria-expanded', String(on));
      // An item folded under a long list's Show more (accordion-more.js) opens the fold, without the scroll a link brings.
      const fold = ul.nextElementSibling;
      if (on && li.hasAttribute('hidden') && fold?.classList.contains('accordion-more')) fold.setAttribute('aria-expanded', 'true');
    });
  }
  const tabs = state.tabs && typeof state.tabs === 'object' ? state.tabs : {};
  for (const id of Object.keys(tabs)) {
    const el = doc.getElementById(id), k = tabs[id];
    if (!el || !Number.isInteger(k) || skip(el)) continue;
    const all = [...el.querySelectorAll('.menu-selects .menu-select-labels')], menus = [...el.querySelectorAll('.menus > .menu')];
    if (!all[k] || all.length !== menus.length) continue;
    all.forEach((t, i) => {
      t.classList.toggle('is-on', i === k);
      menus[i].hidden = i !== k;
      if (t.getAttribute('role') !== 'tab') return; // not yet a tab: menu-tabs.js reads is-on when it makes it one
      t.setAttribute('aria-selected', String(i === k));
      t.tabIndex = i === k ? 0 : -1;
    });
  }
  for (const id of list(state.more)) {
    const el = doc.getElementById(id), w = el?.querySelector('.fe-more'), btn = w?.querySelector('.fe-more-btn');
    if (!btn || skip(el)) continue;
    w.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    const less = btn.getAttribute('data-less');
    if (less) btn.textContent = less;
  }
}

export function bindPageState(doc) {
  const win = doc.defaultView;
  if (win.__pageState || win.top !== win) return;
  win.__pageState = true;
  const plain = (s) => s === null || (typeof s === 'object' && !Array.isArray(s));
  const keep = () => { if (plain(win.history.state)) try { win.history.replaceState({ ...win.history.state, feOpen: pageState(doc) }, ''); } catch {} };
  win.addEventListener('pagehide', keep);
  doc.addEventListener('click', (e) => {
    if (e.target.closest?.('.accordion-item__click-target, .accordion-all, .accordion-more, .menu-select-labels, .fe-more-btn')) win.setTimeout(keep, 0);
  });
  const kept = plain(win.history.state) ? win.history.state?.feOpen : null;
  if (!kept || new URLSearchParams(win.location.search).has('find')) return;
  let id = '';
  try { id = decodeURIComponent(win.location.hash.slice(1)); } catch {}
  const named = id ? doc.getElementById(id) : null;
  restoreState(doc, kept, (el) => !!named && el.contains(named));
}
export const PAGE_STATE_SCRIPT = `(() => {
${stateKey}
${pageState}
${restoreState}
(${bindPageState})(document);
})();`;
