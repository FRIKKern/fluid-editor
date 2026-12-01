// Back, Forward and a reload bring back what the visitor had open on a published page (ours, as apps keep their state on
// Back): the accordion items, each Menu block's shown menu and the unfolded Read mores. The state rides in the page's own
// history entry (history.state.fePage, beside page.html's feScroll), per block, so it lasts no longer than that entry and a
// new Save that removed a block or an item forgets it. An address naming an element (#button-…, a menu's name, an id in a
// Read more) keeps what that address opened; a ?find= search restores nothing. Restored items open at once: nothing slides
// (accordion-motion.js moves only on a press) and the focus stays. A frame (the canvas, Preview) keeps no state.
// PAGE_STATE_SCRIPT rides on READ_MORE_SCRIPT, so page.html and the exports run it with the accordion's script.

export const stateKey = (block, item) => `${block}:${item}`;

// What is open now: { open: ['block-a1:2'], seen: ['block-a1'], tabs: { 'block-m1': 1 }, more: ['block-t1'] }. seen names
// every accordion kept, so an item the visitor shut (Expand First's) stays shut on Back.
export function pageState(doc) {
  const blockOf = (el) => el.closest('.sqs-block[id]')?.id || '';
  const out = { open: [], seen: [], tabs: {}, more: [] };
  for (const ul of doc.querySelectorAll('.accordion-items-container')) {
    const id = blockOf(ul);
    if (!id) continue;
    out.seen.push(id);
    [...ul.children].filter((li) => li.classList.contains('accordion-item')).forEach((li, i) => { if (li.hasAttribute('data-is-open')) out.open.push(stateKey(id, i + 1)); });
  }
  for (const m of doc.querySelectorAll('.menu-block')) {
    const id = blockOf(m), tabs = [...m.querySelectorAll('.menu-selects .menu-select-labels')];
    if (id && tabs.length > 1) out.tabs[id] = Math.max(0, tabs.findIndex((t) => t.classList.contains('is-on')));
  }
  for (const w of doc.querySelectorAll('.fe-more.is-open')) { const id = blockOf(w); if (id) out.more.push(id); }
  return out;
}

// Puts a kept state back, setting the blocks' own attributes as their scripts do. held: the element the address names; the
// item, menu or Read more holding it keeps what the address opened. Blocks and items the state does not know are left.
export function restoreState(doc, state, held) {
  if (!state || typeof state !== 'object') return;
  const list = (v) => (Array.isArray(v) ? v.map(String) : []);
  const open = new Set(list(state.open)), more = new Set(list(state.more)), seen = new Set(list(state.seen));
  const tabs = state.tabs && typeof state.tabs === 'object' ? state.tabs : {};
  const blockOf = (el) => el.closest('.sqs-block[id]')?.id || '';
  const has = (el) => !!held && el.contains(held);
  for (const ul of doc.querySelectorAll('.accordion-items-container')) {
    const id = blockOf(ul), items = [...ul.children].filter((li) => li.classList.contains('accordion-item'));
    const known = seen.has(id) || items.some((li, i) => open.has(stateKey(id, i + 1)));
    if (!id || !known || (has(ul) && ul.dataset.shouldAllowMultipleOpenItems !== 'true')) continue;
    items.forEach((li, i) => {
      if (has(li)) return;
      const on = open.has(stateKey(id, i + 1));
      if (on) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open');
      li.querySelector('.accordion-item__click-target')?.setAttribute('aria-expanded', String(on));
    });
  }
  for (const m of doc.querySelectorAll('.menu-block')) {
    const k = tabs[blockOf(m)], labels = [...m.querySelectorAll('.menu-selects .menu-select-labels')], menus = [...m.querySelectorAll('.menus > .menu')];
    if (!Number.isInteger(k) || k < 0 || k >= labels.length || labels.length !== menus.length || has(m)) continue;
    labels.forEach((t, i) => {
      t.classList.toggle('is-on', i === k);
      if (t.hasAttribute('role')) { t.setAttribute('aria-selected', String(i === k)); t.tabIndex = i === k ? 0 : -1; }
      menus[i].hidden = i !== k;
    });
  }
  for (const w of doc.querySelectorAll('.fe-more')) {
    const btn = w.querySelector(':scope > .fe-more-btn');
    if (!more.has(blockOf(w)) || !btn || has(w)) continue;
    w.classList.toggle('is-open', true);
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = btn.dataset.less;
  }
}

// The page's script: restores the kept state once, then keeps it after each press that may change it, on a hashchange and
// on pagehide. It names only its argument, pageState, restoreState and stateKey (PAGE_STATE_SCRIPT writes those first).
export function bindPageState(doc) {
  const win = doc.defaultView;
  if (!win || win.__pageState || win.top !== win) return;
  win.__pageState = true;
  const h = win.history, plain = (s) => s === null || (typeof s === 'object' && !Array.isArray(s));
  const keep = () => { if (plain(h.state)) try { h.replaceState({ ...h.state, fePage: pageState(doc) }, ''); } catch {} };
  let find = '', id = '';
  try { find = new URLSearchParams(win.location.search).get('find')?.trim() || ''; } catch {}
  try { id = decodeURIComponent(win.location.hash.slice(1)); } catch {}
  const kept = plain(h.state) ? h.state?.fePage : null;
  if (kept && !find) restoreState(doc, kept, (id && doc.getElementById(id)) || null);
  const later = () => win.setTimeout(keep, 0); // after the block's own handler has run
  const SEL = '.accordion-item__click-target, .accordion-all, .menu-block .menu-select-labels, .fe-more-btn';
  doc.addEventListener('click', (e) => { if (e.target.closest?.(SEL)) later(); });
  doc.addEventListener('keydown', (e) => { if (e.target.closest?.('.menu-block .menu-select-labels')) later(); });
  win.addEventListener('hashchange', later);
  win.addEventListener('pagehide', keep);
}
export const PAGE_STATE_SCRIPT = `(() => { const stateKey = ${stateKey};\n${pageState}\n${restoreState}\n(${bindPageState})(document); })();`;
