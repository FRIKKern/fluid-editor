// scripts/cases/chrome/reading-order-linear.mjs: Reading order's numbers (reading-order.js jumps) read a section's blocks
// once. Each block's jump was found by scanning every block read before it, so a section already in layout order (no
// jumps, the scan never stops early) took the square of its block count: 10,000 blocks took about 3 s, 16,000 about 7 s,
// and Alt+Arrow (moveRead) paid the same. A block now jumps when the highest layout place read before it is past its own,
// kept as the blocks are read, so every number and jump comes out as before.
// Drawing the numbers (bindReadingOrder's draw) then found each number's block with a scan of the section, again the square
// of its block count: 32,000 blocks took about 2 s, 64,000 about 8 s, each time the switch went on or the section redrew.
// Each block is now found by id in a map made once per section, the first block with the id as find gave.
import { jumps, moveRead, bindReadingOrder } from '../../../app/src/reading-order.js';
import { layoutOrder } from '../../../app/src/block-tab.js';

// jumps before, as the oracle.
const layOf = (view) => (b) => {
  const lay = typeof view === 'function' ? view(b) : b.layout?.[view];
  const area = lay?.area;
  return Array.isArray(area) && area.length === 4 && Array.from(area).every(Number.isFinite) ? lay : null;
};
const beforeJumps = (blocks, view) => {
  const rank = new Map(layoutOrder(blocks, layOf(view)).map((id, k) => [id, k]));
  const shown = (blocks || []).filter((b) => rank.has(b.id));
  return shown.map((b, k) => ({ id: b.id, n: k + 1, jump: shown.slice(0, k).some((o) => rank.get(o.id) > rank.get(b.id)) }));
};
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`reading order linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const run = (f) => { try { return { out: f() }; } catch (e) { return { threw: `${e?.constructor?.name}: ${e?.message}` }; } };
  const block = (id, area, hidden) => ({ id, layout: { desktop: { area, hidden }, mobile: { area: area && [area[1], area[0], area[3], area[2]] } } });
  const show = (r) => (r.out ? r.out.map(({ id, n, jump }) => `${String(id)}:${n}:${jump}`).join() : r.threw);

  // Fixed rows, each against its wanted numbers and the old function.
  for (const [what, args, want] of [
    ['in layout order', [[block('a', [1, 1, 2, 2]), block('b', [2, 1, 3, 2]), block('c', [3, 1, 4, 2])], 'desktop'], 'a:1:false,b:2:false,c:3:false'],
    ['reversed', [[block('a', [3, 1, 4, 2]), block('b', [2, 1, 3, 2]), block('c', [1, 1, 2, 2])], 'desktop'], 'a:1:false,b:2:true,c:3:true'],
    ['one out of place', [[block('a', [1, 1, 2, 2]), block('c', [3, 1, 4, 2]), block('b', [2, 1, 3, 2]), block('d', [4, 1, 5, 2])], 'desktop'], 'a:1:false,c:2:false,b:3:true,d:4:false'],
    ['level, right first', [[block('r', [1, 5, 2, 8]), block('l', [1, 1, 2, 4])], 'desktop'], 'r:1:false,l:2:true'],
    ['hidden and broken ones left out', [[block('h', [1, 1, 2, 2], true), block('x', [NaN, 1, 2, 2]), block('b', [2, 1, 3, 2]), block('a', [1, 1, 2, 2])], 'desktop'], 'b:1:false,a:2:true'],
    ['the phone view', [[block('a', [1, 5, 2, 6]), block('b', [2, 1, 3, 2])], 'mobile'], 'a:1:false,b:2:true'],
    ['the same blocks on a computer', [[block('a', [1, 5, 2, 6]), block('b', [2, 1, 3, 2])], 'desktop'], 'a:1:false,b:2:false'],
    ['a lay function', [[block('a', [1, 1, 2, 2]), block('b', [2, 1, 3, 2])], (b) => ({ area: b.id === 'a' ? [5, 1, 6, 2] : [1, 1, 2, 2] })], 'a:1:false,b:2:true'],
    ['one id twice', [[block('a', [1, 1, 2, 2]), block('b', [2, 1, 3, 2]), block('a', [3, 1, 4, 2])], 'desktop'], 'a:1:false,b:2:true,a:3:false'],
    ['one id twice, later first', [[block('a', [3, 1, 4, 2]), block('b', [2, 1, 3, 2]), block('a', [1, 1, 2, 2])], 'desktop'], 'a:1:false,b:2:true,a:3:false'],
    ['no blocks', [[], 'desktop'], ''],
    ['blocks undefined', [undefined, 'desktop'], ''],
    ['a view with no layouts', [[block('a', [1, 1, 2, 2])], 'tablet'], ''],
  ]) {
    const got = run(() => jumps(...args)), was = run(() => beforeJumps(...args));
    if (show(got) !== want) say(`${what}: ${show(got)}, want ${want}`);
    if (j(got) !== j(was)) say(`${what}: ${j(got)}, before ${j(was)}`);
  }
  for (const [what, args] of [['blocks null', [null, 'desktop']], ['a block null', [[null], 'desktop']], ['blocks a number', [5, 'desktop']]]) {
    const got = run(() => jumps(...args)), was = run(() => beforeJumps(...args));
    if (j(got) !== j(was)) say(`${what}: ${j(got)}, before ${j(was)}`);
  }

  // Random sections, with shared ids, ties, hidden and broken places, against the old function.
  const rnd = mulberry32(0x5eed2b);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 0, 1, '', null, undefined, NaN];
  let same = 0;
  for (let round = 0; round < 4000; round++) {
    const blocks = [];
    for (let n = Math.floor(rnd() * 12); n > 0; n--) {
      const r = Math.floor(rnd() * 6), c = Math.floor(rnd() * 6);
      const area = rnd() < 0.08 ? pick([[NaN, 1, 2, 2], [1, 1, 2], null, 'abcd']) : [r, c, r + 1 + Math.floor(rnd() * 3), c + 2];
      blocks.push(block(rnd() < 0.85 ? `b${blocks.length}` : pick(ids), area, rnd() < 0.1));
    }
    const view = pick(['desktop', 'mobile', (b) => b.layout?.desktop]);
    const got = run(() => jumps(blocks, view)), was = run(() => beforeJumps(blocks, view));
    if (j(got) === j(was)) same++;
    else if (same >= 0) { say(`random section ${round}: ${show(got)}, before ${show(was)}`); same = -Infinity; }
  }
  if (same !== 4000) say(`${same} of 4000 random sections read as before`);

  // Long sections in time: in layout order every block's old scan ran to the start.
  const N = 16000;
  const tall = Array.from({ length: N }, (_, i) => block(`b${i}`, [i + 1, 1, i + 2, 5]));
  const wide = Array.from({ length: N }, (_, i) => block(`w${i}`, [1, i + 1, 2, i + 2]));
  const lastLate = [...tall.slice(1), tall[0]];
  for (const [what, f, check] of [
    [`${N} blocks in layout order`, () => jumps(tall, 'desktop'), (r) => r.length === N && r.every((x, k) => x.n === k + 1 && !x.jump)],
    [`${N} blocks side by side`, () => jumps(wide, 'desktop'), (r) => r.length === N && r.every((x) => !x.jump)],
    [`${N} blocks with the first read last`, () => jumps(lastLate, 'desktop'), (r) => r.length === N && r.every((x, k) => x.jump === (k === N - 1))],
    [`Alt+ArrowDown on the first of ${N}`, () => moveRead(tall, 'desktop', 'b0', 1), (r) => r?.[0].id === 'b1' && r[1].id === 'b0' && r.length === N],
  ]) {
    const t = performance.now();
    const got = f();
    const ms = performance.now() - t;
    if (!check(got)) say(`${what} reads wrong`);
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
  }

  // draw: a fake page, each number's box against the old find, then a long section in time.
  const el = () => {
    const e = { dataset: {}, style: {}, kids: [], on: {}, classList: { toggle() {} }, setAttribute(k, v) { e[`@${k}`] = v; }, addEventListener(t, f) { e.on[t] = f; }, append(x) { e.kids.push(x); }, querySelectorAll: () => [] };
    return e;
  };
  // The switch is kept in sessionStorage where the runtime has one (Node 25 does by default, Node 22 does not): each draw
  // starts with the key cleared, so the click always turns the numbers on, and the key is put back as it was after.
  const KEY = 'fe-reading-order';
  const store = (() => { try { return typeof globalThis.sessionStorage !== 'undefined' ? globalThis.sessionStorage : null; } catch { return null; } })();
  const drawn = (secs, v = 'desktop') => run(() => {
    const was = store?.getItem(KEY);
    store?.removeItem(KEY);
    try {
      const doc = { createElement: el }, hosts = new Map(), button = el();
      const fe = (sid) => { if (!hosts.has(sid)) hosts.set(sid, Object.assign(el(), { ownerDocument: doc })); return hosts.get(sid); };
      bindReadingOrder({ sections: () => secs, view: () => v, fe, button, reorder() {} });
      button.on.click();
      return [...hosts].map(([sid, h]) => `${sid}=` + h.kids.filter((k) => k.className === 'fe-read-num').map((k) => `${String(k.dataset.for)}@${k.style.gridArea}#${k.kids[0].textContent}${k.kids[0].className.includes('is-jump') ? '!' : ''}`).join()).join(';');
    } finally {
      if (store) { if (was == null) store.removeItem(KEY); else store.setItem(KEY, was); }
    }
  });
  const oldDrawn = (secs, v = 'desktop') => run(() => secs.map((s) => `${s.id}=` + jumps(s.blocks, v).map(({ id, n, jump }) => `${String(id)}@${s.blocks.find((b) => b.id === id).layout[v].area.join(' / ')}#${n}${jump ? '!' : ''}`).join()).join(';'));
  for (const [what, secs, v] of [
    ['two sections', [{ id: 's1', blocks: [block('a', [2, 1, 3, 2]), block('b', [1, 1, 2, 2])] }, { id: 's2', blocks: [block('c', [1, 1, 2, 2])] }]],
    ['one id twice, the first hidden', [{ id: 's', blocks: [block('a', [5, 1, 6, 2], true), block('a', [1, 1, 2, 2]), block('b', [2, 1, 3, 2])] }]],
    ['one id twice, both shown', [{ id: 's', blocks: [block('a', [3, 1, 4, 2]), block('b', [2, 1, 3, 2]), block('a', [1, 1, 2, 2])] }]],
    ['number ids', [{ id: 's', blocks: [block(0, [1, 1, 2, 2]), block(-0, [2, 1, 3, 2]), block(1, [3, 1, 4, 2])] }]],
    ['the phone view', [{ id: 's', blocks: [block('a', [1, 5, 2, 6]), block('b', [2, 1, 3, 2])] }], 'mobile'],
    ['no blocks', [{ id: 's', blocks: [] }]],
    ['blocks undefined', [{ id: 's' }]],
    ['a NaN id', [{ id: 's', blocks: [block('a', [1, 1, 2, 2]), block(NaN, [2, 1, 3, 2])] }]],
  ]) {
    const got = drawn(secs, v), was = oldDrawn(secs, v);
    if (j(got) !== j(was)) say(`draw ${what}: ${j(got)}, before ${j(was)}`);
  }
  const M = 40000;
  const long = [{ id: 's', blocks: Array.from({ length: M }, (_, i) => block(`b${i}`, [i + 1, 1, i + 2, 5])) }];
  const t = performance.now();
  const got = drawn(long);
  const ms = performance.now() - t;
  const parts = got.out?.split(',');
  if (parts?.length !== M || parts[0] !== 's=b0@1 / 1 / 2 / 5#1' || parts[M - 1] !== `b${M - 1}@${M} / 1 / ${M + 1} / 5#${M}`) say(`draw of ${M} blocks reads wrong: ${got.threw ?? parts?.length}`);
  if (ms > 1000) say(`draw of ${M} blocks took ${Math.round(ms)} ms`);
};
