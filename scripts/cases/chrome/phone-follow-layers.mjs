// A2. A saved section whose phone the author asked to follow (phoneAsked) keeps its layers: no two blocks that overlap on
// desktop change places there, neither at the press nor after a move, Duplicate, Paste or a hand move on the phone. With
// phoneFollows alone, the rules of a section made here, they do (CAP-A2SAMEZ). On top: the higher z, at one z the later.
import { readFileSync } from 'node:fs';
import { editor } from './undo-move.mjs';
import { demoModel } from '../../../app/src/demo.js';
import { parseSectionCss } from '../../lib/parse.mjs';

const over = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
const onTop = (s) => {
  const out = new Map();
  s.blocks.forEach((a, i) => s.blocks.slice(i + 1).forEach((b) => {
    const A = a.layout.desktop, B = b.layout.desktop;
    if (over(A.area, B.area)) out.set([a.id, b.id].sort().join(' and '), (A.z || 0) > (B.z || 0) ? a.id : b.id);
  }));
  return out;
};
const swapped = (was, now, but = '') => [...now].filter(([pair, top]) => was.has(pair) && was.get(pair) !== top && !pair.split(' and ').includes(but)).map(([pair]) => pair);
const T = (id, desktop, mobile, z) => ({ id, type: 'text', layout: { desktop: { area: desktop, z }, mobile: { area: mobile, z } } });
const page = (...blocks) => ({ id: 's', rows: { desktop: 40, mobile: 40 }, blocks });
let mark = (s) => s; // what is done to a section right after the press
function open(s, view) {
  const e = editor({ sections: [s] }, view), at = () => e.model().sections[0], json = () => JSON.stringify(e.model());
  const step = (act) => { const before = json(); act(); e.commit(before, 'Edit'); };
  return { at, step, press: () => { e.letPhoneFollow('s'); mark(at()); }, move: (id, area) => step(() => { at().blocks.find((b) => b.id === id).layout[view || 'desktop'].area = area; }),
    copy: (how, id) => step(() => (how === 'paste' ? e.paste('s', [structuredClone(at().blocks.find((b) => b.id === id))]) : e.duplicateBlock('s', id))) };
}
function named() {
  const wrong = [];
  const press = open(page(T('picture', [3, 2, 9, 14], [1, 2, 7, 10], 1), T('title', [1, 2, 5, 14], [7, 2, 11, 10], 1))), was = onTop(press.at());
  press.press();
  if (swapped(was, onTop(press.at())).length) wrong.push('the press puts a picture over its title');
  for (const how of ['duplicate', 'paste']) {
    const o = open(page(T('a', [1, 2, 5, 14], [1, 2, 5, 10], 1), T('b', [5, 2, 9, 14], [5, 2, 9, 10], 2), T('c', [20, 2, 22, 14], [9, 2, 11, 10], 3)));
    o.press();
    o.copy(how, 'a'); // one row down and one column right, over b
    const before = onTop(o.at());
    o.move('c', [20, 3, 22, 15]);
    if (swapped(before, onTop(o.at())).length) wrong.push(`${how}, then a nudge of another block`);
  }
  return wrong;
}
let seed = 7;
const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const int = (n) => Math.floor(random() * n);
function made(pages) {
  const bad = {};
  let steps = 0;
  seed = 7;
  for (let k = 0; k < pages; k++) {
    let row = 1;
    const blocks = Array.from({ length: 2 + int(4) }, (_, i) => { const top = 1 + int(12), left = 2 + int(10), h = 2 + int(5), from = row; row += h; return T('b' + i, [top, left, top + h, left + 6 + int(8)], [from, 2, row, 10], 1 + int(3)); });
    let s = page(...blocks);
    for (const act of ['press', ...Array.from({ length: 5 }, () => ['move', 'move', 'duplicate', 'paste', 'phone'][int(5)])]) {
      const o = open(s, act === 'phone' ? 'mobile' : 'desktop'), was = onTop(s), b = s.blocks[int(s.blocks.length)], a = b.layout.desktop.area, m = b.layout.mobile.area, top = Math.max(1, a[0] + int(3) - 1), to = 1 + int(20);
      steps++;
      if (act === 'press') o.press();
      else if (act === 'move') o.move(b.id, [top, a[1], top + a[2] - a[0], a[3]]);
      else if (act === 'phone') o.move(b.id, [to, m[1], to + m[2] - m[0], m[3]]);
      else o.copy(act, b.id);
      s = o.at();
      if (swapped(was, onTop(s), act === 'move' ? b.id : '').length) bad[act] = (bad[act] || 0) + 1;
    }
  }
  return { bad, steps };
}

export default ({ errors }) => {
  const wrong = named();
  if (wrong.length) errors.push('Layers of a phone asked to follow: ' + wrong.join('; '));
  const root = new URL('../../../fixtures/', import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
  const css = read('index.json').map((f) => readFileSync(new URL(f.file, root), 'utf8'));
  for (const p of ['about', 'contact', 'demo-page', 'home', 'services']) css.push(...read(`oracle/${p}.json`).sections.map((s) => s.css));
  const stored = [...css.map((c) => c && parseSectionCss(c)).filter(Boolean), ...demoModel().sections].filter((s) => s.blocks.length > 1 && s.blocks.every((b) => b.layout.mobile && b.layout.desktop));
  for (const s of stored) {
    const o = open({ ...structuredClone(s), id: 's' }), was = onTop(o.at());
    o.press();
    if (!o.at().phoneAsked) errors.push(`Layers: the press did not take on stored section ${s.id}`);
    if (swapped(was, onTop(o.at())).length) errors.push(`Layers: the press changes what lies on top in stored section ${s.id}`);
  }
  const { bad, steps } = made(3000);
  if (Object.keys(bad).length) errors.push(`Layers: of ${steps} steps on made-up pages these changed what lies on top: ${JSON.stringify(bad)}`);
  // The same without the second mark must swap, or the cases above see nothing.
  mark = (s) => { delete s.phoneAsked; };
  const seen = named().length, without = made(300).bad;
  mark = (s) => s;
  if (seen !== 2 || !without.move) errors.push(`Layers: without phoneAsked the cases should swap, got ${seen} and ${JSON.stringify(without)}`);
  if (!errors.length) console.log(`phone follow layers: ${stored.length} stored sections pressed and ${steps} steps on made-up pages keep what lies on top`);
};
