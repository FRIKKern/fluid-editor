// A2. A phone layout someone made is never changed by a desktop edit, whoever made it and however: thousands of made-up saved
// pages, each touched on the phone by this editor, by an older one (which leaves phoneAuto as it was) or by hand in the
// file, then edited on desktop. And the ordinary page, that nobody touched on the phone, follows every time.
import { open, reads, packed } from './phone-desktop-order.mjs';
import * as phone from '../../../app/src/phone-order.js';

const PAGES = 4000, ORDINARY = 1000;
let seed = 2415;
const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const int = (n) => Math.floor(random() * n), pick = (list) => list[int(list.length)];
const text = JSON.stringify;
const COLUMNS = [[2, 12], [14, 24], [2, 24], [2, 10], [8, 18]];

function page(columns = COLUMNS) {
  const blocks = Array.from({ length: 2 + int(4) }, (_, k) => {
    const [left, right] = pick(columns), top = 1 + 8 * (columns === COLUMNS ? int(6) : k), z = k + 1, align = pick(['flex-start', 'center']);
    const layout = { desktop: { area: [top, left, top + 1 + int(6), right], z, justify: align, align }, mobile: { area: [1, 2, 2 + int(5), 10], z, justify: align, align } };
    const child = { id: `b${k}k`, type: 'text', layout: structuredClone(layout) };
    return pick([0, 0, 1]) ? { id: `b${k}`, type: 'stack', direction: 'row', children: [child], layout } : { id: `b${k}`, type: 'text', html: '<p>x</p>', layout };
  });
  const s = { id: 's', rows: { desktop: 60, mobile: 1 }, blocks };
  phone.restackFromDesktop(s);
  s.rows.mobile = Math.max(...blocks.map((b) => b.layout.mobile.area[2])) - 1;
  delete s.phoneAuto; // an old saved page
  return s;
}
const m = (s) => pick(s.blocks).layout.mobile;
const kid = (s) => s.blocks.find((b) => b.children)?.children[0] ?? pick(s.blocks);
const push = (s, from, by) => { for (const b of s.blocks) { const a = b.layout.mobile.area; if (a[0] >= from) { a[0] += by; a[2] += by; } } s.rows.mobile += by; };
// What a person can do to a phone, each on the section itself.
const TOUCH = {
  move: (s) => { const l = m(s), h = l.area[2] - l.area[0], top = 1 + int(20); l.area = [top, l.area[1], top + h, l.area[3]]; },
  swap: (s) => { const [p, q] = [m(s), m(s)], a = p.area; p.area = q.area; q.area = a; },
  taller: (s) => { const a = m(s).area, by = 1 + int(4); push(s, a[2], by); a[2] += by; },
  narrow: (s) => { const a = m(s).area; if (int(2)) a[1] += 1 + int(3); else a[3] -= 1 + int(3); },
  gap: (s) => push(s, m(s).area[0], 1 + int(4)),
  'spare rows': (s) => { s.rows.mobile += 1 + int(9); },
  layer: (s) => { m(s).z = int(12); },
  align: (s) => { m(s)[pick(['justify', 'align'])] = 'flex-end'; },
  hide: (s) => { (int(2) ? pick(s.blocks) : kid(s)).layout[pick(['mobile', 'mobile', 'desktop'])].hidden = true; },
  pin: (s) => { m(s).sticky = { anchor: 'top', offset: int(9) }; },
  'a phone field': (s) => { (int(2) ? pick(s.blocks) : kid(s))[pick(['designMobile', 'btnMobile', 'formMobile', 'socialMobile', 'phone', 'sizeM'])] = { x: int(9) }; },
  'a child': (s) => { kid(s).layout.mobile.area[pick([0, 2])] += 1; },
  delete: (s) => { s.blocks.splice(int(s.blocks.length), 1); },
  draw: (s) => { const top = 1 + int(30), z = 20; s.blocks.push({ id: 'drawn', type: 'text', layout: { desktop: { area: [1, 2, 3, 10], z }, mobile: { area: [top, 2, top + 1 + int(3), 10], z } } }); },
  letter: (s) => { const l = m(s); if (int(3)) l.area[int(4)] += pick([-1, 1]); else l.z += pick([-1, 1]); },
};
// One desktop edit by this editor. A block it adds is named, to tell it from the ones that were there.
let added = 0;
function desktop(o) {
  const s = o.at(), b = pick(s.blocks), a = b?.layout.desktop.area, row = 1 + 8 * int(9);
  const how = b ? pick(['move', 'move', 'move', 'resize', 'insert', 'append', 'delete', 'layer']) : 'append';
  if (how === 'insert' || how === 'append') o.insert('new' + ++added, how === 'insert' ? b.id : undefined);
  else if (how === 'delete') o.step(() => o.e.removeOne('s', b.id));
  else if (how === 'layer') o.step(() => { b.layout.desktop.z = 30 + int(9); });
  else o.move(b.id, how === 'move' ? [row, a[1], row + a[2] - a[0], a[3]] : [a[0], a[1], a[2] + 1 + int(5), a[3]]);
}
const made = (s) => new Map(s.blocks.map((b) => [b.id, text([b.layout.mobile, (b.children || []).map((c) => c.layout.mobile)])]));

export default ({ errors }) => {
  const seen = {}, wrong = [];
  let alike = 0, tried = 0;
  for (let k = 0; k < PAGES && wrong.length < 5; k++) {
    const first = open(page());
    for (let n = int(3); n > 0; n--) desktop(first);
    const s = JSON.parse(text(first.at())), who = pick(['this editor', 'an older editor', 'the file']), what = pick(Object.keys(TOUCH));
    if (!s.blocks.length) continue;
    const before = text(s);
    let page2 = s;
    if (who === 'this editor') { const p = open(s, 'mobile'); p.step(TOUCH[what]); page2 = p.at(); } else TOUCH[what](s);
    if (text(page2) === before) continue;
    // With no key and exactly the rule's stack, nothing on the page tells it from one nobody touched: the stated exception.
    if (who !== 'this editor' && page2.phoneAuto == null && phone.savedStack(page2)) { alike++; continue; }
    tried++;
    seen[`${who}, ${what}`] = (seen[`${who}, ${what}`] || 0) + 1;
    const o = open(JSON.parse(text(page2))), was = made(o.at()), rows = o.at().rows.mobile, start = o.json();
    const log = [];
    for (let n = 1 + int(3); n > 0; n--) {
      desktop(o);
      const now = made(o.at());
      for (const [id, place] of now) if (was.has(id) && was.get(id) !== place) log.push(`${id} ${was.get(id)} became ${place}`);
      const low = Math.max(1, ...o.at().blocks.filter((b) => was.has(b.id)).map((b) => b.layout.mobile.area[2]));
      for (const b of o.at().blocks) if (!was.has(b.id) && b.layout.mobile.area[0] < low) log.push(`${b.id} landed above row ${low}`);
      if (o.at().rows.mobile < rows) log.push('phone rows taken away');
    }
    while (o.e.undoStack.length) o.e.undo();
    if (o.json() !== start) log.push('undo differs');
    if (log.length) wrong.push(`page ${k}, ${who}, ${what}: ${log[0]}`);
  }
  if (wrong.length) { errors.push(`A phone made by hand was changed:\n  ${wrong.join('\n  ')}`); return; }
  if (tried < PAGES * 0.7) errors.push(`Phone by hand: only ${tried} of ${PAGES} made-up pages were tried`);
  for (const who of ['this editor', 'an older editor', 'the file']) for (const what of Object.keys(TOUCH)) if (!(seen[`${who}, ${what}`] >= 10)) errors.push(`Phone by hand: ${who}, ${what} was tried ${seen[`${who}, ${what}`] || 0} times`);

  let steps = 0;
  for (let k = 0; k < ORDINARY; k++) {
    const o = open(page([[2, 14]]));
    for (let n = 1 + int(4); n > 0; n--) {
      const b = pick(o.at().blocks), a = b.layout.desktop.area, rows = o.at().blocks.map((x) => x.layout.desktop.area), top = 1 + 8 * int(12);
      if (int(3)) { if (rows.some((r) => r !== a && r[0] < top + 7 && top < r[2] + 1)) continue; o.move(b.id, [top, a[1], top + a[2] - a[0], a[3]]); } else o.insert('new' + ++added, b.id);
      steps++;
      const want = [...o.at().blocks].sort((p, q) => p.layout.desktop.area[0] - q.layout.desktop.area[0]).map((x) => x.id).join(' ');
      if (reads(o.at()) !== want || !packed(o.at()) || o.at().phoneByHand) { errors.push(`An ordinary saved page did not follow: page ${k}, want ${want}, phone reads ${reads(o.at())}`); return; }
    }
  }
  console.log(`phone by hand: ${tried} made-up pages touched on the phone kept every phone place, ${alike} left out as identical to the automatic stack; ${ORDINARY} ordinary pages followed ${steps} desktop edits`);
};
