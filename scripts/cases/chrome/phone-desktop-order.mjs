// A2. After a desktop move or menu insert, compare the phone's order with the desktop's reading order (rows from the
// top, then columns). Runs the editor's own functions, as phone-insertion.mjs does. Every section starts as a plain
// full-width phone stack that already reads as the desktop does, so a wrong order comes from the edit alone.
import { readFileSync } from 'node:fs';
import { pick } from './block-insertion.mjs';
import { followPairs } from '../../../app/src/phone-follow-pairs.js';
import { wasFinder } from '../../../app/src/phone-rows-was.js';
import { demoModel } from '../../../app/src/demo.js';
import * as phone from '../../../app/src/phone-order.js';

const source = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
const method = (name) => source.match(new RegExp('^function ' + name + '\\([\\s\\S]*?^}', 'm'))[0];
const reads = (s, view) => [...s.blocks].sort((a, b) => a.layout[view].area[0] - b.layout[view].area[0]
  || a.layout[view].area[1] - b.layout[view].area[1]).map((b) => b.id).join(' ');

// blocks: [id, desktop area]. A phone block is as high as its desktop one.
const LAYOUTS = {
  'one column': [['a', [5, 2, 8, 14]], ['b', [12, 2, 15, 14]], ['c', [19, 2, 22, 14]]],
  'two columns': [['l1', [5, 2, 8, 12]], ['r1', [5, 14, 8, 24]], ['l2', [12, 2, 15, 12]], ['r2', [12, 14, 15, 24]]],
  'one-row line first': [['line', [5, 2, 6, 14]], ['b', [12, 2, 15, 14]], ['c', [19, 2, 22, 14]]],
};
function section(layout, made) {
  let row = 1;
  const blocks = LAYOUTS[layout].map(([id, area]) => {
    const h = area[2] - area[0], at = row;
    row += h;
    return { id, type: 'text', layout: { desktop: { area: [...area], z: 1 }, mobile: { area: [at, 2, at + h, 10], z: 1 } } };
  });
  return { id: 's', rows: { desktop: 24, mobile: row - 1 }, ...(made ? { phoneFollows: true } : {}), blocks };
}
function move(s, id, area) {
  const model = { sections: [s] }, before = JSON.stringify(model), none = () => {};
  const deps = { ...phone, model, wasFinder, followPairs, bp: 'desktop', editing: null, softening: false, sectionEl: none, feEl: none, renderSectionDom: none };
  s.blocks.find((b) => b.id === id).layout.desktop.area = area;
  new Function(...Object.keys(deps), ['followPhoneRows', 'phoneFollowsMove'].map(method).join('\n') + '\nreturn followPhoneRows;')(...Object.values(deps))(before);
}
let added = 0;
const insert = (s, after) => { pick(s, 'Image', after).added.id = 'new' + ++added; };

const CASES = [
  ['one column', 'move the first block last', (s) => move(s, 'a', [23, 2, 26, 14])],
  ['one column', 'move the last block first', (s) => move(s, 'c', [1, 2, 4, 14])],
  ['one column', 'move the last block to the middle', (s) => move(s, 'c', [8, 2, 11, 14])],
  ['one column', 'three moves in a row', (s) => { move(s, 'a', [23, 2, 26, 14]); move(s, 'c', [1, 2, 4, 14]); move(s, 'b', [27, 2, 30, 14]); }],
  ['one column', 'insert after the first block', (s) => insert(s, 'a')],
  ['one column', 'insert after the middle block', (s) => insert(s, 'b')],
  ['one column', 'insert with nothing selected', (s) => insert(s, null)],
  ['one column', 'three inserts in a row', (s) => { insert(s, null); insert(s, 'a'); insert(s, 'b'); }],
  ['two columns', 'move one block one column right', (s) => move(s, 'r2', [12, 15, 15, 25])],
  ['two columns', 'move the last block first', (s) => move(s, 'r2', [1, 14, 4, 24])],
  ['two columns', 'insert after the first block', (s) => insert(s, 'l1')],
  ['two columns', 'insert with nothing selected', (s) => insert(s, null)],
  ['one-row line first', 'move the last block one column right', (s) => move(s, 'c', [19, 3, 22, 15])],
];

export default ({ errors }) => {
  added = 0;
  for (const made of [true, false]) {
    const wrong = [];
    for (const [layout, action, act] of CASES) {
      const s = section(layout, made);
      if (reads(s, 'mobile') !== reads(s, 'desktop')) errors.push(`Phone order: ${layout} does not start in reading order`);
      act(s);
      const want = reads(s, 'desktop'), got = reads(s, 'mobile');
      if (got !== want) wrong.push(`${layout}, ${action}: desktop reads ${want}, phone reads ${got}`);
    }
    const kind = made ? 'section made here (phoneFollows)' : 'saved section (no mark)';
    if (wrong.length) errors.push(`Phone order, ${kind}: ${wrong.length} of ${CASES.length} differ from the desktop\n  ${wrong.join('\n  ')}`);
  }
  // The demo page's own phone order, as saved: does it read as the desktop, or as the rule sections made here follow?
  const demo = demoModel().sections, rows = demo.filter((s) => reads(s, 'mobile') === reads(s, 'desktop'));
  const ruled = demo.filter((s) => { const t = structuredClone(s); phone.followDesktopEdit(t); return reads(t, 'mobile') === reads(s, 'mobile'); });
  console.log(`phone order, demo page as saved: ${rows.length} of ${demo.length} sections read as the desktop, ${ruled.length} of ${demo.length} as the rule for sections made here`);
};
