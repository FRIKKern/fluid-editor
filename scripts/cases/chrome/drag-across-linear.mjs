// scripts/cases/chrome/drag-across-linear.mjs: moving a selection into another section (drag-across.js) finds its blocks
// in one read of the section. Alt+Shift+PageUp/PageDown (keyAreas) and the let go or the key's move (moveAcross) found
// each held block with a find over the section's blocks, and moveAcross then took them out with an includes over the held
// ones: both the square of the block count, so moving every block of a 16,000-block section took about 0.35 s for the
// key's areas and as long again for the move, 40,000 blocks about 6 s each. Each block is now found through a map filled
// once, the first block with the id as find gave, and the held ones are taken out through a set, so every area, every
// block left and moved and every null or false comes out as before.
import { isDeepStrictEqual } from 'node:util';
import { keyAreas, moveAcross } from '../../../app/src/drag-across.js';
import { LAST_LINE } from '../../../app/src/render.js';
import { placeArea } from '../../../app/src/picture-drop.js';
import { closeUp, followNewBlock } from '../../../app/src/phone-order.js';

// keyAreas and moveAcross before, as the oracle.
function beforeMove(ids, areas, from, to) {
  const blocks = ids.map((id) => from.blocks.find((b) => b.id === id));
  if (blocks.some((b) => !b)) return false;
  const gone = blocks.map((b) => b.layout.mobile.area);
  from.blocks.splice(0, from.blocks.length, ...from.blocks.filter((b) => !blocks.includes(b)));
  if (from.phoneFollows == null) closeUp(from, gone);
  const top = (name) => Math.max(0, ...to.blocks.map((b) => b.layout[name].z || 0));
  let zd = top('desktop'), zm = top('mobile'), end = Math.max(1, ...to.blocks.map((b) => b.layout.mobile.area[2]));
  for (const b of [...blocks].sort((p, q) => (p.layout.desktop.z || 0) - (q.layout.desktop.z || 0))) {
    const d = b.layout.desktop, p = b.layout.mobile, h = p.area[2] - p.area[0];
    d.area = [...areas.get(b.id)];
    d.z = ++zd;
    p.z = ++zm;
    p.area = [end, p.area[1], end + h, p.area[3]];
    end += h;
    if (to.phoneFollows) followNewBlock(to, b);
    to.blocks.push(b);
  }
  to.rows.desktop = Math.max(to.rows.desktop, ...to.blocks.map((b) => b.layout.desktop.area[2] - 1));
  to.rows.mobile = Math.max(to.rows.mobile, ...to.blocks.map((b) => b.layout.mobile.area[2] - 1));
  return true;
}
function beforeKey(ids, from, to) {
  const held = ids.map((id) => from.blocks.find((b) => b.id === id));
  if (held.some((b) => !b)) return null;
  const as = held.map((b) => b.layout.desktop.area);
  const box = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...as.map((a) => a[k])));
  const free = Math.max(1, ...to.blocks.map((b) => b.layout.desktop.area[2]));
  const at = placeArea([free, box[1]], box, LAST_LINE.desktop, Infinity);
  const dr = at[0] - box[0], dc = at[1] - box[1];
  return new Map(ids.map((id, k) => [id, [as[k][0] + dr, as[k][1] + dc, as[k][2] + dr, as[k][3] + dc]]));
}

const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`drag across linear: ${what}`);
  const run = (f) => { try { return { out: f() }; } catch (e) { return { threw: `${e?.constructor?.name}: ${e?.message}` }; } };
  const block = (id, r, c, h = 1, w = 2, z) => ({ id, layout: { desktop: { area: [r, c, r + h, c + w], z }, mobile: { area: [r, 1, r + h, 13], z } } });
  const section = (blocks, phoneFollows) => ({ blocks, rows: { desktop: 4, mobile: 4 }, phoneFollows });
  const clone = (v) => structuredClone(v);
  const same = (a, b) => isDeepStrictEqual(a, b);
  const show = (v) => JSON.stringify(v, (k, x) => (x instanceof Map ? [...x] : Number.isNaN(x) ? 'NaN' : Object.is(x, -0) ? '-0' : x));

  // Both ways on one input: the same answer, the same throw and the same sections after, as before.
  const both = (what, ids, from, to) => {
    const kNew = run(() => keyAreas(clone(ids), clone(from), clone(to))), kOld = run(() => beforeKey(clone(ids), clone(from), clone(to)));
    if (!same(kNew, kOld)) { say(`${what}: key ${show(kNew)}, before ${show(kOld)}`); return false; }
    const areas = kOld.out || new Map(ids.map((id) => [id, [1, 1, 2, 3]]));
    const fN = clone(from), tN = clone(to), fO = clone(from), tO = clone(to);
    const mNew = run(() => moveAcross(clone(ids), areas, fN, tN)), mOld = run(() => beforeMove(clone(ids), areas, fO, tO));
    if (!same([mNew, fN, tN], [mOld, fO, tO])) { say(`${what}: move ${show([mNew, fN, tN])}, before ${show([mOld, fO, tO])}`); return false; }
    return true;
  };

  // Fixed rows, with wanted answers where they say something.
  const a = block('a', 1, 1), b = block('b', 2, 3), c = block('c', 3, 5), t1 = block('t', 1, 1, 2);
  const wantKey = (what, ids, from, to, want) => { const got = run(() => keyAreas(ids, clone(from), clone(to))); if (show(got) !== want) say(`${what}: key ${show(got)}, want ${want}`); };
  wantKey('two of three', ['b', 'a'], section([a, b, c], false), section([t1], false), '{"out":[["b",[4,4,5,6]],["a",[3,2,4,4]]]}');
  wantKey('one not there', ['a', 'z'], section([a, b], false), section([t1], false), '{"out":null}');
  wantKey('no ids', [], section([a], false), section([t1], false), '{"out":[]}');
  for (const [what, ids, from, to] of [
    ['two of three', ['b', 'a'], section([a, b, c], false), section([t1], false)],
    ['all, phone closed up', ['c', 'b', 'a'], section([a, b, c]), section([t1], false)],
    ['the phone follows in to', ['a'], section([a, b]), section([t1], true)],
    ['one not there', ['a', 'z'], section([a, b], false), section([t1], false)],
    ['one id twice in the ids', ['a', 'a'], section([a, b], false), section([t1], false)],
    ['one id twice in the section', ['a'], section([a, block('a', 5, 1), b], false), section([], false)],
    ['number ids, 0 and -0', [0, -0], section([block(-0, 1, 1), block(0, 2, 1)], false), section([t1], false)],
    ['a NaN id', [NaN], section([block(NaN, 1, 1)], false), section([t1], false)],
    ['a NaN id after the map is filled', ['b', NaN], section([block(NaN, 1, 1), b], false), section([t1], false)],
    ['undefined and null ids', [undefined, null], section([block(undefined, 1, 1), block(null, 2, 1)], false), section([t1], false)],
    ['a null block before the one', ['b'], section([a, null, b], false), section([t1], false)],
    ['a null block after the one', ['a'], section([a, null, b], false), section([t1], false)],
    ['a null block after the map passed it', ['b', 'a'], section([a, b, null], false), section([t1], false)],
    ['a hole in the blocks', ['b'], section([a, , b], false), section([t1], false)], // eslint-disable-line no-sparse-arrays
    ['no blocks', ['a'], section([], false), section([t1], false)],
    ['blocks undefined', ['a'], { rows: { desktop: 1, mobile: 1 } }, section([t1], false)],
    ['blocks null, no ids', [], { blocks: null, rows: { desktop: 1, mobile: 1 } }, section([t1], false)],
    ['blocks a string', ['a'], { blocks: 'ab', rows: { desktop: 1, mobile: 1 } }, section([t1], false)],
    ['an empty to', ['a', 'b'], section([a, b, c], false), section([], false)],
  ]) both(what, ids, from, to);

  // Random sections, with shared ids, odd ids, missing ids and null blocks, against the old functions.
  const rnd = mulberry32(0xd7a6ac);
  const pick = (l) => l[Math.floor(rnd() * l.length)];
  const odd = ['a', 'b', 'c', 0, -0, 1, '', null, undefined, NaN, '0'];
  let ok = 0;
  const R = 3000;
  for (let round = 0; round < R; round++) {
    const blocks = [];
    for (let n = Math.floor(rnd() * 10); n > 0; n--) {
      if (rnd() < 0.03) { blocks.push(null); continue; }
      blocks.push(block(rnd() < 0.7 ? `b${blocks.length}` : pick(odd), 1 + Math.floor(rnd() * 8), 1 + Math.floor(rnd() * 10), 1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 3), rnd() < 0.5 ? Math.floor(rnd() * 5) : undefined));
    }
    const ids = [];
    for (let n = 1 + Math.floor(rnd() * 5); n > 0; n--) {
      const real = blocks.filter(Boolean);
      ids.push(rnd() < 0.85 && real.length ? pick(real).id : pick([...odd, 'zz']));
    }
    const toBlocks = Array.from({ length: Math.floor(rnd() * 3) }, (_, k) => block(`t${k}`, 1 + k, 1, 1, 2, k));
    if (both(`random ${round}`, ids, section(blocks, pick([null, undefined, false, true])), section(toBlocks, pick([false, true, null])))) ok++;
    else break;
  }
  if (ok !== R) say(`${ok} of ${R} random moves read as before`);

  // Every block of a long section in time, both ways; the old ones took about 6 s each at this size.
  const N = 40000;
  const long = () => section(Array.from({ length: N }, (_, i) => block(`b${i}`, i + 1, 1, 1, 2, i)), false);
  const ids = Array.from({ length: N }, (_, i) => `b${N - 1 - i}`);
  let from = long(), to = section([t1], false);
  let t = performance.now();
  const areas = keyAreas(ids, from, to);
  let ms = performance.now() - t;
  if (!(areas instanceof Map) || areas.size !== N || areas.get('b0').join() !== '3,2,4,4' || areas.get(`b${N - 1}`).join() !== `${N + 2},2,${N + 3},4`) say(`key on ${N} blocks reads wrong`);
  if (ms > 800) say(`key on ${N} blocks took ${Math.round(ms)} ms`);
  t = performance.now();
  const moved = moveAcross(ids, areas, from, to);
  ms = performance.now() - t;
  if (moved !== true || from.blocks.length !== 0 || to.blocks.length !== N + 1 || to.blocks[1].id !== 'b0' || to.blocks[N].id !== `b${N - 1}` || to.rows.desktop !== N + 2) say(`move of ${N} blocks reads wrong`);
  if (ms > 800) say(`move of ${N} blocks took ${Math.round(ms)} ms`);

  // Half of a long section left behind: the set takes out only the held ones.
  from = long(); to = section([], false);
  const half = ids.filter((_, k) => k % 2 === 0);
  t = performance.now();
  const ok2 = moveAcross(half, keyAreas(half, from, to), from, to);
  ms = performance.now() - t;
  if (ok2 !== true || from.blocks.length !== N / 2 || to.blocks.length !== N / 2 || from.blocks.some((x) => Number(x.id.slice(1)) % 2 === 1)) say(`half of ${N} blocks moves wrong`);
  if (ms > 800) say(`half of ${N} blocks took ${Math.round(ms)} ms`);
};
