// The canvas as an ARIA grid (A1, J14; ours, not read on the oracle): each section's .fluid-engine is a named grid that
// takes more than one pick, each of its own blocks a gridcell that says whether it is selected and what it is. A stack's
// children are inside their stack's cell, not cells of the grid. Preview and the published page carry no grid roles.
const TYPES = { text: 'Text', button: 'Button', shape: 'Shape', image: 'Image', video: 'Video', form: 'Form', accordion: 'Accordion', scrolling: 'Scrolling', line: 'Line', map: 'Map', code: 'Code', markdown: 'Markdown', embed: 'Embed', social: 'Social Links', stack: 'Stack', chart: 'Chart', quote: 'Quote' };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const plain = (s) => String(s || '').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, k) => ENT[k]).replace(/\s+/g, ' ').trim();

// A block's name for a screen reader: its type and first words ('Text, Rows scale with the width'); an Image its alt
// text, or 'Image' with none; a Button its label. words(b) gives the block's words as text.
export function cellLabel(b, words) {
  if (!b) return 'Block';
  if (b.type === 'image') return plain(b.alt) || 'Image';
  const type = TYPES[b.type] || 'Block';
  const text = plain(words(b) || (b.type === 'button' ? b.label : '')).split(' ').filter(Boolean).slice(0, 5).join(' ');
  return text ? `${type}, ${text}` : type;
}

// A section grid's name: its own name, or 'Section n' by its place on the page.
export const gridName = (s, n) => (s?.name ? String(s.name) : `Section ${n}`);

// Marks one section's grid: on false (Preview) takes every mark this module gave away. ids: the selected blocks' ids;
// name: the grid's name; label(bid): a cell's name, kept off a block that has an aria-label of its own. No label: the
// cells' names stay as they are (a selection redraw, which only moves aria-selected). describe(bid): the id of what a
// screen reader reads after a cell's name (the keys on its pill, editor.js), or null; kept off a block's own describedby.
export function markGridAria(fe, { on = true, ids = [], name = '', label = null, describe = null } = {}) {
  if (!fe) return;
  const cells = fe.querySelectorAll(':scope > .fe-block');
  if (!on) {
    for (const a of ['role', 'aria-multiselectable', 'aria-label']) fe.removeAttribute(a);
    for (const el of cells) {
      el.removeAttribute('role'); el.removeAttribute('aria-selected');
      if (el.hasAttribute('data-aria-cell')) { el.removeAttribute('aria-label'); el.removeAttribute('data-aria-cell'); }
      if (el.hasAttribute('data-aria-desc')) { el.removeAttribute('aria-describedby'); el.removeAttribute('data-aria-desc'); }
    }
    return;
  }
  fe.setAttribute('role', 'grid');
  fe.setAttribute('aria-multiselectable', 'true');
  fe.setAttribute('aria-label', name);
  const picked = new Set(ids);
  for (const el of cells) {
    el.setAttribute('role', 'gridcell');
    el.setAttribute('aria-selected', String(picked.has(el.dataset.blockId)));
    if (label && (!el.hasAttribute('aria-label') || el.hasAttribute('data-aria-cell'))) { el.setAttribute('aria-label', label(el.dataset.blockId)); el.setAttribute('data-aria-cell', ''); }
    if (describe && (!el.hasAttribute('aria-describedby') || el.hasAttribute('data-aria-desc'))) {
      const id = describe(el.dataset.blockId);
      if (id) { el.setAttribute('aria-describedby', id); el.setAttribute('data-aria-desc', ''); } else { el.removeAttribute('aria-describedby'); el.removeAttribute('data-aria-desc'); }
    }
  }
}
