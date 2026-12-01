// Several sections picked at once (ours, not read on the oracle). A Shift+press on a section's card, or on its row in the
// Sections list, adds that section to the picks, or takes it out again. Each picked section is drawn with a blue outline and
// a count chip ('3 sections', editor-frame.css). With two or more picked, the card's Move Up, Move Down, Duplicate and Remove
// act on all of them in one undo step, keeping their order, and Edit Section's Paste Style puts the copied look on each.
// Escape or a press on a block lets them go; the site footer's sections never join.
export function sectionPicks({ ok }) {
  let picked = [];
  const picks = {
    has: (sid) => picked.includes(sid),
    get size() { return picked.length; },
    // On, the section joins; again, it leaves. A section that may not join changes nothing.
    toggle(sid) {
      if (picked.includes(sid)) { picked = picked.filter((x) => x !== sid); return true; }
      if (!ok(sid)) return false;
      picked.push(sid);
      return true;
    },
    clear() { const had = picked.length > 0; picked = []; return had; },
    // The picks still on the page, in the page's order.
    of(sections) { picked = sections.map((s) => s.id).filter((id) => picked.includes(id)); return picked.slice(); },
    // Several picked and this one among them: the card's acts take them all.
    many: (sid) => picked.length > 1 && picked.includes(sid),
    draw(el, sid) {
      if (!el) return;
      const n = picked.length;
      if (picked.includes(sid)) el.dataset.fePicked = `${n} ${n === 1 ? 'section' : 'sections'}`;
      else delete el.dataset.fePicked;
    },
  };
  return picks;
}

// Move Up or Move Down for the picked ids, in place: each picked section trades places with the unpicked one beside it, the
// one nearest the move's end going first, so a run moves as one. Returns the sections that changed place (for the lock).
export function movePicked(sections, ids, up) {
  const at = new Set(ids), before = sections.slice();
  const order = up ? sections.map((_, k) => k) : sections.map((_, k) => sections.length - 1 - k);
  for (const k of order) {
    const j = up ? k - 1 : k + 1;
    if (at.has(sections[k].id) && sections[j] && !at.has(sections[j].id)) [sections[j], sections[k]] = [sections[k], sections[j]];
  }
  return before.filter((s, k) => sections[k] !== s);
}

// Duplicate for the picked ids: the copies, in the page's order, right after the last picked section. Returns the copies.
export function duplicatePicked(sections, ids, copy) {
  const picked = sections.filter((s) => ids.includes(s.id));
  if (!picked.length) return [];
  const copies = [];
  for (const s of picked) copies.push(copy(JSON.parse(JSON.stringify(s)), [...sections, ...copies]));
  sections.splice(sections.indexOf(picked.at(-1)) + 1, 0, ...copies);
  return copies;
}
