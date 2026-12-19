// Several sections picked at once (ours, not read on the oracle). A Shift+press on a section's chrome card, or on its row in
// the Sections list, adds that section to the pick, or takes it out again. Each picked section is drawn with a blue outline
// and a count chip ('3 sections', editor-frame.css), and the card carries the same chip. With two or more picked, the card's
// Move Up, Move Down, Duplicate and Remove act on all of them in one undo step, keeping their order, and Edit Section's
// Paste Style puts the copied look on each (pasteTargets). Escape, or a press on a block, clears the pick. Footer sections
// never join; a locked one may, but then Move and Remove are held (section-lock.js).

export const pickChip = (n) => `${n} ${n === 1 ? 'section' : 'sections'}`;

// The picked ids go in a Set once (each look was a scan of ids, so a long pick in a long page took the square of its length);
// anything but an array keeps its own includes, as before.
const pickedIn = (ids) => {
  if (!Array.isArray(ids)) return (s) => ids.includes(s.id);
  const set = new Set(ids);
  return (s) => set.has(s.id);
};

// The picked sections one place up (dir -1) or down (dir 1), keeping their order. A section fixed in place (locked) is not
// passed; a picked one held by it holds the picked ones behind it too. held: a lock stopped a move.
export function movePicked(sections, ids, dir, fixed = (s) => !!s.locked) {
  const out = sections.slice(), on = pickedIn(ids);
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
  const on = pickedIn(ids), picked = sections.filter(on);
  if (!picked.length) return [];
  // Each section's first place, read in one pass (indexOf per picked one was a scan each). indexOf never finds NaN.
  const first = new Map();
  for (let i = 0; i < sections.length; i++) if (i in sections && !first.has(sections[i])) first.set(sections[i], i);
  const at = Math.max(...picked.map((s) => (s === s ? first.get(s) : -1))) + 1, copies = [];
  // copy(s, all) reads the sections and the copies made before it: one list that grows, not a new list per copy.
  const all = [...sections];
  for (const s of picked) { const c = copy(s, all); copies.push(c); all.push(c); }
  sections.splice(at, 0, ...copies);
  return copies;
}

// Takes the first `count` of list out of sections, each at its first place, as a splice(indexOf) per one does. One pass when
// every one is there and the list has no holes; else (one missing, where indexOf's -1 takes the last) one at a time, as before.
function removeFirst(sections, list, count) {
  const need = new Map();
  let ok = Array.isArray(sections);
  for (let i = 0; ok && i < count; i++) { const s = list[i]; if (s !== s) ok = false; else need.set(s, (need.get(s) || 0) + 1); }
  if (ok) {
    const have = new Map();
    for (let i = 0; ok && i < sections.length; i++) {
      if (!(i in sections)) ok = false;
      else if (need.has(sections[i])) have.set(sections[i], (have.get(sections[i]) || 0) + 1);
    }
    for (const [s, k] of need) if (ok && (have.get(s) || 0) < k) ok = false;
  }
  if (!ok) { for (let i = 0; i < count; i++) sections.splice(sections.indexOf(list[i]), 1); return; }
  let w = 0;
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i], k = need.get(s);
    if (k) { need.set(s, k - 1); continue; }
    if (w !== i) sections[w] = s;
    w++;
  }
  sections.length = w;
}

// The editor's side: model() the page, can(sid) whether a section may join (not the footer), change(label, fn) one undo
// step that runs fn on the model, copy(s, all) a section's copy, gone(s) before a section is removed, held() the lock's note,
// removed(n) after a removal, sectionEl(sid) a section in the canvas, card() the chrome's card (in the chrome that carries
// data-key), redraw() after a pick.
export function bindSectionMulti({ model, can, change, copy, gone, held, removed, sectionEl, card, redraw }) {
  let ids = [];
  const live = () => { const all = new Set(model().sections.map((s) => s.id)); ids = ids.filter((id) => all.has(id)); return ids; };
  const draw = () => {
    live();
    const chip = ids.length ? pickChip(ids.length) : null, on = new Set(ids);
    for (const s of model().sections) {
      const el = sectionEl(s.id);
      if (!el) continue;
      if (chip && on.has(s.id)) el.setAttribute('data-fe-picked', chip); else el.removeAttribute('data-fe-picked');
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
    const on = new Set(ids), picked = model().sections.filter((s) => on.has(s.id)), n = picked.length;
    if (name !== 'duplicate' && picked.some((s) => s.locked)) { held(); return true; }
    if (name === 'up' || name === 'down') {
      const { order, held: stopped } = movePicked(model().sections, ids, name === 'up' ? -1 : 1);
      if (order.every((s, i) => s === model().sections[i])) { if (stopped) held(); return true; }
      change(`Moved ${n} sections ${name}`, (m) => { m.sections.splice(0, m.sections.length, ...order); });
    }
    if (name === 'duplicate') change(`Duplicated ${n} sections`, (m) => { duplicatePicked(m.sections, ids, copy); });
    if (name === 'remove') {
      // Each picked one is let go in order, then those let go leave in one pass (a splice each moved the rest of the page).
      change(`Removed ${n} sections`, (m) => {
        let done = 0;
        try { for (const s of picked) { gone(s); done++; } } finally { removeFirst(m.sections, picked, done); }
      });
      ids = [];
      removed(n);
    }
    draw();
    return true;
  };
  // Paste Style on a picked section, two or more picked: every picked section; else that one alone.
  const pasteTargets = (s) => { if (!many(s.id)) return [s]; const on = new Set(ids); return model().sections.filter((x) => on.has(x.id)); };
  return { ids: () => live().slice(), has: (sid) => ids.includes(sid), toggle, clear, act, draw, pasteTargets };
}
