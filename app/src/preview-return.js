// Leaving Preview gives back what was picked on entering it (ours, not read on the oracle): the selected block or group
// with its toolbar, an open Edit panel on the same tab, an open Edit Section on the same tab, or Layers. A block or
// section gone in the meantime (a reload or an import) is skipped. A text being written is not reopened.

// What is picked now, as plain values: state holds the editor's sel, designOpen, designTab, dlgTab, editSid, sectionTab
// and layersSid (the section whose Layers is open, else null).
export function keep(state) {
  const { sel, designOpen, designTab, dlgTab, editSid, sectionTab, layersSid } = state;
  return {
    sel: sel ? { sid: sel.sid, bid: sel.bid, more: [...(sel.more || [])] } : null,
    panel: sel && !sel.more?.length && designOpen === sel.bid ? { tab: designTab, dlgTab } : null,
    section: editSid ? { sid: editSid, tab: sectionTab } : null,
    layers: layersSid || null,
  };
}

// Puts kept back through ed: has(sid, bid?) tells a section or block is still there; shown(sid, bid) that the block shows
// in the view now (the view may have switched in Preview), else it is left out and hidden() gives the note, as the view
// switch does; select(sel), openEdit(bid, panel), openSection(sid, tab) and openLayers(sid) do the rest.
export function give(kept, ed) {
  if (!kept) return;
  const { sel, panel, section, layers } = kept;
  if (sel && ed.has(sel.sid)) {
    const there = [sel.bid, ...sel.more].filter((id) => ed.has(sel.sid, id));
    const ids = there.filter((id) => !ed.shown || ed.shown(sel.sid, id));
    if (ids.length < there.length) ed.hidden?.();
    if (ids.length) ed.select(ids.length > 1 ? { sid: sel.sid, bid: ids[0], more: ids.slice(1) } : { sid: sel.sid, bid: ids[0] });
    if (panel && ids[0] === sel.bid) ed.openEdit(sel.bid, panel);
  }
  if (section && ed.has(section.sid)) ed.openSection(section.sid, section.tab);
  if (layers && ed.has(layers)) ed.openLayers(layers);
}
