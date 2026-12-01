// Removed blocks, per section, for this visit (ours, not read on the oracle). Each step's before and after are compared
// page-wide by block id: a block gone from the page joins its section's list, newest first, up to 20; a block moved to
// another section is still on the page and never joins. A stack taken apart (its children all still on the page) is not a
// removal. Rows whose block is on the page again (brought back by Undo) are not shown; a reload forgets the lists.
// Layers draws a Removed (n) row at its foot that opens the list, each row with Put Back.
// A child removed from a stack is kept too, with its stack and place in it, so Put Back returns it there (placeBack).
const KEEP = 20;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const idsOf = (m) => {
  const ids = new Set();
  for (const s of [...(m.sections || []), ...(m.footer || [])]) for (const b of s.blocks) { ids.add(b.id); for (const c of b.children || []) ids.add(c.id); }
  return ids;
};

// A stack's child back into its stack s, at its old place (or the stack's end); true when it went in. With the stack gone it
// becomes a block of its own on the stack's cells, and the caller places it as any block.
export function placeBack(s, b, where) {
  if (!where?.kidOf) return false;
  const st = s.blocks.find((o) => o.id === where.kidOf && Array.isArray(o.children));
  if (st) { st.children.splice(Math.min(where.at, st.children.length), 0, b); return true; }
  for (const bp of ['desktop', 'mobile']) if (where.place?.[bp]?.area && b.layout?.[bp]) b.layout[bp].area = [...where.place[bp].area];
  return false;
}

// putBack(sid, id, block, where) is called with the kept copy (where: { kidOf, at, place } for a stack's child); redraw draws Layers again.
export function blockTrash(panel, { putBack, redraw }) {
  const lists = new Map(); // sid -> [{ id, name, block }]
  const open = new Set(); // sids whose list is open
  let alive = new Set();
  const shown = (sid) => (lists.get(sid) || []).filter((e) => !alive.has(e.id));
  panel.addEventListener('click', (e) => {
    const t = e.target.closest('[data-trash-toggle], [data-put-back]');
    if (!t) return;
    e.stopPropagation();
    const sid = panel.dataset.sid;
    if (t.dataset.trashToggle != null) { if (open.has(sid)) open.delete(sid); else open.add(sid); redraw(); return; }
    const entry = shown(sid).find((x) => x.id === t.dataset.putBack);
    if (!entry) return;
    lists.set(sid, lists.get(sid).filter((x) => x !== entry));
    putBack(sid, entry.id, JSON.parse(JSON.stringify(entry.block)), entry.where);
  });
  return {
    // One step: before is the model's JSON before it, after the model now; name(b) is the block's Layers name.
    note(before, after, name) {
      alive = idsOf(after);
      const was = JSON.parse(before);
      const sids = new Set([...(after.sections || []), ...(after.footer || [])].map((s) => s.id));
      for (const s of [...(was.sections || []), ...(was.footer || [])]) {
        if (!sids.has(s.id)) continue; // the section went with them: not kept here
        const keep = (b, where) => {
          const list = (lists.get(s.id) || []).filter((x) => x.id !== b.id);
          list.unshift({ id: b.id, name: name(b), block: JSON.parse(JSON.stringify(b)), where });
          list.length = Math.min(list.length, KEEP);
          lists.set(s.id, list);
        };
        for (const b of s.blocks) {
          const kids = b.children || [];
          if (alive.has(b.id) || kids.some((c) => alive.has(c.id))) {
            // A stack that stays, or was taken apart: each child gone from the page is kept with its stack and place.
            const place = JSON.parse(JSON.stringify(b.layout || {}));
            kids.forEach((c, at) => { if (!alive.has(c.id)) keep(c, { kidOf: b.id, at, place }); });
            continue;
          }
          keep(b);
        }
      }
    },
    // The foot of the Layers panel for section sid, drawn with the model now.
    footHtml(sid, model) {
      alive = idsOf(model);
      const list = shown(sid);
      if (!list.length) return '';
      const on = open.has(sid);
      const rows = on ? `<ol class="lp-trash-list">${list.map((x) => `<li class="lp-trash-row"><span class="lp-name">${esc(x.name)}</span><button type="button" class="lp-put-back" data-put-back="${esc(x.id)}" aria-label="Put Back ${esc(x.name)}">Put Back</button></li>`).join('')}</ol>` : '';
      return `<div class="lp-trash"><button type="button" class="lp-trash-toggle" data-trash-toggle aria-expanded="${on}">Removed (${list.length})</button>${rows}</div>`;
    },
    clear() { lists.clear(); open.clear(); },
  };
}
