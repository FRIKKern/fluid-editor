// scripts/cases/chrome/accordion-fold-restore.mjs: Back on a published accordion of more than ten items (page-state.js meets
// accordion-more.js): an open item past the tenth comes back open and unfolded, a list unfolded with Show more comes back
// unfolded with no item open, and pageState names the unfolded list.
import { pageState, restoreState } from '../../../app/src/page-state.js';

// A fake twelve-item accordion block-a1, folded after ten: items 11 and 12 hidden until found, its Show 2 more button shut.
const fakePage = () => {
  const el = (cls, attrs = {}) => {
    const a = { ...attrs };
    return {
      attrs: a, classList: { contains: (c) => c === cls },
      getAttribute: (k) => (k in a ? a[k] : null), setAttribute: (k, v) => { a[k] = String(v); }, removeAttribute: (k) => { delete a[k]; }, hasAttribute: (k) => k in a,
    };
  };
  const btn = el('accordion-more', { 'aria-expanded': 'false' });
  btn.textContent = 'Show 2 more';
  const ul = el('accordion-items-container');
  ul.nextElementSibling = btn;
  ul.closest = () => ({ id: 'block-a1' });
  ul.children = Array.from({ length: 12 }, (_, i) => {
    const li = el('accordion-item', i >= 10 ? { hidden: 'until-found' } : {}), target = el('accordion-item__click-target', { 'aria-expanded': 'false' });
    li.parentElement = ul;
    li.target = target;
    li.querySelector = (s) => (s === '.accordion-item__click-target' ? target : null);
    return li;
  });
  const block = { id: 'block-a1', querySelectorAll: (s) => (s === '.accordion-item' ? ul.children : []), querySelector: () => null };
  const doc = { getElementById: (id) => (id === 'block-a1' ? block : null), querySelectorAll: (s) => (s === '.accordion-items-container' ? [ul] : []) };
  return { doc, btn, items: ul.children };
};

export default ({ errors }) => {
  const a = fakePage();
  try { restoreState(a.doc, { open: ['block-a1:12'] }); } catch (e) { errors.push(`restoreState of { open: ['block-a1:12'] } threw ${e.message}`); }
  const twelve = a.items[11];
  if (!twelve.hasAttribute('data-is-open') || twelve.target.attrs['aria-expanded'] !== 'true') errors.push(`restoreState of { open: ['block-a1:12'] }: want item 12 open, got ${JSON.stringify(twelve.attrs)}`);
  if (a.items.some((li) => li.hasAttribute('hidden'))) errors.push(`restoreState of { open: ['block-a1:12'] }: want no item hidden, got hidden ${a.items.map((li, i) => (li.hasAttribute('hidden') ? i + 1 : '')).filter(Boolean).join(',')}`);
  if (a.btn.attrs['aria-expanded'] !== 'true' || a.btn.textContent !== 'Show fewer') errors.push(`restoreState of { open: ['block-a1:12'] }: want the button aria-expanded 'true' reading Show fewer, got '${a.btn.attrs['aria-expanded']}' reading '${a.btn.textContent}'`);

  const b = fakePage();
  try { restoreState(b.doc, { unfolded: ['block-a1'] }); } catch (e) { errors.push(`restoreState of { unfolded: ['block-a1'] } threw ${e.message}`); }
  if (b.btn.attrs['aria-expanded'] !== 'true' || b.items.some((li) => li.hasAttribute('hidden'))) errors.push(`restoreState of { unfolded: ['block-a1'] }: want the list unfolded, got the button '${b.btn.attrs['aria-expanded']}'`);
  if (b.items.some((li) => li.hasAttribute('data-is-open'))) errors.push(`restoreState of { unfolded: ['block-a1'] }: want no item open`);
  let kept;
  try { kept = pageState(b.doc); } catch (e) { errors.push(`pageState of the unfolded fake page threw ${e.message}`); }
  if (JSON.stringify(kept?.unfolded) !== '["block-a1"]') errors.push(`pageState of the unfolded fake page: want unfolded ['block-a1'], got ${JSON.stringify(kept?.unfolded)}`);

  // A folded list whose open items all sit above the fold stays folded.
  const c = fakePage();
  try { restoreState(c.doc, { open: ['block-a1:2'] }); } catch (e) { errors.push(`restoreState of { open: ['block-a1:2'] } threw ${e.message}`); }
  if (c.btn.attrs['aria-expanded'] !== 'false' || !c.items[11].hasAttribute('hidden')) errors.push(`restoreState of { open: ['block-a1:2'] }: want the list still folded, got the button '${c.btn.attrs['aria-expanded']}'`);
  let shut;
  try { shut = pageState(c.doc); } catch (e) { errors.push(`pageState of the folded fake page threw ${e.message}`); }
  if (shut?.unfolded?.length !== 0) errors.push(`pageState of the folded fake page: want unfolded [], got ${JSON.stringify(shut?.unfolded)}`);
};
