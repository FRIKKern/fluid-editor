// Back, Forward and a reload bring back what the visitor had open on a published page (ours, as apps keep their state on
// Back): the accordion items open (data-is-open), each Menu block's shown tab, each Read more and each accordion list past
// ten unfolded (Show more). The state rides in this page's history entry (history.state.fePageState, beside page.html's
// feScroll), per block, so it is never kept across visits or tabs, and a newer Save that dropped a block or item simply
// forgets it. An address naming an element
// (#button-…) leaves that element's block to the address; a ?find= search leaves the whole page to the search. Restored
// items open at once: no slide (accordion-motion.js moves only on a press) and no focus move. READ_MORE_SCRIPT carries
// it, so page.html, Preview and both exports run it. Each function names nothing outside itself but the others here.
// Charts' hidden series, tables' sort and filter, and Compare's split ride along too (page-state-more.js).
import { moreState, restoreMore } from './page-state-more.js';

// An accordion item's key: the block's element id and the item's number from 1, as in its #button-<block>-<n>.
export function stateKey(block, item) {
  return `${block}:${item}`;
}

// What is open now: { open: [keys], shut: [accordion blocks with none open], tabs: { block: shown tab from 0 }, more: [blocks],
// unfolded: [accordion blocks whose list past ten is shown (accordion-more.js's Show more)] }.
export function pageState(doc) {
  const blockOf = (el) => el.closest('[id^="block-"]')?.id;
  const state = { open: [], shut: [], tabs: {}, more: [], unfolded: [] };
  for (const ul of doc.querySelectorAll('.accordion-items-container')) {
    const id = blockOf(ul);
    if (!id) continue;
    const items = [...ul.children].filter((li) => li.classList.contains('accordion-item'));
    const before = state.open.length;
    items.forEach((li, i) => { if (li.hasAttribute('data-is-open')) state.open.push(stateKey(id, i + 1)); });
    if (state.open.length === before) state.shut.push(id);
    const fold = ul.nextElementSibling;
    if (fold?.classList.contains('accordion-more') && fold.getAttribute('aria-expanded') === 'true') state.unfolded.push(id);
  }
  for (const m of doc.querySelectorAll('.menu-block')) {
    const id = blockOf(m), k = [...m.querySelectorAll('.menu-select-labels')].findIndex((t) => t.classList.contains('is-on'));
    if (id && k > 0) state.tabs[id] = k;
  }
  for (const w of doc.querySelectorAll('.fe-more.is-open')) { const id = blockOf(w); if (id) state.more.push(id); }
  return Object.assign(state, moreState(doc));
}

// Puts a kept state back. A block or item the page no longer has is passed over; skip is a block id left as it is.
export function restoreState(doc, state, skip) {
  if (!state || typeof state !== 'object') return;
  const at = (id) => (id && id !== skip ? doc.getElementById(id) : null);
  const open = new Map();
  for (const key of Array.isArray(state.open) ? state.open : []) {
    const cut = String(key).lastIndexOf(':'), id = String(key).slice(0, cut), n = Number(String(key).slice(cut + 1));
    if (cut > 0 && Number.isInteger(n) && n > 0) open.set(id, [...(open.get(id) || []), n]);
  }
  for (const id of Array.isArray(state.shut) ? state.shut : []) if (!open.has(id)) open.set(id, []);
  for (const [id, ns] of open) {
    const items = [...(at(id)?.querySelectorAll('.accordion-item') || [])];
    if (!items.length || ns.some((n) => n > items.length)) continue; // a Save since then changed this block: forget it
    items.forEach((li, i) => {
      const on = ns.includes(i + 1);
      if (on) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open');
      li.querySelector('.accordion-item__click-target')?.setAttribute('aria-expanded', String(on));
    });
  }
  // A list folded after ten (accordion-more.js) unfolds when it holds an open folded item or was unfolded: no scroll, no focus.
  const unfolded = Array.isArray(state.unfolded) ? state.unfolded : [];
  for (const id of new Set([...open.keys(), ...unfolded])) {
    const items = [...(at(id)?.querySelectorAll('.accordion-item') || [])], btn = items[0]?.parentElement?.nextElementSibling;
    if (!btn?.classList.contains('accordion-more')) continue;
    if (!unfolded.includes(id) && !items.some((li) => li.hasAttribute('hidden') && li.hasAttribute('data-is-open'))) continue;
    for (const li of items) li.removeAttribute('hidden');
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = 'Show fewer';
  }
  for (const [id, k] of Object.entries(state.tabs && typeof state.tabs === 'object' ? state.tabs : {})) {
    const block = at(id), tabs = [...(block?.querySelectorAll('.menu-select-labels') || [])], menus = [...(block?.querySelectorAll('.menus > .menu') || [])];
    if (!Number.isInteger(k) || k < 0 || k >= tabs.length || tabs.length !== menus.length) continue;
    tabs.forEach((t, i) => {
      t.classList.toggle('is-on', i === k);
      if (t.hasAttribute('role')) { t.setAttribute('aria-selected', String(i === k)); t.tabIndex = i === k ? 0 : -1; }
      menus[i].hidden = i !== k;
    });
  }
  for (const id of Array.isArray(state.more) ? state.more : []) {
    const w = at(id)?.querySelector('.fe-more'), btn = w?.querySelector('.fe-more-btn');
    if (!w || !btn) continue;
    w.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = btn.dataset.less;
  }
  restoreMore(doc, state, skip);
}

// The page's script: puts the kept state back once, then keeps it after each press, key and #id change, and on leaving.
export function bindPageState(doc) {
  const win = doc.defaultView;
  if (win.__pageState) return;
  win.__pageState = true;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview');
  const plain = (s) => s === null || (typeof s === 'object' && !Array.isArray(s));
  let find = false, skip;
  try { find = new win.URLSearchParams(win.location.search).has('find'); } catch {}
  try { const id = decodeURIComponent(win.location.hash.slice(1)); skip = (id && doc.getElementById(id)?.closest('[id^="block-"]')?.id) || undefined; } catch {}
  const kept = plain(win.history.state) ? win.history.state?.fePageState : null;
  if (kept && !find && live()) {
    try { restoreState(doc, kept, skip); } catch {}
    // Again once the page's later scripts have made the legends, sort buttons and Filter boxes (presses made already stay).
    win.setTimeout(() => { try { restoreMore(doc, kept, skip); } catch {} }, 0);
  }
  const keep = () => {
    if (!live() || !plain(win.history.state)) return;
    try { win.history.replaceState({ ...win.history.state, fePageState: pageState(doc) }, ''); } catch {}
  };
  const soon = () => win.setTimeout(keep, 0); // after the accordion's, the Menu's and Read more's own handlers
  doc.addEventListener('click', soon);
  doc.addEventListener('keydown', soon);
  doc.addEventListener('input', soon); // a Filter box's pasted words
  doc.addEventListener('pointerup', soon); // a Compare handle let go
  win.addEventListener('hashchange', soon);
  win.addEventListener('pagehide', keep);
}
export const PAGE_STATE_SCRIPT = `(() => { const stateKey = ${stateKey}; const pageState = ${pageState}; const restoreState = ${restoreState}; const moreState = ${moreState}; const restoreMore = ${restoreMore}; (${bindPageState})(document); })();`;
