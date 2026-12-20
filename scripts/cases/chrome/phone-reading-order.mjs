// A2. Exercise the editor's commit path on the stored placements without driving a browser.
import { readFileSync } from 'node:fs';
import { compareRead } from '../../lib/neworder-compare.mjs';
import { followPairs } from '../../../app/src/phone-follow-pairs.js';
import { wasFinder } from '../../../app/src/phone-rows-was.js';
import { LAST_LINE } from '../../../app/src/render.js';
import { demoModel } from '../../../app/src/demo.js';
import { dupArea } from '../../../app/src/paste-ghost.js';
import * as phone from '../../../app/src/phone-order.js';
import * as row from '../../../app/src/row-insert.js';

const source = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
const method = (name) => source.match(new RegExp('^function ' + name + '\\([\\s\\S]*?^}', 'm'))[0];
const block = (id, desktop, mobile, z = 1) => ({ id, type: 'text', layout: { desktop: { area: desktop, z }, mobile: { area: mobile, z } } });
const page = () => ({ id: 's', rows: { desktop: 6, mobile: 6 }, blocks: [
  block('title', [1, 2, 4, 15], [1, 2, 3, 10]), block('text', [4, 2, 7, 15], [3, 2, 7, 10], 3),
] });
const noop = () => {};
const order = (s) => phone.phoneOrder(s.blocks).map((b) => b.id).join();
const areas = (s) => s.blocks.map((b) => b.layout.mobile.area.join('/')).join();
const dep = (s, bp, model) => ({
  ...phone, ...row, model, wasFinder, followPairs, bp, editing: null, softening: false, sectionEl: noop, renderSectionDom: noop,
  S: () => s, B: (_, id) => s.blocks.find((b) => b.id === id), parentStack: noop, LAST_LINE, dupArea, sel: null,
  renewIds: (b) => { b.id = 'copy'; }, landingRow: () => 1, PHONE_ROWS: {}, NEW_ALIGN: {},
  ADD_TYPES: [['Image', 6, 6, () => ({ type: 'image' })], ['Quote', 6, 6, () => ({ type: 'shape' })]],
  addOnly: { hides: noop }, recentBlocks: { add: noop }, addMenu: { dataset: {} }, closeAddMenu: noop,
  frameToLanded: noop, refocusSelected: noop, commit: noop, landedPast: false,
});
function edit(s, bp, change, footer = false) {
  const model = footer ? { sections: [], footer: [s] } : { sections: [s] }, before = JSON.stringify(model);
  const deps = dep(s, bp, model);
  const code = ['followPhoneRows', 'phoneFollowsMove', 'duplicateBlock', 'addBlock', 'addPicked'].map(method).join('\n');
  const api = new Function(...Object.keys(deps), code + '\nreturn {followPhoneRows, duplicateBlock, addBlock, addPicked};')(...Object.values(deps));
  const placed = change(api);
  api.followPhoneRows(before, placed === true ? s.id : null);
}
function append(s, name = 'Image') {
  const first = new Set(s.blocks);
  edit(s, 'desktop', (api) => {
    api.addPicked(name, 's');
    return true;
  });
  const added = s.blocks.find((b) => !first.has(b));
  added.id = name;
  return added;
}
function move(s, id, bp, area, footer) {
  edit(s, bp, () => { s.blocks.find((b) => b.id === id).layout[bp].area = area; }, footer);
}
export default ({ errors }) => {
  const check = (ok, what) => { if (!ok) errors.push('Phone reading order: ' + what); };
  const cols = page();
  cols.blocks[0].layout.mobile.area = [1, 2, 4, 6];
  cols.blocks[1].layout.mobile.area = [1, 6, 4, 10];
  const saved = structuredClone(cols);
  append(saved);
  move(saved, 'Image', 'desktop', [7, 3, 13, 9]);
  check(areas(saved) === '1/2/4/6,1/6/4/10,4/2/10/10', 'a nudge after append must preserve both manual columns');
  const hand = page();
  move(hand, 'title', 'mobile', [7, 2, 9, 10]);
  const reopened = JSON.parse(JSON.stringify(hand));
  edit(reopened, 'desktop', (api) => api.duplicateBlock('s', 'title'));
  check(reopened.blocks.find((b) => b.id === 'copy').layout.desktop.z === 4 && hand.phoneFollows == null,
    'hand placement on a saved page must keep the max-z duplicate and paste rule');

  const older = page();
  older.blocks[0].layout.mobile.area = [7, 2, 9, 10];
  append(older);
  move(older, 'title', 'desktop', [14, 2, 17, 15]);
  move(older, 'title', 'desktop', [1, 2, 4, 15]);
  check(order(older) === 'text,title,Image', 'an inferred manual order survives a temporary desktop match');
  phone.restackFromDesktop(older);
  check(order(older) === 'title,text,Image' && older.phoneFollows == null, 'Restack resumes reading order without changing saved-page z semantics');

  const ordinary = page();
  ordinary.blocks[0].layout.desktop.area = [1, 14, 4, 24];
  ordinary.blocks[1].layout.desktop.area = [4, 14, 7, 24];
  append(ordinary, 'Quote');
  move(ordinary, 'Quote', 'desktop', [4, 2, 10, 8]);
  check(order(ordinary) === 'title,Quote,text', 'read equal rows from the left');
  move(ordinary, 'Quote', 'desktop', [14, 2, 20, 8]);
  check(order(ordinary) === 'title,text,Quote', 'read a lower quote after both blocks');
  for (const locked of [false, true]) {
    const old = page();
    old.phoneFollows = true;
    old.blocks = [block('Quote', [1, 2, 7, 8], [1, 2, 7, 10]), block('title', [1, 14, 4, 24], [7, 2, 9, 10]),
      { ...block('text', [4, 14, 7, 24], [9, 2, 13, 10]), locked }];
    move(old, 'Quote', 'desktop', [14, 2, 20, 8]);
    check(order(old) === 'title,text,Quote', 'legacy automatic stack follows a drag, locked ' + locked);
    if (locked) check(old.blocks.find((b) => b.id === 'text').layout.mobile.area.join() === '9,2,13,10', 'a locked row stays fixed during migration');
  }
  const footer = page();
  footer.phoneFollows = true;
  move(footer, 'title', 'mobile', [7, 2, 9, 10], true);
  append(footer);
  check(order(footer) === 'text,title,Image' && !footer.phoneFollows, 'remember the footer hand move');
  const layers = page();
  layers.blocks = [block('background', [1, 2, 8, 20], [5, 2, 9, 10]), block('headline', [2, 3, 5, 17], [1, 2, 4, 10])];
  append(layers);
  check(layers.blocks[0].id === 'background' && layers.blocks[1].id === 'headline', 'a saved background stays behind the headline');
  for (const section of demoModel().sections) {
    const before = new Map(section.blocks.map((b) => [b.id, b.layout.mobile.area.join()]));
    const image = append(section);
    check(section.blocks.every((b) => b === image || b.layout.mobile.area.join() === before.get(b.id)), 'append preserves ' + section.id);
  }
  // The saved page's phone order may be deliberate even when it matches the desktop today.
  const inset = page();
  inset.blocks[0].layout.mobile.area = [1, 3, 3, 9];
  move(inset, 'title', 'desktop', [7, 2, 10, 15]);
  check(order(inset) === 'title,text', 'a custom inset must not become an automatic stack');
  const plain = page();
  move(plain, 'title', 'desktop', [7, 2, 10, 15]);
  check(order(plain) === 'text,title', 'a saved full-width contiguous stack follows a desktop reorder');
  for (const z of [1, 2]) {
    const tied = page();
    tied.phoneFollows = false;
    tied.blocks[1].layout.desktop.z = z;
    move(tied, 'title', 'mobile', [7, 2, 9, 10]);
    check(tied.blocks[0].id === (z === 1 ? 'title' : 'text'), 'a phone move must respect desktop layers at z ' + z);
  }
  checkFixedRows(check);
  checkCaptures(check);
};

function checkCaptures(check) {
  const capture = (name) => JSON.parse(readFileSync(new URL('../../../parity/findings/' + name + '.json', import.meta.url)));
  const area = (a) => a.split('/').map(Number);
  const rows = (s) => s.blocks.map(({ layout: { desktop, mobile } }) => [desktop.area.join('/'), mobile.area.join('/'), desktop.z]);
  const same = capture('CAP-A2SAMEZ');
  let prev, count = 0;
  for (const [label, r] of Object.entries(same.reads)) {
    if (label.includes('nudged')) {
      const s = { ...page(), rows: { desktop: prev.section.rows, mobile: 15 }, phoneFollows: true, blocks: prev.stack.map((b) => block(b.id, area(b.desktop), area(b.phone), +b.z[0])) };
      edit(s, 'desktop', () => {
        for (const b of s.blocks) b.layout.desktop.area = area(r.stack.find((x) => x.id === b.id).desktop);
      });
      check(compareRead('CAP-A2SAMEZ', label, r, rows(s), s.rows.desktop, []).same, 'desktop paint order on ' + label);
      count++;
    }
    prev = r;
  }
  check(count === 4, 'expected four SAMEZ nudges');

  // Use the stored drag endpoints. The captured adds use free placement from an empty grid.
  const fresh = capture('CAP-A2FRESH');
  let s, last, goal;
  count = 0;
  for (const [i, [op, label, name]] of fresh.steps.entries()) {
    if (op === 'blank') s = { ...page(), phoneFollows: true, blocks: [] };
    if (op === 'add') {
      const r = fresh.reads[fresh.steps.slice(i).find(([step]) => step === 'read')[1]];
      const item = r.stack.find((b) => +b.z[0] === s.blocks.length + 1);
      const deps = dep(s, 'desktop', { sections: [s] });
      goal = area(item.desktop);
      deps.ADD_TYPES = [[name, goal[3] - goal[1], goal[2] - goal[0], () => ({ type: name.toLowerCase() })]];
      new Function(...Object.keys(deps), method('addBlock') + '\nreturn addBlock;')(...Object.values(deps))('s', name);
      last = s.blocks.at(-1);
      last.id = item.id;
    }
    if (op === 'drag') move(s, last.id, 'desktop', goal);
    if (op === 'read') {
      check(compareRead('CAP-A2FRESH', label, fresh.reads[label], rows(s), undefined, []).same, label);
      count++;
    }
  }
  check(count === 9, 'expected nine FRESH reads');
}

function checkFixedRows(check) {
  const s = page();
  s.blocks[1].locked = true;
  const [title, fixed] = s.blocks;
  fixed.layout.mobile.area = [9, 2, 13, 10];
  const below = block('below', [8, 2, 10, 15], [13, 2, 15, 10]);
  s.blocks.push(below);
  s.rows.mobile = 14;
  const before = JSON.stringify(s);
  const close = structuredClone(s);
  phone.closeUp(close, [[3, 2, 9, 10]]);
  check(JSON.stringify(close) === before, 'closing a gap must stop at the locked paragraph');
  const restack = structuredClone(s);
  phone.restackFromDesktop(restack);
  check(JSON.stringify(restack) === before, 'Restack must leave a locked layout and its flags alone');
  const stopped = structuredClone(s);
  stopped.blocks[0].layout.desktop.area = [14, 2, 17, 15];
  const pairs = stopped.blocks.map((b, i) => [b, s.blocks[i]]);
  check(!phone.stoppedMove(stopped, pairs) && stopped.blocks[1].layout.mobile.area[0] === 9,
    'a desktop move on a stopped stack must leave a locked phone block alone');

  const same = (a, b) => a.join() === b.join();
  const grow = new Function('bp', 'same', method('moveWithText') + '\nreturn moveWithText;')('mobile', same);
  grow(s, title, title.layout.mobile.area, 1);
  check(JSON.stringify(s) === before, 'text growth must not displace a fixed row or the stack below it');
  const dup = page();
  dup.blocks[1].locked = true;
  const deps = { ...row, S: () => dup, B: () => dup.blocks[0], sel: null, parentStack: () => null,
    LAST_LINE, renewIds: (b) => { b.id = 'copy'; }, dupArea: (a) => a, bp: 'mobile' };
  new Function(...Object.keys(deps), method('duplicateBlock') + '\nduplicateBlock("s", "title");')(...Object.values(deps));
  check(dup.blocks[2].layout.mobile.area.join() === '3,2,7,10' && dup.blocks[1].layout.mobile.area[0] >= 7,
    'a copy must clear a locked phone row');

  s.phoneFollows = true;
  s.phoneMode = 'reading';
  const incoming = block('new', [3, 2, 5, 12], [1, 2, 9, 10]);
  phone.followNewBlock(s, incoming);
  check(fixed.layout.mobile.area.join() === '9,2,13,10' && incoming.layout.mobile.area[0] >= 13
    && below.layout.mobile.area[0] >= incoming.layout.mobile.area[2], 'a tall incoming block must clear a lock ahead of it');
}
