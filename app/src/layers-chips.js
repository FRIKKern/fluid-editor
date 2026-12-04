// Hidden, Locked and Phone changes chips under Layers' Filter box (ours, not read on the oracle). Each chip reads its count
// and is off at 0. One chip on keeps only those rows, two keep rows that are either; the Filter box's words narrow them
// further, and a stack stays shown when one of its children is kept. The chips are a view: no undo step, dropped on reset.
const CHIPS = [['hidden', 'Hidden', (r) => r.hidden], ['locked', 'Locked', (r) => r.locked], ['phone', 'Phone changes', (r) => r.own]];

// How many rows each chip would keep: { hidden, locked, phone }.
export function chipCounts(rows) {
  return Object.fromEntries(CHIPS.map(([k, , has]) => [k, rows.filter((r) => has(r)).length]));
}

// The ids of the rows the chips on keep: rows any chip matches, and a stack whose child it matches. All with none on.
export function chipRows(rows, on) {
  if (!on.length) return new Set(rows.map((r) => r.id));
  const tests = CHIPS.filter(([k]) => on.includes(k)).map(([, , has]) => has);
  const keep = new Set(rows.filter((r) => tests.some((has) => has(r))).map((r) => r.id));
  for (const r of rows) if (r.kidOf && keep.has(r.id)) keep.add(r.kidOf);
  return keep;
}

export function chipsHtml(counts, on) {
  return CHIPS.map(([k, word]) => `<button type="button" class="lp-chip" data-chip="${k}" aria-pressed="${on.includes(k)}"${counts[k] ? '' : ' disabled'}>${word} ${counts[k] || 0}</button>`).join('');
}

// changed: shows the rows again after a chip turns. A press, or Space or Enter (a button's own), toggles a chip.
export function bindLayersChips(changed) {
  const el = document.createElement('div');
  el.className = 'lp-chips'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Show only');
  let on = [], counts = chipCounts([]);
  const paint = () => {
    const had = el.contains(document.activeElement) ? document.activeElement.dataset.chip : '';
    el.innerHTML = chipsHtml(counts, on);
    if (had) el.querySelector(`[data-chip="${had}"]`)?.focus({ preventScroll: true });
  };
  el.addEventListener('pointerdown', (e) => e.stopPropagation()); // a press on a chip starts no row drag
  el.addEventListener('click', (e) => {
    const k = e.target.closest('[data-chip]')?.dataset.chip;
    if (!k) return;
    on = on.includes(k) ? on.filter((x) => x !== k) : [...on, k];
    paint();
    changed();
  });
  return {
    el,
    // New rows: the counts again; a chip whose count fell to 0 turns off, so no row is left hidden by a chip one cannot press.
    update(rows) { counts = chipCounts(rows); on = on.filter((k) => counts[k]); paint(); },
    // Narrows the filter's kept ids to the chips' rows.
    narrow(rows, keep) { const mine = chipRows(rows, on); return new Set([...keep].filter((id) => mine.has(id))); },
    reset() { on = []; },
  };
}
