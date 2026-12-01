// Several sections picked at once (ours, not read on the oracle). A Shift+press on a section's chrome card, or on its row in
// the Sections list, adds that section to the pick, or takes it out again. Each picked section is drawn with a blue outline
// and a count chip ('3 sections', editor-frame.css), and the card carries the same chip. With two or more picked, the card's
// Move Up, Move Down, Duplicate and Remove act on all of them in one undo step, keeping their order, and Edit Section's
// Paste Style puts the copied look on each (pasteTargets). Escape, or a press on a block, clears the pick. Footer sections
// never join; a locked one may, but then Move and Remove are held (section-lock.js).

export const pickChip = (n) => `${n} ${n === 1 ? 'section' : 'sections'}`;

// The picked sections one place up (dir -1) or down (dir 1), keeping their order. A section fixed in place (locked) is not
// passed; a picked one held by it holds the picked ones behind it too. held: a lock stopped a move.
export function movePicked(sections, ids, dir, fixed = (s) => !!s.locked) {
  const out = sections.slice(), on = (s) => ids.includes(s.id);
  let held = false;
  const order = dir > 0 ? [...out.keys()].reverse() : [...out.keys()];
  for (const i of order) {
    const j = i + dir;
    if (!on(out[i]) || j < 0 || j >= out.length || on(out[j])) continue;
    if (fixed(out[j])) { held = true; continue; }
    [out[i], out[j]] = [out[j], out[i]];
  }
  return { order: out, held };
}

// Copies of the picked sections, in their order, right after the last of them. copy(s, all) gives a copy with new ids.
export function duplicatePicked(sections, ids, copy) {
  const picked = sections.filter((s) => ids.includes(s.id));
  if (!picked.length) return [];
  const at = Math.max(...picked.map((s) => sections.indexOf(s))) + 1, copies = [];
  for (const s of picked) copies.push(copy(s, [...sections, ...copies]));
  sections.splice(at, 0, ...copies);
  return copies;
}

// The editor's side: model() the page, can(sid) whether a section may join (not the footer), change(label, fn) one undo
// step that runs fn on the model, copy(s, all) a section's copy, gone(s) before a section is removed, held() the lock's note,
// removed(n) after a removal, sectionEl(sid) a section in the canvas, card() the chrome's card (in the chrome that carries
// data-key), redraw() after a pick.
export function bindSectionMulti({ model, can, change, copy, gone, held, removed, sectionEl, card, redraw }) {
  let ids = [];
  const live = () => { const all = model().sections.map((s) => s.id); ids = ids.filter((id) => all.includes(id)); return ids; };
  const draw = () => {
    live();
    const chip = ids.length ? pickChip(ids.length) : null;
    for (const s of model().sections) {
      const el = sectionEl(s.id);
      if (!el) continue;
      if (chip && ids.includes(s.id)) el.setAttribute('data-fe-picked', chip); else el.removeAttribute('data-fe-picked');
    }
    const c = card();
    if (!c) return;
    const sid = c.closest('[data-key]')?.dataset.key?.split('|')[0];
    let tag = c.querySelector('.sc-picked');
    if (!chip || !ids.includes(sid)) { tag?.remove(); return; }
    if (!tag) { tag = document.createElement('div'); tag.className = 'sc-picked'; tag.setAttribute('role', 'status'); c.prepend(tag); }
    tag.textContent = chip;
  };
  const clear = () => { if (!ids.length) return false; ids = []; draw(); redraw(); return true; };
  // Shift+press: in or out of the pick. A section the editor won't let join (the footer) leaves the press alone.
  const toggle = (sid) => {
    if (!sid || !can(sid)) return false;
    live();
    ids = ids.includes(sid) ? ids.filter((x) => x !== sid) : [...ids, sid];
    draw(); redraw();
    return true;
  };
  const many = (sid) => live().length > 1 && ids.includes(sid);
  // A chrome card's Move Up, Move Down, Duplicate or Remove on a picked section, two or more picked: true when taken here.
  const act = (name, sid) => {
    if (!['up', 'down', 'duplicate', 'remove'].includes(name) || !many(sid)) return false;
    const picked = model().sections.filter((s) => ids.includes(s.id)), n = picked.length;
    if (name !== 'duplicate' && picked.some((s) => s.locked)) { held(); return true; }
    if (name === 'up' || name === 'down') {
      const { order, held: stopped } = movePicked(model().sections, ids, name === 'up' ? -1 : 1);
      if (order.every((s, i) => s === model().sections[i])) { if (stopped) held(); return true; }
      change(`Moved ${n} sections ${name}`, (m) => { m.sections.splice(0, m.sections.length, ...order); });
    }
    if (name === 'duplicate') change(`Duplicated ${n} sections`, (m) => { duplicatePicked(m.sections, ids, copy); });
    if (name === 'remove') {
      change(`Removed ${n} sections`, (m) => { for (const s of picked) { gone(s); m.sections.splice(m.sections.indexOf(s), 1); } });
      ids = [];
      removed(n);
    }
    draw();
    return true;
  };
  // Paste Style on a picked section, two or more picked: every picked section; else that one alone.
  const pasteTargets = (s) => (many(s.id) ? model().sections.filter((x) => ids.includes(x.id)) : [s]);
  return { ids: () => live().slice(), has: (sid) => ids.includes(sid), toggle, clear, act, draw, pasteTargets };
}
