// H5: the trace format. One recorded gesture per file in traces/<id>.json.
// A trace is engine-neutral: gestures are written in grid units and keys, so the
// same trace can be performed on the oracle and replayed in our editor.
//
// {
//   "id": "T0001-key-right",           file name without .json
//   "journey": "J07", "items": ["R1"], what it proves
//   "oracle": { "editor": "https://<site>/config/pages", "page": "/", "capturedAt": "YYYY-MM-DD",
//               "frameWidth": 1874 },   width of the oracle's site frame when recorded
//   "layout": "desktop" | "mobile",
//   "section": { "id": "<fe id>", "gap": 11 },
//   "content": { "<blockId>": { "type": "text", "html": "<h1>…</h1>" } | { "type": "image" } … },
//   "before": { "rows": 24, "blocks": { "<blockId>": { "area": [r0, c0, r1, c1], "z": 1 } } },
//   "gesture": { "kind": "key", "target": "<blockId>", "keys": ["ArrowRight"] }
//            | { "kind": "drag", "target": "<blockId>", "grab": [fx, fy], "by": { "cols": 3, "rows": 2 } }
//            | { "kind": "resize", "target": "<blockId>", "handle": "se", "by": { "cols": 1, "rows": -1 }, "shift": true }
//            | { "kind": "button", "target": "<blockId>", "button": "Move Forward" },
//   "mid": { … },                       optional: what the editor showed while a drag was held
//   "after": { "rows": 24, "blocks": { … same shape as before … } },
//   "undo": { "restored": true,          the oracle state matched "before" after undo
//             "steps": 1,                 undo presses on the oracle; replay.mjs undoes once, so always 1
//             "afterUndo": { … same shape as before … } }   the state after one undo; Gate C's undo pass checks it
// }
export const KINDS = ['key', 'drag', 'resize', 'button'];

const isArea = (a) => Array.isArray(a) && a.length === 4 && a.every(Number.isInteger) && a[0] < a[2] && a[1] < a[3];

function checkState(s, where, errors) {
  if (!s || !Number.isInteger(s.rows)) errors.push(`${where}.rows must be an integer`);
  if (!s?.blocks || !Object.keys(s.blocks).length) errors.push(`${where}.blocks is empty`);
  for (const [id, b] of Object.entries(s?.blocks || {})) {
    if (!isArea(b.area)) errors.push(`${where}.blocks.${id}.area is not [r0, c0, r1, c1]`);
    if (!Number.isInteger(b.z)) errors.push(`${where}.blocks.${id}.z must be an integer`);
  }
}

// Each kind's own fields, as in the format above; replay.mjs needs them to perform the gesture.
const isBy = (by) => Number.isFinite(by?.cols) && Number.isFinite(by?.rows);
function checkGesture(g, errors) {
  if (g.kind === 'key' && !(Array.isArray(g.keys) && g.keys.length && g.keys.every((k) => typeof k === 'string' && k))) errors.push('gesture.keys must list the keys pressed');
  if ((g.kind === 'drag' || g.kind === 'resize') && !isBy(g.by)) errors.push(`a ${g.kind} gesture.by must be { cols, rows } numbers`);
  if (g.kind === 'drag' && g.grab !== undefined && !(Array.isArray(g.grab) && g.grab.length === 2 && g.grab.every(Number.isFinite))) errors.push('gesture.grab must be [fx, fy]');
  if (g.kind === 'resize' && !['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].includes(g.handle)) errors.push('a resize gesture.handle must be one of n, s, e, w, ne, nw, se, sw');
  if (g.kind === 'button' && !(typeof g.button === 'string' && g.button)) errors.push('a button gesture.button must name the button');
}

export function validate(t, file = t.id) {
  const errors = [];
  if (!/^T\d{4}-[a-z0-9-]+$/.test(t.id || '')) errors.push('id must look like T0001-short-name');
  if (file && !file.endsWith(`${t.id}.json`)) errors.push(`file name must be ${t.id}.json`);
  if (!/^J\d{2}$/.test(t.journey || '')) errors.push('journey must be a JOURNEYS.md id');
  if (!Array.isArray(t.items) || !t.items.length) errors.push('items must list parity item ids');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.oracle?.capturedAt || '')) errors.push('oracle.capturedAt must be YYYY-MM-DD');
  if (!['desktop', 'mobile'].includes(t.layout)) errors.push('layout must be desktop or mobile');
  if (!t.section?.id) errors.push('section.id is missing');
  checkState(t.before, 'before', errors);
  checkState(t.after, 'after', errors);
  if (!KINDS.includes(t.gesture?.kind)) errors.push(`gesture.kind must be one of ${KINDS.join(', ')}`);
  if (!t.before?.blocks?.[t.gesture?.target]) errors.push('gesture.target must be a block in before');
  checkGesture(t.gesture || {}, errors);
  if (t.undo?.restored !== true) errors.push('undo.restored must be true: the oracle was left changed');
  // Without afterUndo, replay.mjs records no undo pass and Gate C's undo check (QUALITY Y1) is silently skipped.
  if (t.undo?.steps !== 1) errors.push('undo.steps must be 1: replay undoes once');
  checkState(t.undo?.afterUndo, 'undo.afterUndo', errors);
  return errors;
}

// Gate C comparison: same rows, the same blocks, and same area and z for every block. A block only `got` has is a diff
// too: a gesture that leaves a stray copy is not the oracle's end state. So is a stray copy that kept its id: the reader
// names each repeated id in got.dupes (scripts/replay.mjs READ). So is a block in another section: the reader names
// each one in got.others as section/block, and the wanted state has none (the trace loads its own section alone).
// So is another section with no blocks: the reader names every section but the trace's in got.sections.
export function diffStates(want, got) {
  const out = [];
  if (want.rows !== got.rows) out.push(`rows: want ${want.rows}, got ${got.rows}`);
  for (const [id, w] of Object.entries(want.blocks)) {
    const g = got.blocks[id];
    if (!g) out.push(`${id}: missing`);
    else {
      if (w.area.join('/') !== g.area.join('/')) out.push(`${id}: area want ${w.area.join('/')}, got ${g.area.join('/')}`);
      if (w.z !== g.z) out.push(`${id}: z want ${w.z}, got ${g.z}`);
    }
  }
  for (const id of Object.keys(got.blocks)) if (!want.blocks[id]) out.push(`${id}: extra, not in the wanted state`);
  for (const id of new Set(got.dupes || [])) out.push(`${id}: more than one block has this id`);
  for (const id of got.others || []) out.push(`${id}: a block outside the trace's section`);
  for (const id of got.sections || []) out.push(`${id}: a section the trace does not load`);
  return out;
}
