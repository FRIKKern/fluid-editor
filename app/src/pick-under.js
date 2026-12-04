// Cmd+click (Ctrl+click off a Mac) where blocks overlap picks the next block below the one selected there, by z, going
// round to the top one after the bottom; with none of them selected, the top one (ours, not read on the oracle).
// A stack counts as one block: only a block that sits right in the section's grid is a pick. Blocks hidden in this
// view are skipped.
// Cmd counts everywhere, as the editor's other Cmd keys do; Ctrl only off a Mac, where Ctrl+click is the context menu.
import { TYPE_ICON } from './menus.js';

const MAC = /mac|iphone|ipad/i.test(globalThis.navigator?.userAgentData?.platform || globalThis.navigator?.platform || '');
export const isPickUnder = (e) => (e.metaKey || (!MAC && e.ctrlKey)) && !e.shiftKey && !e.altKey;

// els: the frame's elementsFromPoint at the press; fe: the section's .fluid-engine; blocks: the section's blocks;
// lay: a block's layout in this view. Gives the ids of the blocks under the point, top first, as the Layers rows are sorted.
export function blocksUnder({ els, fe, blocks, lay }) {
  const under = new Set();
  for (const el of els) {
    let b = el.closest?.('.fe-block');
    while (b && b.parentElement !== fe) b = b.parentElement?.closest('.fe-block');
    if (b) under.add(b.dataset.blockId);
  }
  return [...blocks].filter((b) => under.has(b.id) && lay(b) && !lay(b).hidden).sort((a, b) => lay(b).z - lay(a).z).map((b) => b.id);
}

// sel: the selection. Gives the id to select, or null when no block is under the point.
export function pickUnder({ els, fe, blocks, lay, sel, sid }) {
  const ids = blocksUnder({ els, fe, blocks, lay });
  if (!ids.length) return null;
  const at = sel && sel.sid === sid && !sel.more?.length ? ids.indexOf(sel.bid) : -1;
  return ids[(at + 1) % ids.length];
}

// Cmd+right press (Ctrl off a Mac) lists every block under the pointer, top first, in the block menu's place, so its keys
// are the block menu's (menu-keys.js): each row its type icon and kind, a text or a named block its first words too.
// Pointing at a row, or the focus on it, rings that block on the canvas; Enter or a press selects it, and only selects.
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const cut = (t, n = 24) => (t.length > n ? `${t.slice(0, n).trimEnd()}\u2026` : t);
export const pickRowName = ({ type, words }) => (words ? `${type}: ${cut(words.trim().replace(/\s+/g, ' '))}` : type);
const icon = (type) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TYPE_ICON[type] || TYPE_ICON.Shape}</svg>`;
export function pickListHtml(rows) {
  return rows.map((r) => `<button type="button" class="cm-item pu-row" role="menuitem" data-pu="${esc(r.id)}" aria-label="${esc(pickRowName(r))}"><span class="pu-icon">${icon(r.type)}</span><span>${esc(pickRowName(r))}</span></button>`).join('');
}
// under(e): { sid, rows: [{ id, type, words }] } of the press, or null; ring(id|null) rings a block on the canvas;
// place(menu, x, y) puts the menu at the press; pick(sid, id) selects. open(e) is true when it opened the list.
export function bindPickList({ menu, under, ring, place, close, pick }) {
  let sid = null;
  const shut = () => { if (sid === null) return; sid = null; ring(null); };
  new MutationObserver(() => { if (menu.hidden) shut(); }).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  const row = (e) => (sid === null ? null : e.target.closest?.('[data-pu]'));
  menu.addEventListener('pointerover', (e) => { const r = row(e); if (r) ring(r.dataset.pu); });
  menu.addEventListener('focusin', (e) => { const r = row(e); if (r) ring(r.dataset.pu); });
  menu.addEventListener('click', (e) => {
    const r = row(e);
    if (!r) return;
    const at = sid;
    menu.hidden = true;
    shut();
    pick(at, r.dataset.pu);
  });
  return {
    open(e) {
      const got = under(e);
      if (!got?.rows.length) return false;
      e.preventDefault();
      close();
      menu.innerHTML = pickListHtml(got.rows);
      delete menu.dataset.sid;
      menu.setAttribute('aria-label', 'Blocks here');
      menu.hidden = false;
      sid = got.sid;
      place(menu, e.clientX, e.clientY);
      // From a press too the focus goes to the top row, so the keys work at once.
      menu.querySelector('[data-pu]')?.focus({ preventScroll: true });
      return true;
    },
  };
}
