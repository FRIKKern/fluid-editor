// Leaving Preview gives back what was picked on entering it (ours, not read on the oracle): the selected block or group
// with its toolbar, an open Edit panel on the same tab, an open Edit Section on the same tab, or Layers. A block or
// section gone in the meantime (a reload or an import) is skipped. An active writer resumes from the editor's
// in-memory selection. Neither DOM nodes nor the text itself go into the reload record.

// What is picked now, as plain values: state holds the editor's sel, designOpen, designTab, dlgTab, editSid, sectionTab
// and layersSid (the section whose Layers is open, else null).
export function keep(state) {
  const { sel, editing, designOpen, designTab, dlgTab, editSid, sectionTab, layersSid } = state;
  return {
    sel: sel ? { sid: sel.sid, bid: sel.bid, more: [...(sel.more || [])] } : null,
    writing: !!sel && !!editing && !editing.soft && !editing.barGone && !sel.more?.length && sel.sid === editing.sid && sel.bid === editing.bid,
    panel: sel && !sel.more?.length && designOpen === sel.bid ? { tab: designTab, dlgTab } : null,
    section: editSid ? { sid: editSid, tab: sectionTab } : null,
    layers: layersSid || null,
  };
}

// Puts kept back through ed: has(sid, bid?) tells a section or block is still there; shown(sid, bid) that the block shows
// in the view now (the view may have switched in Preview), else it is left out and hidden() gives the note, as the view
// switch does. write(sid, bid) reopens the writer if its selection still matches. Otherwise select the block as usual.
export function give(kept, ed) {
  if (!kept) return;
  const { sel, panel, section, layers } = kept;
  if (sel && ed.has(sel.sid)) {
    const there = [sel.bid, ...sel.more].filter((id) => ed.has(sel.sid, id));
    const ids = there.filter((id) => !ed.shown || ed.shown(sel.sid, id));
    if (ids.length < there.length) ed.hidden?.();
    if (kept.writing && ids[0] === sel.bid && ed.write?.(sel.sid, sel.bid)) return;
    if (ids.length) ed.select(ids.length > 1 ? { sid: sel.sid, bid: ids[0], more: ids.slice(1) } : { sid: sel.sid, bid: ids[0] });
    if (panel && ids[0] === sel.bid) ed.openEdit(sel.bid, panel);
  }
  if (section && ed.has(section.sid)) ed.openSection(section.sid, section.tab);
  if (layers && ed.has(layers)) ed.openLayers(layers);
}

// Resolve both ends on the redrawn text, in selection order (including a backwards selection).
// Equal HTML can have different text nodes after parsing. Never apply an offset outside its new node.
export function textRange(root, kept) {
  if (!kept || kept.html !== root?.innerHTML) return null;
  const at = (path, offset) => {
    const node = path.reduce((n, i) => n?.childNodes[i], root);
    return node && offset <= (node.length ?? node.childNodes.length) ? node : null;
  };
  const a = at(kept.anchor, kept.anchorOffset), f = at(kept.focus, kept.focusOffset);
  return a && f ? [a, kept.anchorOffset, f, kept.focusOffset] : null;
}
