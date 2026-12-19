// Revert Block (ours, not read on the oracle): while Changes rings what differs from the last Save (changes-view.js), one
// ringed block goes back as saved. An edited (amber) or moved (blue) block takes back its saved words, settings and place in
// the view shown; an added (green) one is removed; a removed one (the dashed red box) comes back at its saved place. The
// block menu and the section chrome's changes card offer it for the selected ringed block, a press on a red box for its
// block. The editor makes each one undo step; nothing is written until Save.

const copy = (o) => JSON.parse(JSON.stringify(o));

// sections, savedSections: the page now and as saved; view: 'desktop' or 'mobile'. Pure: the new sections, or the same
// sections when there is nothing to put back (a block now in another section stays there, so no id is on the page twice).
export function revertBlock(sections, savedSections, sid, bid, view) {
  const k = (sections || []).findIndex((s) => s.id === sid);
  if (k < 0) return sections;
  const old = (savedSections || []).find((s) => s.id === sid), was = old?.blocks || [], o = was.find((b) => b.id === bid);
  const out = copy(sections), s = out[k], at = (s.blocks || []).findIndex((b) => b.id === bid);
  if (at >= 0 && !o) { s.blocks.splice(at, 1); return out; } // added since
  if (!o) return sections;
  if (at >= 0) { // edited or moved: the saved block, the other views' places as they are now
    const b = copy(o), layout = { ...(s.blocks[at].layout || {}) };
    if (o.layout && view in o.layout) layout[view] = copy(o.layout[view]); else delete layout[view];
    b.layout = layout;
    s.blocks[at] = b;
    return out;
  }
  if (out.some((x) => (x.blocks || []).some((b) => b.id === bid))) return sections;
  // Removed: after the nearest block saved before it that is still in the section, else first. The section's blocks are
  // looked up by id in one Map that keeps each id's first place, as findIndex found it: a findIndex over the section for
  // each saved block walked back over took about 6 s for 30,000 removed saved blocks and 30,000 new ones.
  const i = was.indexOf(o);
  let pos = 0;
  if (i > 0) {
    const first = new Map();
    for (let p = 0; p < s.blocks.length; p++) { const id = s.blocks[p].id; if (!first.has(id)) first.set(id, p); }
    for (let j = i - 1; j >= 0; j--) { const p = first.get(was[j].id); if (p !== undefined) { pos = p + 1; break; } }
  }
  s.blocks = s.blocks || [];
  s.blocks.splice(pos, 0, copy(o));
  return out;
}

// diff: diffSections' answer (null with Changes off). Whether the block is ringed, so Revert Block is offered for it.
export const revertable = (diff, sid, bid) => { const c = bid && diff?.[sid]; return !!c && [c.added, c.moved, c.edited].some((l) => l.includes(bid)); };

// The card's Revert Block, beside Revert Section.
export const REVERT_BLOCK_BUTTON = '<button type="button" class="sc-revert" data-sc="revert-block" aria-label="Revert Block" title="Put the selected block back as it was at the last Save">Revert Block</button>';

// A removed block's dashed box: a press, or Enter or Space on it, puts the block back (restore()). The press is the box's
// alone: no pick, marquee or drag starts under it. Only a box with no block now on its cells gets this (changes-view.js).
export function pressToRestore(box, restore) {
  box.setAttribute('role', 'button');
  box.tabIndex = 0;
  box.setAttribute('aria-label', 'Restore Block');
  box.title = 'Put this block back where it was at the last Save';
  box.addEventListener('pointerdown', (e) => e.stopPropagation());
  box.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); restore(); });
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.stopPropagation(); e.preventDefault(); restore();
  });
}
