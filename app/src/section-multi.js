// Several sections picked at once (ours, not read on the oracle). A Shift+press on a section's chrome card, or on its row in
// the Sections list, adds that section to the pick, or takes it out again. Each picked section is drawn with a blue outline
// and a count chip ('3 sections'). With two or more picked, the card's Move Up, Move Down, Duplicate and Remove act on all of
// them in one undo step, keeping their order, and Edit Section's Paste Style puts the copied look on each. Escape or a press
// on a block lets them go. The footer's sections never join (the caller leaves them out).
let picked = [];

export const sectionPicks = {
  ids: () => picked.slice(),
  has: (sid) => picked.includes(sid),
  // The card acts on the pick when its own section is one of two or more.
  many: (sid) => picked.length > 1 && picked.includes(sid),
  toggle(sid) { picked = picked.includes(sid) ? picked.filter((x) => x !== sid) : [...picked, sid]; },
  clear() { const had = picked.length > 0; picked = []; return had; },
  // A section gone from the page (removed, undone) leaves the pick.
  keep(sections) { picked = picked.filter((sid) => sections.some((s) => s.id === sid)); },
};

// The picked sections in page order, or the one section alone when it is not one of several.
export const pickedOr = (sections, s) => (sectionPicks.many(s.id) ? sections.filter((x) => picked.includes(x.id)) : [s]);

// Move Up or Move Down for the pick: each picked section trades places with the unpicked one beside it, the nearest to the
// way first, so a run of them moves as one and one already at the end stays. 'held' when a section to move or to trade
// places with is locked (section-lock.js); false when nothing could move.
export function movePicked(sections, up) {
  const on = (s) => picked.includes(s.id);
  const next = sections.slice();
  const at = next.map((s, i) => (on(s) ? i : -1)).filter((i) => i >= 0);
  if (!up) at.reverse();
  let moved = false;
  for (const i of at) {
    const j = up ? i - 1 : i + 1, other = next[j];
    if (!other || on(other)) continue;
    if (next[i].locked || other.locked) return 'held';
    [next[i], next[j]] = [other, next[i]];
    moved = true;
  }
  if (moved) sections.splice(0, sections.length, ...next);
  return moved;
}

// Duplicate for the pick: one copy of each, in their order, after the last picked section. copy(section, taken) gives a
// copy with new ids, taken the sections its anchor must not clash with. The copies come back.
export function duplicatePicked(sections, copy) {
  const mine = sections.filter((s) => picked.includes(s.id));
  if (!mine.length) return [];
  const made = [];
  for (const s of mine) made.push(copy(s, sections.concat(made)));
  sections.splice(sections.indexOf(mine[mine.length - 1]) + 1, 0, ...made);
  return made;
}

// Remove for the pick: the removed sections come back, in page order; 'held' when one of them is locked.
export function removePicked(sections) {
  const mine = sections.filter((s) => picked.includes(s.id));
  if (mine.some((s) => s.locked)) return 'held';
  for (const s of mine) sections.splice(sections.indexOf(s), 1);
  picked = [];
  return mine;
}

// The picked outlines over the canvas, each box { sid, left, top, width, height } in the stage's px, with the chip.
export function picksHtml(boxes, count) {
  const chip = `${count} ${count === 1 ? 'section' : 'sections'}`;
  return boxes.map((b) => `<div class="sm-pick" data-pick-sid="${b.sid}" style="left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px"><span class="sm-chip">${chip}</span></div>`).join('');
}
