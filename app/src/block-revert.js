// Revert Block (ours, not read on the oracle): with Changes on (changes-view.js), one ringed block goes back as saved. An
// edited (amber) or moved (blue) block takes back its saved words, settings and place in the view shown; an added (green) one
// is removed; a removed one (the dashed red box) comes back at its saved place, with its saved places in every view. The
// editor makes each one undo step; nothing is written until Save.

const copy = (o) => JSON.parse(JSON.stringify(o));

// Whether the block is ringed or boxed in the diff of its section (diffSections): only those have Revert Block.
export function isRinged(diff, sid, bid) {
  const d = diff?.[sid];
  return !!d && [d.added, d.moved, d.edited, d.removed].some((ids) => ids.includes(bid));
}

// sections, savedSections: the page now and as saved; view: 'desktop' or 'mobile'. Returns new sections, the block bid of
// section sid as saved; the sections given are not touched. A block the saved page lacks is removed; a saved one not on the
// page goes back after the saved block before it that is still there (first when none is), unless its id is in another
// section now. Unknown sid or nothing to do: the sections as given, copied.
export function revertBlock(sections, savedSections, sid, bid, view) {
  const out = copy(sections || []), s = out.find((x) => x.id === sid);
  if (!s) return out;
  s.blocks ||= [];
  const old = (savedSections || []).find((x) => x.id === sid)?.blocks || [];
  const o = old.find((b) => b.id === bid), k = s.blocks.findIndex((b) => b.id === bid);
  if (k >= 0 && !o) { s.blocks.splice(k, 1); return out; }
  if (!o) return out;
  if (k >= 0) {
    const layout = { ...(s.blocks[k].layout || {}) };
    if (o.layout?.[view]) layout[view] = copy(o.layout[view]); else delete layout[view];
    s.blocks[k] = { ...copy(o), layout };
    return out;
  }
  if (out.some((x) => (x.blocks || []).some((b) => b.id === bid))) return out;
  const at = old.findIndex((b) => b.id === bid);
  let after = -1;
  for (let i = at - 1; i >= 0 && after < 0; i--) after = s.blocks.findIndex((b) => b.id === old[i].id);
  s.blocks.splice(after + 1, 0, copy(o));
  return out;
}

// A press on a removed block's dashed box (in the canvas frame) puts it back: revert(sid, bid). The box's own section is its
// host's; the boxes take the pointer (editor-frame.css). Bound once per frame document.
export function bindRemovedBoxes(doc, revert) {
  if (!doc || doc.feRevertBound) return;
  doc.feRevertBound = true;
  doc.addEventListener('pointerdown', (e) => { if (e.target.closest?.('.fe-change-removed')) e.stopPropagation(); }, true);
  doc.addEventListener('click', (e) => {
    const box = e.target.closest?.('.fe-change-removed');
    const sid = box?.closest('section')?.dataset.sectionId;
    if (!box || !sid) return;
    e.stopPropagation(); e.preventDefault();
    revert(sid, box.dataset.for);
  }, true);
}
