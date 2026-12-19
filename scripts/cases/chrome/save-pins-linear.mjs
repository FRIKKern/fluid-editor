// scripts/cases/chrome/save-pins-linear.mjs: the earlier saves list (save-pins.js readSaves) gives saves that share a
// time their own ids in linear time. Each save after the first at a time looked for a free id from at:2 up, over every
// id the saves before it had taken: 8,000 saves at one time took about 3 s, and time grew with the square of their
// count. Each search for a time now goes on from where the last one stopped; the ids read as before.
import { readSaves, saveId } from '../../../app/src/save-pins.js';

// save-pins.js as main has it: the ids the new search must give.
const oldFreeId = (at, used) => {
  let id = at;
  for (let n = 2; used.has(id); n++) id = `${at}:${n}`;
  return id;
};
const oldIdOf = (v) => typeof v.id === 'string' && v.id.startsWith(`${v.at}:`) ? v.id : v.at;
const oldSaveId = (at, list) => oldFreeId(at, new Set(list.map(oldIdOf)));
const oldSectionList = (list) => Array.isArray(list) && list.every((s) =>
  Array.isArray(s?.blocks) && s.blocks.every((b) => b && typeof b === 'object'));
function oldReadSaves(key, store) {
  let list;
  try { list = JSON.parse((store === undefined ? globalThis.localStorage : store).getItem(`${key}:saves`) || '[]'); }
  catch { return []; }
  if (!Array.isArray(list)) return [];
  const rows = list.filter((v) => Number.isInteger(v?.at) && Number.isFinite(new Date(v.at).getTime())
    && oldSectionList(v.model?.sections) && oldSectionList(v.model.footer ?? []));
  const reserved = new Set(rows.map(oldIdOf)), seen = new Set();
  for (const row of rows) {
    const id = oldIdOf(row);
    row.id = seen.has(id) ? oldFreeId(row.at, reserved) : id;
    reserved.add(row.id);
    seen.add(row.id);
  }
  return rows;
}

// A row list as text that tells -0 from 0 and a number id from a string one.
const shown = (rows) => JSON.stringify(rows, (k, v) => (Object.is(v, -0) ? '<-0>' : k === 'id' ? `${typeof v}:${v}` : v));
const storeOf = (text) => ({ getItem: (k) => (k === 'k:saves' ? text : null) });
const outcome = (fn) => { try { return `ok ${shown(fn())}`; } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`save pins linear: ${what}`);
  const AT = 1700000000000, model = { sections: [{ id: 's', blocks: [{ id: 'b' }] }] };
  const fast = (what, list, want) => {
    const text = JSON.stringify(list);
    const t = performance.now();
    const got = readSaves('k', storeOf(text)).map((v) => v.id);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (got.length !== want.length || got.some((id, i) => id !== want[i])) {
      const i = got.findIndex((id, k) => id !== want[k]);
      say(`${what}: ${got.length} rows, want ${want.length}; first difference at ${i}: got ${JSON.stringify(got[i])}, want ${JSON.stringify(want[i])}`);
    }
  };
  const N = 12000, H = N / 2;

  // Many saves at one time: the first keeps the time, the rest take at:2, at:3 … in order.
  fast('12,000 saves at one time', Array.from({ length: N }, () => ({ at: AT, model })),
    Array.from({ length: N }, (_, i) => (i ? `${AT}:${i + 1}` : AT)));
  // 6,000 saves that already hold at:2 … at:6001, then 6,000 at that time with no id: past every id taken.
  fast('6,000 taken ids then 6,000 saves at their time', [
    ...Array.from({ length: H }, (_, i) => ({ at: AT, id: `${AT}:${i + 2}`, model })),
    ...Array.from({ length: H }, () => ({ at: AT, model })),
  ], [...Array.from({ length: H }, (_, i) => `${AT}:${i + 2}`), ...Array.from({ length: H }, (_, i) => (i ? `${AT}:${H + 1 + i}` : AT))]);
  // Two times in turn: each counts on its own.
  fast('6,000 saves at each of two times, in turn', Array.from({ length: N }, (_, i) => ({ at: AT + (i % 2), model })),
    Array.from({ length: N }, (_, i) => { const at = AT + (i % 2), k = i >> 1; return k ? `${at}:${k + 1}` : at; }));

  // Small lists from a seeded draw: readSaves and saveId give what main gives, -0 and number ids included.
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const ATS = [0, -0, 1, 2, 3, 1.5, '1', null, -1, 8.64e15, 8.64e15 + 1];
  const ID = (at) => [undefined, undefined, `${at}:2`, `${at}:3`, `${at}:4`, `${at}:`, `${at}:02`, '1:2', '0:2', 'x', 5, at, null, `${at}`];
  const MODELS = [model, { sections: [] }, { sections: [], footer: [] }, { sections: [{ blocks: [null] }] }, { sections: 'x' }, null, { sections: [], footer: 'x' }];
  let lists = 0;
  for (let k = 0; k < 20000; k++) {
    const list = Array.from({ length: rnd(14) }, () => {
      const at = ATS[rnd(ATS.length)], id = ID(at)[rnd(14)], v = { at, model: MODELS[rnd(MODELS.length)] };
      if (id !== undefined) v.id = id;
      if (rnd(3) === 0) v.pin = true;
      return v;
    });
    // JSON keeps -0 as 0 when it writes; write it by hand so -0 reaches the parse.
    const text = JSON.stringify(list, (key, v) => (Object.is(v, -0) ? '<-0>' : v)).replaceAll('"<-0>"', '-0');
    const got = outcome(() => readSaves('k', storeOf(text))), want = outcome(() => oldReadSaves('k', storeOf(text)));
    if (got !== want) { say(`readSaves of ${text}: got ${got}, want ${want}`); return; }
    const at = ATS[rnd(ATS.length)], parsed = JSON.parse(text);
    const gotId = outcome(() => [saveId(at, parsed)]), wantId = outcome(() => [oldSaveId(at, parsed)]);
    if (gotId !== wantId) { say(`saveId(${String(at)}) of ${text}: got ${gotId}, want ${wantId}`); return; }
    lists++;
  }
  if (lists !== 20000) say(`read ${lists} of 20000 drawn lists`);

  // Stores that cannot be read, and lists saveId cannot read, end as on main.
  const ends = [
    ['no store item', storeOf(null)], ['bad JSON', storeOf('[')], ['not a list', storeOf('{"at":1}')], ['null store', null],
    ['a store that throws', { getItem: () => { throw new Error('off'); } }], ['a list with null', storeOf('[null,1,"x",[]]')],
  ];
  for (const [what, store] of ends) {
    const got = outcome(() => readSaves('k', store)), want = outcome(() => oldReadSaves('k', store));
    if (got !== want) say(`readSaves with ${what}: got ${got}, want ${want}`);
  }
  for (const [what, at, list] of [['a null save', 1, [null]], ['no list', 1, undefined], ['a Symbol time', Symbol('t'), [{ at: 1 }]], ['a taken Symbol', Symbol.for('t'), [{ at: Symbol.for('t') }]]]) {
    const got = outcome(() => [saveId(at, list)]), want = outcome(() => [oldSaveId(at, list)]);
    if (got !== want) say(`saveId with ${what}: got ${got}, want ${want}`);
  }
};
