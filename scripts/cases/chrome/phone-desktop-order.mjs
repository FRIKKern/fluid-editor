// A2. A desktop move or insert takes its place on the phone, in a section made here (phoneFollows) and in a saved one
// (no mark). The order is main's recorded rule, written out here as read from main's own run. Each step is undone and
// redone. Phones arranged by hand stay. Runs the editor's own functions (undo-move.mjs), no browser.
import { readFileSync } from 'node:fs';
import { editor, said, saved } from './undo-move.mjs';
import { demoModel } from '../../../app/src/demo.js';
import { mergeNext, splitAt } from '../../../app/src/section-split.js';
import { diffSections } from '../../../app/src/changes-view.js';
import { keyAreas, moveAcross } from '../../../app/src/drag-across.js';
import { parseSectionCss } from '../../lib/parse.mjs';
import * as phone from '../../../app/src/phone-order.js';

const text = (o) => JSON.stringify(o);
export const reads = (s) => [...s.blocks].sort((a, b) => a.layout.mobile.area[0] - b.layout.mobile.area[0]).map((b) => b.id).join(' ');
const places = (s, ids) => ids.map((id) => s.blocks.find((b) => b.id === id).layout.mobile.area.join('/')).join(' ');
// One stack from row 1 with no empty row, and the section's rows hold it.
export const packed = (s) => {
  const stack = s.blocks.map((b) => b.layout.mobile.area).sort((a, b) => a[0] - b[0]);
  return stack.every((a, k) => a[0] === (k ? stack[k - 1][2] : 1)) && s.rows.mobile >= stack.at(-1)[2] - 1;
};

// [id, desktop area], in the order the rule gives, which is the phone's at the start. A phone block is as high as its desktop one.
const LAYOUTS = {
  'one column': [['a', [5, 2, 8, 14]], ['b', [12, 2, 15, 14]], ['c', [19, 2, 22, 14]]],
  'two columns': [['l1', [5, 2, 8, 12]], ['l2', [12, 2, 15, 12]], ['r1', [5, 14, 8, 24]], ['r2', [12, 14, 15, 24]]],
  'columns over a wide block': [['l1', [5, 2, 8, 12]], ['l2', [12, 2, 15, 12]], ['r1', [5, 14, 8, 24]], ['r2', [12, 14, 15, 24]], ['w', [19, 2, 22, 24]]],
  'one-row line first': [['line', [5, 2, 6, 14]], ['b', [12, 2, 15, 14]], ['c', [19, 2, 22, 14]]],
};
function section(layout, flags = {}) {
  let row = 1;
  const blocks = LAYOUTS[layout].map(([id, area]) => {
    const at = row;
    row += area[2] - area[0];
    return { id, type: 'text', layout: { desktop: { area: [...area], z: 1 }, mobile: { area: [at, 2, row, 10], z: 1 } } };
  });
  return { id: 's', rows: { desktop: 24, mobile: row - 1 }, ...flags, blocks };
}
const block = (s, id) => s.blocks.find((b) => b.id === id);
// An editor on the section, with the two edits as steps of their own.
export function open(s, view = 'desktop') {
  const other = { ...section('one column'), id: 'other' };
  for (const b of other.blocks) b.id = 'x' + b.id;
  const e = editor({ sections: [s, other] }, view);
  const at = () => e.model().sections[0], json = () => text(e.model());
  const step = (change) => { const before = json(); change(at()); e.commit(before, 'Edit'); };
  return { e, at, json, step,
    move: (id, area) => { e.select({ sid: 's', bid: id }); step((s) => { block(s, id).layout[view === 'desktop' ? 'desktop' : 'mobile'].area = area; }); },
    insert: (id, after) => step((s) => {
      e.addBlock('s', 'Text', view === 'desktop' ? (after ? [after] : []) : null);
      s.blocks.at(-1).id = id;
      e.select({ sid: 's', bid: id });
    }) };
}

// The last text is the saved section's order where it differs: the line does not turn last, and only the moved block moves.
const CASES = [
  ['one column', 'move the first block last', (o) => o.move('a', [23, 2, 26, 14]), 'b c a'],
  ['one column', 'move the last block first', (o) => o.move('c', [1, 2, 4, 14]), 'c a b'],
  ['one column', 'move the last block to the middle', (o) => o.move('c', [8, 2, 11, 14]), 'a c b'],
  ['one column', 'three moves in a row', (o) => { o.move('a', [23, 2, 26, 14]); o.move('c', [1, 2, 4, 14]); o.move('b', [27, 2, 30, 14]); }, 'c a b'],
  ['one column', 'insert after the first block', (o) => o.insert('new', 'a'), 'a new b c'],
  ['one column', 'insert after the middle block', (o) => o.insert('new', 'b'), 'a b new c'],
  ['one column', 'insert with nothing selected', (o) => o.insert('new'), 'a b c new'],
  ['one column', 'three inserts in a row', (o) => { o.insert('n1'); o.insert('n2', 'a'); o.insert('n3', 'b'); }, 'a n2 b n3 c n1'],
  ['two columns', 'move one block one column right', (o) => o.move('r2', [12, 15, 15, 25]), 'l1 l2 r1 r2'],
  ['two columns', 'move the last block first', (o) => o.move('r2', [1, 14, 4, 24]), 'l1 l2 r2 r1'],
  ['two columns', 'insert after the first block', (o) => o.insert('new', 'l1'), 'l1 new l2 r1 r2'],
  ['two columns', 'insert with nothing selected', (o) => o.insert('new'), 'l1 l2 new r1 r2'],
  ['columns over a wide block', 'move the wide block between the rows', (o) => o.move('w', [8, 2, 11, 24]), 'l1 r1 w l2 r2', 'l1 l2 r1 w r2'],
  ['one-row line first', 'move the last block one column right', (o) => o.move('c', [19, 3, 22, 15]), 'b c line', 'line b c'],
];

export default ({ errors }) => {
  const check = (ok, what) => { if (!ok) errors.push('Phone order: ' + what); };
  for (const made of [true, false]) {
    const wrong = [], undone = [];
    for (const [layout, action, act, rule, saved] of CASES) {
      const o = open(section(layout, made ? { phoneFollows: true } : {})), start = o.json(), want = made ? rule : saved ?? rule;
      act(o);
      const got = reads(o.at()), end = o.json(), steps = o.e.undoStack.length;
      if (got !== want || (!made && !packed(o.at()))) wrong.push(`${layout}, ${action}: want ${want}, phone reads ${got}`);
      for (let k = 0; k < steps; k++) o.e.undo();
      const back = o.json();
      for (let k = 0; k < steps; k++) o.e.redo();
      if (!steps || back !== start || o.json() !== end) undone.push(`${layout}, ${action}`);
    }
    const kind = made ? 'section made here' : 'saved section';
    check(!wrong.length, `${kind}: ${wrong.length} of ${CASES.length} wrong\n  ${wrong.join('\n  ')}`);
    check(!undone.length, `${kind}, undo and redo: ${undone.length} of ${CASES.length} differ: ${undone.join('; ')}`);
  }
  kinds(check);
  byHand(check);
  answers(check);
  phoneEdits(check);
  stored(check);
};

const area = (id, a) => (s) => { block(s, id).layout.mobile.area = a; };
const put = (id, values) => (s) => { Object.assign(block(s, id), values); };
// Every sign, stored on an old page or a new one, that someone arranged the phone.
const HAND = {
  inset: area('b', [4, 3, 7, 9]), gap: area('c', [8, 2, 11, 10]), 'spare rows': (s) => { s.rows.mobile = 14; },
  'two columns': (s) => { area('a', [1, 2, 4, 6])(s); area('b', [1, 6, 4, 10])(s); area('c', [4, 2, 7, 10])(s); },
  'another order': (s) => { area('a', [4, 2, 7, 10])(s); area('b', [1, 2, 4, 10])(s); },
  'another stacking order': (s) => { block(s, 'a').layout.mobile.z = 5; },
  'a lock': put('b', { locked: true }), 'a lock in a stack': put('b', { children: [{ id: 'k', locked: true }] }),
  'hidden on the phone': (s) => { block(s, 'b').layout.mobile.hidden = true; }, 'hidden on desktop': (s) => { block(s, 'b').layout.desktop.hidden = true; },
  'a pin': (s) => { block(s, 'b').layout.mobile.sticky = { anchor: 'top', offset: 0 }; }, 'a pin taken off': (s) => { block(s, 'b').layout.mobile.unpinned = { anchor: 'top', offset: 0 }; },
  'a stack child hidden on desktop': put('b', { children: [{ id: 'k', type: 'text', layout: { desktop: { area: [1, 2, 3, 6], z: 1, hidden: true }, mobile: { area: [1, 2, 3, 10], z: 1 } } }] }),
  'another alignment on the phone': (s) => { block(s, 'b').layout.mobile.align = 'center'; },
  'a phone animation': put('b', { animations: [{ phone: {} }] }),
  ...Object.fromEntries(['designMobile', 'btnMobile', 'formMobile', 'socialMobile'].map((k) => [k, put('b', { [k]: { align: 'left' } })])),
  "a stack's phone direction": put('b', { phone: { direction: 'row', posX: 'center', posY: 'center' } }), "a stack child's phone size": put('b', { children: [{ id: 'k', sizeM: { w: '120px', h: 'Hug' } }] }),
  'a stacking order on the phone alone': (s) => { block(s, 'c').layout.mobile.z = 2; }, hideMobile: (s) => { s.hideMobile = true; },
  waveMobile: put('b', { waveMobile: 0 }), animPhoneGone: put('b', { animPhoneGone: true }),
  ...Object.fromEntries([['phoneByHand', true], ['phoneEdited', true], ['phoneStop', 'move'], ['phoneMode', 'manual'], ['bgFocalMobile', { x: 0, y: 0 }]].map(([k, v]) => [k, (s) => { s[k] = v; }])),
};

// The three kinds, by one desktop move: automatic follows and says so; arranged by hand stays and says nothing; arranged
// by hand with no trace, the same byte for byte as an automatic one, follows as that one does.
function kinds(check) {
  const move = (s) => { said.length = 0; const o = open(s); o.move('a', [23, 2, 26, 14]); return [reads(o.at()), said.join()].join('; '); };
  const automatic = section('one column'), twin = section('one column');
  area('a', [4, 2, 7, 10])(twin); area('b', [1, 2, 4, 10])(twin); // an older editor, which left no mark
  area('a', [1, 2, 4, 10])(twin); area('b', [4, 2, 7, 10])(twin);
  check(text(twin) === text(automatic) && move(twin) === 'b c a; Also moved on the phone', 'a phone the same as the automatic stack follows');
  check(move(automatic) === 'b c a; Also moved on the phone', 'an automatic phone follows, and the note says so');
  for (const [name, arrange] of Object.entries(HAND)) {
    const s = section('one column');
    arrange(s);
    const was = reads(s), got = move(s);
    check(got === was + '; ', `${name}: arranged by hand, it moved: ${got}`);
  }
  // No note for a nudge that keeps the phone's order, nor for a block that is only added.
  said.length = 0;
  const o = open(section('one column'));
  o.move('b', [12, 3, 15, 15]);
  o.insert('new', 'a');
  check(!said.length, 'a nudge and an insert say nothing, got ' + said.join());
}

// Arranged by hand: a move, inserts and Restack in the next section leave each phone place as it was.
function byHand(check) {
  for (const [name, arrange] of Object.entries(HAND)) {
    const s = section('one column');
    arrange(s);
    const o = open(s), ids = ['a', 'b', 'c'], was = places(s, ids), low = Math.max(...s.blocks.map((b) => b.layout.mobile.area[2]));
    o.move('a', [23, 2, 26, 14]);
    o.insert('n1', 'b');
    o.insert('n2');
    o.e.model().sections[1].phoneByHand = true;
    const before = o.json();
    phone.restackFromDesktop(o.e.model().sections[1]);
    o.e.commit(before, 'Restack', false, before, 'other');
    check(places(o.at(), ids) === was, `${name}: the hand-arranged phone moved, ${was} became ${places(o.at(), ids)}`);
    check(places(o.at(), ['n1', 'n2']) === `${low}/2/${low + 2}/10 ${low + 2}/2/${low + 4}/10`, `${name}: a new block goes below the others`);
  }
  // Where only the moved block was placed the stack is no longer the rule's. It stays automatic: a nudge changes nothing,
  // the next move places its own block.
  const o = open(section('columns over a wide block'));
  o.move('w', [8, 2, 11, 24]);
  o.move('l2', [12, 3, 15, 13]);
  check(reads(o.at()) === 'l1 l2 r1 w r2', 'a nudge after a placed wide block changes nothing, got ' + reads(o.at()));
  o.move('r2', [1, 14, 4, 24]);
  check(reads(o.at()) === 'l1 r2 l2 r1 w', 'the next move places its own block, got ' + reads(o.at()));
}

// The answer is given once, at the first edit, from how the section was before it.
function answers(check) {
  // By hand, b above a on the phone, no mark. Desktop moves that come to match it change nothing (review round 1).
  const pair = (a, b, rows, flags = {}) => ({ id: 's', rows: { desktop: 24, mobile: rows }, ...flags, blocks: [
    { id: 'a', type: 'text', layout: { desktop: { area: [1, 2, 4, 14], z: 1 }, mobile: { area: a, z: 1 } } },
    { id: 'b', type: 'text', layout: { desktop: { area: [5, 2, 8, 14], z: 1 }, mobile: { area: b, z: 1 } } },
  ] });
  const reversed = () => pair([4, 2, 7, 10], [1, 2, 4, 10], 6), columns = () => pair([1, 2, 4, 6], [1, 6, 4, 10], 3);
  for (const [what, then] of [['a back above b', (o) => o.move('a', [1, 2, 4, 14])], ['b below a', (o) => o.move('b', [13, 2, 16, 14])], ['a block after b', (o) => o.insert('new', 'b')]]) {
    const o = open(reversed()), start = o.json(), was = places(o.at(), ['a', 'b']);
    said.length = 0;
    o.move('a', [9, 2, 12, 14]);
    check(o.at().phoneByHand === true, 'the first edit stores by hand');
    then(o);
    check(places(o.at(), ['a', 'b']) === was && !said.length, `${what}: the desktop came to match a phone arranged by hand, and it moved`);
    o.e.undo(); o.e.undo();
    check(o.json() === start, `${what}: undo takes the answer away`);
  }
  // Automatic is stored with the first edit too, and goes with its undo. An edit that can't change the answer stores none.
  const auto = open(section('one column')), start = auto.json();
  auto.step((s) => { block(s, 'a').html = '<p>x</p>'; });
  check(!('phoneAuto' in auto.at()) && !('phoneByHand' in auto.at()), 'typing with no new row stores nothing');
  auto.e.undo();
  auto.move('a', [5, 3, 8, 15]);
  check(typeof auto.at().phoneAuto === 'string' && !('phoneByHand' in auto.at()), 'the first edit stores automatic');
  check(!diffSections([JSON.parse(start).sections[0]], [auto.at()], 'desktop').s.look, "the answer is no change to the section's settings");
  auto.e.undo();
  check(auto.json() === start, 'undo takes automatic away');
  // Stretched rows remapped with no step, as a gesture starts (editor.js normalize): in the phone view, by hand.
  const remap = (page, view, change) => { const was = structuredClone(page); change(page); phone.settlePhone(page, was, view); return page; };
  check(remap(section('one column'), 'mobile', (s) => { area('c', [8, 2, 11, 10])(s); }).phoneByHand && remap(reversed(), 'desktop', (s) => { block(s, 'a').layout.desktop.area = [9, 2, 12, 14]; }).phoneByHand,
    'remapped rows: moved on the phone, or a phone by hand that they come to match');
  // One text edit holds several undo steps: each has the answer from before the whole edit, the first none.
  for (const [what, page, key] of [['by hand', reversed(), 'phoneByHand'], ['automatic', section('one column'), 'phoneAuto']]) {
    const o = open(page), before = o.json();
    const ed = { sid: 's', bid: 'a', before, area: block(o.at(), 'a').layout.desktop.area, ce: { innerHTML: '<p>3</p>', contains: () => false } };
    const [top, left, bottom, right] = ed.area, tall = (n) => [top, left, bottom + n, right];
    ed.marks = [before, o.e.textSnap(ed, '<p>1</p>', tall(1)), o.e.textSnap(ed, '<p>2</p>', tall(2))];
    check(o.e.textSnap(ed, undefined, ed.area) === before, `text back as it was, ${what}: no answer`);
    ed.area = tall(3);
    o.e.edit(ed);
    const [first, ...rest] = [...o.e.undoStack, o.json()].map((j) => JSON.parse(j).sections[0]);
    check(rest.length === 3 && rest.every((s) => s[key]) && !('phoneByHand' in first) && !('phoneAuto' in first), `the steps of one text edit, ${what}`);
    while (o.e.undoStack.length) o.e.undo();
    check(o.json() === before, `the steps of one text edit undone, ${what}`);
  }
  // An older editor, or a hand in the file, changes one thing on the phone and leaves phoneAuto as it was: by hand from then on.
  for (const [what, change] of [['spare rows', (s) => { s.rows.mobile = 20; }], ['a layer', (s) => { block(s, 'a').layout.mobile.z = 9; }],
    ['made taller', (s) => { area('a', [1, 2, 7, 10])(s); area('b', [7, 2, 10, 10])(s); area('c', [10, 2, 13, 10])(s); s.rows.mobile = 12; }],
    ['an alignment', (s) => { block(s, 'c').layout.mobile.justify = 'center'; }], ['swapped', (s) => { area('a', [4, 2, 7, 10])(s); area('b', [1, 2, 4, 10])(s); }], ['spaced', (s) => { area('c', [9, 2, 12, 10])(s); s.rows.mobile = 11; }]]) {
    const o = open(section('one column'));
    o.move('a', [5, 3, 8, 15]);
    const page = JSON.parse(text(o.at()));
    change(page);
    const later = open(page), was = places(page, ['a', 'b', 'c']);
    later.move('a', [23, 2, 26, 14]);
    later.move('c', [1, 2, 4, 14]);
    check(later.at().phoneByHand && !later.at().phoneAuto && places(later.at(), ['a', 'b', 'c']) === was, `${what} by an older editor: the phone moved`);
  }
  // The order changes only when the author moves or adds a block: not when content or a site style refits blocks.
  const fitted = open(section('one column'));
  fitted.e.select(null);
  fitted.step((s) => { block(s, 'a').layout.desktop.area = [23, 2, 26, 14]; block(s, 'b').layout.desktop.area = [30, 2, 33, 14]; });
  check(reads(fitted.at()) === 'a b c', 'several blocks refitted with none selected, got ' + reads(fitted.at()));
  const filled = open(section('one column'));
  filled.e.select({ sid: 's', bid: 'a' });
  filled.step((s) => { block(s, 'a').layout.desktop.area = [5, 2, 30, 14]; block(s, 'a').layout.desktop.area[0] = 20; block(s, 'a').src = 'x'; });
  check(reads(filled.at()) === 'a b c', 'a block whose content changed, got ' + reads(filled.at()));
  // A lock holds an automatic phone still; taken off, the phone follows again.
  const lock = open(section('one column'));
  lock.step((s) => { block(s, 'b').locked = true; });
  lock.move('a', [23, 2, 26, 14]);
  check(reads(lock.at()) === 'a b c', 'a lock holds the phone still');
  lock.step((s) => { delete block(s, 'b').locked; });
  lock.move('c', [1, 2, 4, 14]);
  check(reads(lock.at()) === 'c a b', 'without the lock it follows, got ' + reads(lock.at()));
  // A deleted block leaves its gap, as on main. The next move closes it: no empty row above the others.
  const gone = open(section('one column'));
  gone.step(() => gone.e.removeOne('s', 'b'));
  gone.move('c', [1, 2, 4, 14]);
  check(reads(gone.at()) === 'c a' && packed(gone.at()), 'after a deleted block the stack closes up, got ' + places(gone.at(), ['a', 'c']));

  // A page or a section replaced is no edit of a block: Reset, a page file and Revert Section show it as stored, and its
  // first edit answers from there. A section new on the page, too.
  for (const [name, next] of [['two columns', columns], ['another order', reversed]]) {
    const fresh = () => ({ sections: [next()] });
    for (const way of ['Reset to the demo page', 'Opened a page file', 'Revert Section', 'a new section']) {
      const o = open(pair([1, 2, 4, 10], [4, 2, 7, 10], 6));
      o.move('a', [9, 2, 12, 14]);
      const before = o.json(), want = text(next());
      said.length = 0;
      let at = o.at;
      if (way === 'Revert Section') { saved.splice(0, saved.length, next()); o.e.revertSection('s'); }
      else if (way === 'a new section') { o.step(() => { o.e.model().sections.push({ ...next(), id: 'n' }); }); at = () => ({ ...o.e.model().sections[2], id: 's' }); }
      else o.e.replacePage(fresh(), way);
      check(text(way === 'a new section' ? { ...at(), id: 's' } : at()) === want && !said.length, `${way}, ${name}: the page as stored was changed`);
      o.e.undo();
      check(o.json() === before, `${way}, ${name}: undo`);
      o.e.redo();
      const s = way === 'a new section' ? o.e.model().sections[2] : o.at(), was = places(s, ['a', 'b']);
      for (const a of [[9, 2, 12, 14], [1, 2, 4, 14]]) { const from = o.json(); block(s, 'a').layout.desktop.area = a; o.e.commit(from, 'Moved'); }
      check(places(s, ['a', 'b']) === was && s.phoneByHand, `${way}, ${name}: its first edits moved the phone`);
    }
  }
  // A copy of an automatic section is automatic. One that brings a key from another page can't be checked: by hand.
  const copied = open(section('one column'));
  copied.move('a', [5, 3, 8, 15]);
  copied.step((s) => {
    const copy = JSON.parse(text(s));
    for (const b of copy.blocks) b.id = 'n' + b.id;
    copied.e.model().sections.push({ ...copy, id: 'n' }, { ...copy, id: 'far', phoneAuto: 'elsewhere' });
  });
  const [copy, far] = copied.e.model().sections.slice(2);
  check(copy.phoneAuto && !copy.phoneByHand && far.phoneByHand && !far.phoneAuto, 'a copied section, and one with a key from elsewhere');
  // Split closes gaps, so the part split off keeps the answer of the whole. Merge keeps by hand from either side.
  const gap = section('one column');
  area('c', [8, 2, 11, 10])(gap);
  check(splitAt(gap, 12, () => 'n')[1].phoneByHand && !splitAt(section('one column'), 12, () => 'n')[1].phoneByHand, 'a part split off a phone arranged by hand');
  const next = { ...reversed(), id: 'n' }, plain = section('one column');
  for (const b of next.blocks) b.id = 'n' + b.id;
  check(mergeNext(plain, next).phoneByHand && !mergeNext(plain, { ...section('two columns'), id: 'n' }).phoneByHand, 'merged with a phone arranged by hand');
  const joined = mergeNext(section('one column', { phoneFollows: true }), next);
  check(joined.phoneFollows === false && joined.phoneStop === 'move', 'a section made here stops following when a phone arranged by hand joins it');
  const m = open(joined), was = reads(m.at());
  m.move('a', [40, 2, 43, 14]);
  check(reads(m.at()) === was, 'the joined phone stays');
  // Locked is locked: no Restack.
  check(phone.canRestack({ ...reversed(), phoneByHand: true }) && !phone.canRestack({ ...reversed(), phoneByHand: true, locked: true })
    && !phone.canRestack({ ...reversed(), phoneFollows: false, locked: true }), 'Restack in a locked section');
}

function phoneEdits(check) {
  // A hand move marks the section and one undo takes the mark away. Later the desktop matches the phone: still by hand.
  const o = open(section('one column'), 'mobile'), start = o.json();
  o.step((s) => { block(s, 'a').layout.mobile.area = [4, 2, 7, 10]; block(s, 'b').layout.mobile.area = [1, 2, 4, 10]; });
  check(o.at().phoneByHand === true && !('phoneFollows' in o.at()), 'a hand move on the phone is recorded');
  const marked = o.json();
  o.e.undo();
  check(o.json() === start, 'undo of the first hand move takes the mark away');
  o.e.redo();
  check(o.json() === marked, 'redo of the first hand move brings the mark back');
  const next = open(JSON.parse(text(o.at())));
  next.move('a', [16, 2, 19, 14]);
  next.move('c', [1, 2, 4, 14]);
  check(reads(next.at()) === 'b a c', 'a marked section stays when the desktop comes to match it, got ' + reads(next.at()));
  phone.restackFromDesktop(next.at());
  next.move('c', [30, 2, 33, 14]);
  check(reads(next.at()) === 'b a c', 'after Restack the phone follows again, got ' + reads(next.at()));
  next.e.undo();
  check(reads(next.at()) === 'c b a' && phone.savedStack(next.at()) && !('phoneByHand' in next.at()) && !('phoneFollows' in next.at()), 'Restack makes a saved section automatic again');
  // Any edit in the phone view makes the section by hand, also one that only typed.
  const grown = open(section('one column'), 'mobile');
  grown.step((s) => { block(s, 'a').html = '<p>longer</p>'; s.rows.mobile = 11; block(s, 'a').layout.mobile.area = [1, 2, 6, 10]; block(s, 'b').layout.mobile.area = [6, 2, 9, 10]; block(s, 'c').layout.mobile.area = [9, 2, 12, 10]; });
  check(grown.at().phoneByHand === true, 'text typed in the phone view is by hand');
  // A block moved in from another section, by the key and by a drop: below its own column on the phone, not last.
  for (const way of ['key', 'drop']) {
    const a = open(section('two columns')), other = a.e.model().sections[1];
    const from = a.json(), pick = { sid: 'other', bid: 'xa' };
    a.e.select(pick);
    if (way === 'key') a.e.keyAcross(-1);
    else {
      moveAcross(['xa'], keyAreas(['xa'], other, a.at()), other, a.at());
      a.e.dropAcross({ ...pick, before: from, more: [], across: { sid: 's' } });
    }
    check(reads(a.at()) === 'l1 l2 xa r1 r2', `a block from another section by ${way}: ${reads(a.at())}`);
    a.e.undo();
    check(a.json() === from, `undo of a block from another section by ${way}`);
  }
  for (const [name, change] of [['the last block taller', (s) => { area('c', [7, 2, 12, 10])(s); s.rows.mobile = 11; }], ['spare rows', (s) => { s.rows.mobile = 14; }],
    ['a stack turned', put('b', { phone: { direction: 'row' } })], ['a child sized', put('b', { children: [{ id: 'k', sizeM: { w: '120px' } }] })],
    ['a block taken away', (s) => { s.blocks.pop(); }], ['a colour', (s) => { block(s, 'a').color = 'red'; }], ['the reading order', (s) => { s.blocks.reverse(); }], ["the section's height", (s) => { s.height = 'large'; }],
    ['a block drawn below', (s) => { s.blocks.push({ ...structuredClone(block(s, 'a')), id: 'd' }); area('d', [12, 2, 15, 10])(s); }], ['a block hidden', (s) => { block(s, 'b').layout.mobile.hidden = true; }], ['a layer', (s) => { block(s, 'a').layout.mobile.z = 9; }]]) {
    const p = open(section('one column'), 'mobile');
    p.step(change);
    check(p.at().phoneByHand === true, `${name} in the phone view is by hand`);
  }
  // Insert in the phone view: the others keep their order, one stack with no empty row.
  for (const layout of Object.keys(LAYOUTS)) {
    const p = open(section(layout), 'mobile'), was = reads(p.at());
    p.insert('new');
    check(reads(p.at()).split(' ').filter((id) => id !== 'new').join(' ') === was && packed(p.at()) && p.at().phoneByHand, `${layout}: an insert in the phone view restacks the page`);
  }
}

// Every section stored in the repo: opened and saved with no edit it comes out the same, byte for byte, and one that is not
// automatic keeps every phone place through a desktop move and an insert.
function stored(check) {
  const root = new URL('../../../fixtures/', import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
  const css = json('index.json').map((f) => readFileSync(new URL(f.file, root), 'utf8'));
  for (const page of ['about', 'contact', 'demo-page', 'home', 'services']) css.push(...json(`oracle/${page}.json`).sections.map((s) => s.css));
  const states = [...css.map((c) => c && parseSectionCss(c)).filter(Boolean), ...demoModel().sections];
  for (const layout of Object.keys(LAYOUTS)) for (const flags of [{ phoneFollows: true }, { phoneFollows: false, phoneStop: 'move', phoneEdited: true }, { phoneByHand: true }]) states.push(section(layout, flags));
  let marked = 0, automatic = 0, several = 0, hand = 0;
  for (const state of states) {
    const saved = text(state);
    for (const view of ['desktop', 'mobile']) {
      const o = open(JSON.parse(saved), view);
      phone.savedStack(o.at());
      o.e.commit(o.json(), 'Saved');
      check(text(o.at()) === saved && !o.e.undoStack.length, `${state.id}: opened and saved without a change it differs`);
    }
    if (state.phoneFollows != null || state.phoneByHand) { marked++; continue; }
    if (phone.savedStack(state)) { automatic++; if (state.blocks.length > 1) several++; continue; }
    if (!state.blocks.length || !state.blocks.every((b) => b.layout.mobile && b.layout.desktop)) continue;
    hand++;
    const ids = state.blocks.map((b) => b.id), [r, c, end, right] = state.blocks[0].layout.desktop.area;
    for (const act of [(o) => o.move(ids[0], [r + 40, c, end + 40, right]), (o) => o.insert('new')]) {
      const o = open({ ...JSON.parse(saved), id: 's' });
      act(o);
      check(o.e.undoStack.length === 1 && places(o.at(), ids) === places(state, ids), `${state.id}: a phone arranged by hand moved`);
    }
  }
  check(automatic && hand, `the stored sections hold ${automatic} automatic and ${hand} by hand`);
  console.log(`phone order: ${states.length} stored sections unchanged by open and save; ${automatic} of ${states.length - marked} without a mark read as automatic (${several} with 2 or more blocks); ${hand} by hand kept every phone place`);
}
