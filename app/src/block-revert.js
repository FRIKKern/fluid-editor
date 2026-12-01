// Revert Block (ours, not read on the oracle): with Changes on (changes-view.js), one ringed block goes back as saved. An
// edited (amber) or moved (blue) block takes back its saved words, settings and place in the view shown; an added (green)
// one is removed; a removed one (the dashed red box) comes back at its saved place. The editor makes each one undo step,
// and nothing is written until Save. Revert Section stays for the whole section.

const copy = (o) => JSON.parse(JSON.stringify(o));

// sections, savedSections: the page now and as saved; sid, bid: the section and block; view: 'desktop' or 'mobile'.
// Returns the new sections (sections itself is not touched), or sections when there is nothing to put back.
export function revertBlock(sections, savedSections, sid, bid, view) {
  const k = (sections || []).findIndex((s) => s.id === sid), old = (savedSections || []).find((s) => s.id === sid);
  if (k < 0 || !old) return sections;
  const out = copy(sections), s = out[k], i = s.blocks.findIndex((b) => b.id === bid), o = old.blocks.find((b) => b.id === bid);
  if (i < 0 && !o) return sections;
  if (!o) { s.blocks.splice(i, 1); return out; } // added since: removed
  if (i >= 0) { // edited or moved: its saved self, the other view's place kept
    const b = copy(o), l = s.blocks[i].layout || {};
    b.layout = { ...l };
    if (o.layout?.[view]) b.layout[view] = copy(o.layout[view]); else delete b.layout[view];
    s.blocks[i] = b;
    return out;
  }
  // Removed since: back after the saved block before it that is still here, else first. Not when it is in another section now.
  if (out.some((x) => x.blocks.some((b) => b.id === bid))) return sections;
  const at = old.blocks.findIndex((b) => b.id === bid), here = new Set(s.blocks.map((b) => b.id));
  const prev = old.blocks.slice(0, at).reverse().find((b) => here.has(b.id));
  s.blocks.splice(prev ? s.blocks.findIndex((b) => b.id === prev.id) + 1 : 0, 0, copy(o));
  return out;
}

// d: changes' diff (null when Changes is off). True when the block is ringed: added, moved or edited since the Save.
export const ringed = (d, sid, bid) => !!d?.[sid] && ['added', 'moved', 'edited'].some((k) => d[sid][k].includes(bid));

// The block menu's row, last of ours, only on a ringed block.
export const REVERT_ROW = '<button type="button" class="cm-item" role="menuitem" data-cm="revert-block" aria-label="Revert Block" data-ours><span>Revert Block</span></button>';

// The press on a dashed red box: a Restore pill in it (the box lets presses through to the blocks under it).
export function restorePill(box, sid, bid, act) {
  const btn = box.ownerDocument.createElement('button');
  btn.type = 'button';
  btn.className = 'fe-change-restore';
  btn.textContent = 'Restore';
  btn.setAttribute('aria-label', 'Revert Block');
  btn.title = 'Put this block back where it was at the last Save';
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  btn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); act(sid, bid); });
  box.append(btn);
}
