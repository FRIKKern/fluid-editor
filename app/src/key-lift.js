// Space on the focused selected block (or a group member) lifts it for keyboard moving. Ours, not read on the oracle.
// While lifted the arrows (and Cmd+Arrow) move and resize it as before and the place is said, but no press makes an undo
// step: the editor's commit asks holding() and lets it pass. Space or Enter drops it as one step, Escape puts the section
// back as it was lifted with no step. Any other key, or a press, drops it first and then goes on. A Text being written keeps
// Space, Enter on a Text that is not lifted still opens it, and a locked block does not lift.
const ARROW = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

// ed: sel(), busy() (a gesture, an edit or Preview), locked(), heldLock(), parentStack(sid, bid), settle(sid), model(),
// commit(before, label), restore(sid, before), say(text). settle takes the stretch out of the section's rows before the lift
// is kept, as an arrow does before its step, so the drop's undo leaves the rows settled, as the oracle's does (T0015).
export function bindKeyLift(doc, ed, others = []) {
  let lift = null, now = null;
  const root = doc.documentElement;
  const end = () => { lift = null; delete root.dataset.lifted; };
  const drop = () => {
    if (!lift) return;
    const { before, ids } = lift;
    end();
    ed.commit(before, `Moved ${ids.length > 1 ? `${ids.length} blocks` : ids[0]} by keyboard`);
    ed.say(`Dropped ${ids.length > 1 ? `${ids.length} blocks` : ids[0]}`);
  };
  const back = () => {
    const { before, ids, sid } = lift;
    end();
    ed.restore(sid, before);
    ed.say(`${ids.length > 1 ? `${ids.length} blocks` : ids[0]} put back`);
  };
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  doc.addEventListener('keydown', (e) => {
    now = e;
    const plain = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
    if (lift) {
      const sel = ed.sel();
      if (!sel || sel.sid !== lift.sid || sel.bid !== lift.ids[0]) { drop(); return; }
      if (plain && (e.key === ' ' || e.key === 'Enter')) { stop(e); drop(); return; }
      if (e.key === 'Escape' && plain) { stop(e); back(); return; }
      if (ARROW.has(e.key) && !e.altKey) return; // onKey moves it; commit holds the step (holding)
      if (['Shift', 'Meta', 'Control', 'Alt'].includes(e.key)) return;
      drop();
      return;
    }
    if (!plain || e.key !== ' ' || !e.target?.matches?.('.fe-block') || ed.busy()) return;
    const sel = ed.sel(), ids = sel ? [sel.bid, ...(sel.more || [])] : [];
    if (!ids.includes(e.target.dataset.blockId) || ed.parentStack(sel.sid, sel.bid)) return;
    stop(e);
    if (ed.locked()) { ed.heldLock(); return; }
    ed.settle?.(sel.sid);
    lift = { sid: sel.sid, ids, before: ed.model() };
    root.dataset.lifted = ids.join(' ');
    ed.say(`Lifted ${ids.length > 1 ? `${ids.length} blocks` : ids[0]}. Arrows move, Space drops, Escape puts back`);
  }, true);
  for (const d of [doc, ...others]) d.addEventListener('pointerdown', drop, true);
  return {
    // The arrow press being handled now moves a lifted block: its commit makes no step.
    holding: () => !!lift && !!now && now.eventPhase !== 0 && ARROW.has(now.key),
    drop,
  };
}
