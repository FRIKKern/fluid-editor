// scripts/cases/chrome/text-bar-fit-linear.mjs: a phone's text bar (text-bar-fit.js) picks its first row in linear time.
// firstRow measured the whole row again for each tool it tried, so a bar of 30,000 tools that nearly fits took about
// 10 s, and time grew with the square of the bar. A plain bar now grows the row's width by each tool and the separators
// next to it; the kept tools are the same, and any other bar is measured as before.
import { FIRST, firstRow, rowWidth } from '../../../app/src/text-bar-fit.js';

// firstRow as it was: rowWidth for each act tried.
function slowRow(items, room) {
  const tools = items.filter((i) => !i.sep);
  const natural = 12 + items.reduce((n, i) => n + (i.sep ? 9 : i.w), 0);
  if (natural <= room) return null;
  const order = [...FIRST.filter((a) => tools.some((t) => t.act === a)), ...tools.map((t) => t.act).filter((a) => !FIRST.includes(a))];
  const kept = new Set();
  for (const act of order) {
    kept.add(act);
    if (rowWidth(items, kept) > room) { kept.delete(act); break; }
  }
  return kept;
}

export default ({ errors }) => {
  const say = (what) => errors.push(`text bar fit linear: ${what}`);
  const show = (k) => (k === null ? 'null' : JSON.stringify([...k].map((a) => (typeof a === 'symbol' ? a.toString() : `${a}`))));
  const run = (f, ...args) => { try { return show(f(...args)); } catch (e) { return `throws ${e?.constructor?.name}`; } };
  const same = (what, items, room, want) => {
    const got = run(firstRow, items, room);
    if (got !== want) say(`${what}: got ${got}, want ${want}`);
  };

  // Long bars: 30,000 tools with a separator after every fifth, widths of 1, 1.5 and 2 px.
  const bar = (n) => {
    const items = [];
    for (let i = 0; i < n; i++) {
      items.push({ act: `t${i}`, w: 1 + (i % 3) * 0.5 });
      if (i % 5 === 4) items.push({ sep: true });
    }
    return items;
  };
  const fast = (what, items, room, size, last) => {
    const t = performance.now();
    const kept = firstRow(items, room);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    const list = kept ? [...kept] : [];
    if (list.length !== size || list.at(-1) !== last) say(`${what}: kept ${list.length} ending ${list.at(-1)}, want ${size} ending ${last}`);
    return list;
  };
  const long = bar(30000), natural = 12 + long.reduce((n, i) => n + (i.sep ? 9 : i.w), 0);
  const a = fast('30,000 tools that nearly fit', long, natural - 2000, 29380, 't29379');
  if (a.some((act, k) => act !== `t${k}`)) say('30,000 tools: the kept tools are not the bar\'s first ones in order');
  // The first-row tools far apart, each after a separator: the row joins them across most of the bar.
  const spread = bar(30000);
  ['link', 'bold', 'color-menu', 'italic', 'style-menu'].forEach((act, k) => spread.splice(7 + k * 9000, 0, { sep: true }, { act, w: 30.5 }));
  const b = fast('30,000 tools with the first-row tools spread out', spread, 20000, 5990, 't5984');
  if (b.slice(0, 6).join() !== 'style-menu,bold,italic,link,color-menu,t0') say(`spread bar starts ${b.slice(0, 6).join()}`);

  // Short bars against firstRow as it was: seeded random bars with repeated, odd and first-row acts, fractional and
  // negative widths, NaN widths and rooms around the row's width.
  const acts = [...FIRST, 'a', 'b', 'c', NaN, 0, -0, undefined, ''];
  const widths = [0, 1, 2, 7.5, 31.328125, 0.1, -3, 40, NaN, 1e300];
  let seed = 7, checked = 0;
  const rnd = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % k; };
  for (let t = 0; t < 20000; t++) {
    const items = [];
    for (let i = rnd(12); i > 0; i--) items.push(rnd(4) === 0 ? { sep: rnd(5) ? true : 1 } : { act: acts[rnd(acts.length)], w: widths[rnd(widths.length)] });
    const room = rnd(10) ? rnd(300) - 20 : [NaN, Infinity, -Infinity][rnd(3)];
    const want = run(slowRow, items, room), got = run(firstRow, items, room);
    checked++;
    if (got !== want) { say(`${JSON.stringify(items)} in ${room}: got ${got}, want ${want}`); break; }
  }
  if (checked !== 20000) say(`checked ${checked} random bars, want 20000`);

  // Odd bars read as before: the same kept tools, the same errors, the same reads of getters and valueOf. Six tools of
  // 30 px are 192 px wide; in 160 px the row keeps three and More (12 + 9 + 40 + 90 = 151 px).
  const tool = (act, w = 30) => ({ act, w });
  const six = (...odd) => [...odd, ...['bold', 'a', 'b', 'c', 'd', 'e'].slice(odd.length).map((act) => tool(act))];
  const both = (what, items, room, want) => {
    const was = run(slowRow, items, room);
    if (was !== want) say(`${what}: firstRow as it was gives ${was}, want ${want}`);
    same(what, items, room, want);
  };
  both('a plain bar', six(), 160, '["bold","a","b"]');
  both('a hole in the bar', [tool('bold'), , ...six().slice(1)], 160, 'throws TypeError');
  both('a null tool', [...six(), null], 160, 'throws TypeError');
  both('a width written as text', six(tool('bold'), tool('a', '30')), 160, '["bold"]');
  both('a Symbol act', six(tool(Symbol.for('s')), tool('bold')), 160, '["bold","Symbol(s)","b"]');
  both('a width that is a Symbol', six(tool('bold'), tool('a', Symbol('w'))), 160, 'throws TypeError');
  both('a sep that is an object', [tool('bold'), { sep: {} }, ...six().slice(1)], 159, '["bold","a"]');
  both('a room written as text', six(), '160', '["bold","a","b"]');
  both('a room that is a Symbol', six(), Symbol('r'), 'throws TypeError');
  both('a width of 0.1 px', six(tool('bold', 0.1), tool('a', 0.2)), 120.3, '["bold","a","b"]');

  let reads = 0;
  same('a width getter', six(tool('bold'), { act: 'a', get w() { reads++; return 30; } }), 160, '["bold","a","b"]');
  if (reads !== 4) say(`a width getter was read ${reads} times, want 4`);

  let calls = 0;
  same('a room with valueOf', six(), { valueOf() { calls++; return 160; } }, '["bold","a","b"]');
  if (calls !== 5) say(`room.valueOf ran ${calls} times, want 5`);

  let steps = 0;
  const odd = six();
  odd[Symbol.iterator] = function* () { steps++; yield* [tool('bold')]; };
  same('a bar with its own iterator', odd, 160, '["bold","a","b","c","d","e"]');
  if (steps !== 6) say(`a bar's own iterator ran ${steps} times, want 6`);

  class Bar extends Array {}
  both('an Array subclass', Bar.from(six()), 160, '["bold","a","b"]');

  Object.defineProperty(Object.prototype, 'w', { configurable: true, get() { return 30; } });
  try { both('a width from Object.prototype', six().map(({ act }) => ({ act })), 160, '["bold","a","b"]'); }
  finally { delete Object.prototype.w; }

  const arrayIter = Object.getPrototypeOf([][Symbol.iterator]()), next = arrayIter.next;
  let nexts = 0;
  arrayIter.next = function () { nexts++; return next.call(this); };
  try { same('a changed array iterator', six(), 160, '["bold","a","b"]'); }
  finally { arrayIter.next = next; }
  if (nexts !== 51) say(`the changed array iterator stepped ${nexts} times, want 51`);
};
