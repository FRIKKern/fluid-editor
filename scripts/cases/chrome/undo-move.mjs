// scripts/cases/chrome/undo-move.mjs: exhaustive over seven commands at lengths 1–3 (7 + 49 + 343 = 399 histories).
// Shortest first. Each history follows block 'one' until Insert selects the new block or Delete selects the first remaining id.
// Across goes to the next section (previous from the last). Up moves the last two sections, Down the first two.
// Targets and pairs are fixed by those rules. Apart from the one-column move, layout and mobile areas are checked
// only for exact restoration on undo/redo. The 3 s budget is checked between histories. A hang relies on the CI job timeout.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pushStep, keepLabel, labelOf, stepTimeAt } from '../../../app/src/step-labels.js';
import { keepSel, holdSel, passSel, textStepSel } from '../../../app/src/undo-select.js';
import { keyAreas, moveAcross } from '../../../app/src/drag-across.js';
import { bindSectionMulti } from '../../../app/src/section-multi.js';
import { removeSelection } from '../../../app/src/block-cut.js';
import { anyLocked } from '../../../app/src/block-lock.js';
import { areaFrom, fieldsOf } from '../../../app/src/block-position.js';
import { lockStart } from '../../../app/src/position-shape.js';
import * as phone from '../../../app/src/phone-order.js';
import * as rows from '../../../app/src/row-insert.js';
import { followPairs } from '../../../app/src/phone-follow-pairs.js';
import { dupArea, pasteAreas } from '../../../app/src/paste-ghost.js';
import { LAST_LINE } from '../../../app/src/render.js';
import { wasFinder } from '../../../app/src/phone-rows-was.js';

// Like layers-picked-linear, run the editor's own functions without booting the canvas. Saved sections,
// desktop, no open panels. Give each history its own stacks and a clock that advances on every insert.
const source = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
const functions = ['commit', 'undo', 'redo', 'followPhoneRows', 'letPhoneFollow', 'phoneFollowsMove', 'replacePage', 'duplicateBlock', 'pasteBlocks', 'openPosition', 'growRows',
  'keyAcross', 'removeOne', 'addBlock', 'finishTextEdit', 'commitTextSteps'].map((name) => {
  const match = source.match(new RegExp(`^function ${name}\\([^]*?^}`, 'm'));
  assert.ok(match, `missing editor function ${name}`);
  return match[0];
});
const noop = () => {};
const box = { getBoundingClientRect: () => ({ top: 0, bottom: 1, left: 0, right: 1 }) };
export const said = []; // the notes at the canvas's foot, each with its offer
let copies = 0; // a copy's id is its own, also from another editor
const deps = {
  ...phone, ...rows, followPairs, LAST_LINE, dupArea, pasteAreas, removedNote: { show: (text, offer) => said.push({ text, ...offer }) },
  closeFloating: noop, closeSectionPanel: noop, ruleForget: noop, renewIds: (b, id) => { b.id = `${id}-${++copies}`; },
  pushStep, keepLabel, labelOf, stepTimeAt, keepSel, holdSel, passSel, textStepSel, wasFinder,
  keyAreas, moveAcross, anyLocked, areaFrom, fieldsOf, lockStart,
  document: {}, window: {}, chrome: { contains: () => false }, sectionPanel: { hidden: true }, frame: box,
  blockEl: () => box, sectionEl: noop, feEl: () => ({ style: {} }), measure: noop, contentRows: () => 1, landingRow: () => 1,
  doc: { removeEventListener: noop }, win: { getSelection: () => ({}) }, txPreview: { end: noop },
  closeLinkPopover: noop, renderTextBar: noop, onTextSelection: noop, textHeight: () => 1,
  renderSectionDom: noop, renderAll: noop, refitUndone: noop, refitScrollingUndone: noop, scrollLines: noop,
  syncLayouts: noop, revealUndone: noop, redrawCodeModal: noop, updateUi: noop, note: noop, normalize: noop,
  leaveField: noop, backToField: noop, selectKept: noop, settleAccField: noop, rowKeys: { flush: noop },
  trash: { note: noop }, layerLabel: noop, folds: { open: noop }, sectionMix: noop, sectionEditable: () => true,
  keepDraft: noop, keepSteps: noop, keyFor: noop, page: '', savedJson: '', savedBaseline: null,
  ADD_TYPES: [['Text', 8, 2, () => ({ type: 'text', html: '<p></p>' })]], PHONE_ROWS: {}, NEW_ALIGN: {},
};
export const editor = new Function(...Object.keys(deps), `"use strict";
  return (model, bp = 'desktop') => {
    const undoStack = [], redoStack = [], textRises = new Map(), askedAbout = new Set();
    ${source.match(/^const mayRestack = .*$/m)[0]}
    let clip = []; const readClip = () => clip;
    let stepsMade = 0, undoRuns = 0, tick = 0, editing = null, sel, stored, unsettled, holdUndone, footAt = null, waveAlone = null;
    const Date = { now: () => ++tick }, keyLift = null, thickCustom = null, shapeUi = null;
    const layoutsSid = null, softening = false, parentStack = () => null;
    const S = sid => model.sections.find(s => s.id === sid) || model.footer?.find(s => s.id === sid), B = (sid, bid) => S(sid).blocks.find(b => b.id === bid);
    const select = pick => { sel = pick; }, selBlocks = () => [B(sel.sid, sel.bid)], lay = b => b.layout[bp];
    const openPositionBox = ({ fields, apply }) => apply({ ...fields, column: fields.column + 1 });
    ${functions.join('\n')}
    return { model: () => model, undoStack, redoStack, commit, undo, redo, select, openPosition, keyAcross, letPhoneFollow, replacePage, duplicateBlock, paste: (sid, blocks) => { clip = blocks; pasteBlocks(sid); },
      removeOne, addBlock, edit: ed => { editing = ed; finishTextEdit(); } };
  };
`)(...Object.values(deps));

const block = (id, row = 1) => ({
  id, type: 'text', html: `<p><strong>${id}</strong> and <em>again</em></p>`,
  layout: { desktop: { area: [row, 2, row + 2, 10], z: row }, mobile: { area: [row, 2, row + 2, 10], z: row } },
});
const section = (id, ...blocks) => ({ id, blocks, rows: { desktop: 12, mobile: 12 } });
const initial = () => ({ sections: [section('a', block('one'), block('two', 3)), section('b', block('three')), section('c', block('four'))] });
// Keep every occurrence. Comparing this sorted list also catches a duplicate replacing a missing block.
const contents = (sections) => sections.flatMap(s => s.blocks.map(b => [b.id, s.id, b.html])).sort();

function check(sequence) {
  const e = editor(initial()), snapshot = () => JSON.stringify(e.model()), states = [snapshot()];
  let target = 'one', added = 0;
  for (const command of sequence) {
    const { sections } = e.model(), want = contents(sections), order = sections.map(s => s.id);
    const from = sections.find(s => s.blocks.some(b => b.id === target)), b = from.blocks.find(b => b.id === target);
    const pick = { sid: from.id, bid: target }, before = snapshot(), row = want.find(([id]) => id === target);
    e.select(pick);
    if (command === 'within') {
      const column = b.layout.desktop.area[1];
      e.openPosition(from.id, [target]);
      assert.equal(b.layout.desktop.area[1], column + 1);
    } else if (command === 'across') {
      const i = sections.indexOf(from), dir = i === 2 ? -1 : 1;
      row[1] = order[i + dir];
      e.keyAcross(dir);
    } else if (command === 'up' || command === 'down') {
      const multi = bindSectionMulti({
        model: e.model, can: () => true, sectionEl: noop, card: noop, redraw: noop,
        change: (label, fn) => { fn(e.model()); e.commit(before, label); },
      });
      const [x, y] = command === 'up' ? order.slice(1) : order.slice(0, 2);
      multi.toggle(x); multi.toggle(y);
      assert.equal(multi.act(command, x), true);
      if (command === 'up') order.push(order.shift()); else order.unshift(order.pop());
    } else if (command === 'delete') {
      want.splice(want.indexOf(row), 1);
      removeSelection(pick, { snapshot, removeOne: e.removeOne, unselect: () => e.select(null), render: noop, commit: e.commit });
      target = want[0][0];
    } else if (command === 'insert') {
      target = `text-${++added}`;
      want.push([target, from.id, '<p></p>']);
      e.addBlock(from.id, 'Text');
      e.commit(before, 'Added Text');
    } else {
      assert.equal(command, 'edit');
      row[2] = b.html.replace('</p>', '!</p>');
      e.edit({ ...pick, before, marks: [], area: b.layout.desktop.area, ce: { innerHTML: row[2], contains: () => false } });
    }
    assert.deepEqual(e.model().sections.map(s => s.id), order);
    assert.deepEqual(contents(e.model().sections), want.sort());
    assert.equal(e.undoStack.length, states.length);
    assert.notEqual(snapshot(), before);
    states.push(snapshot());
  }
  for (let i = sequence.length - 1; i >= 0; i--) {
    e.undo();
    assert.equal(snapshot(), states[i], `undo to step ${i}`);
  }
  assert.equal(e.undoStack.length, 0);
  for (let i = 1; i < states.length; i++) {
    e.redo();
    assert.equal(snapshot(), states[i], `redo to step ${i}`);
  }
  assert.equal(e.redoStack.length, 0);
}

export default ({ errors }) => {
  const start = performance.now(), commands = ['within', 'across', 'up', 'down', 'delete', 'insert', 'edit'];
  let sequences = [[]], count = 0;
  for (let depth = 1; depth <= 3; depth++) {
    sequences = sequences.flatMap(prefix => commands.map(c => [...prefix, c]));
    for (const sequence of sequences) {
      try { check(sequence); } catch (err) { errors.push(`undo-move: ${sequence.join(' → ')}: ${err.stack}`); return; }
      count++;
      if (performance.now() - start > 3000) { errors.push(`undo-move: exceeded 3 s after ${count} histories`); return; }
    }
  }
  if (count !== 399) errors.push(`undo-move: reached ${count} histories, expected 399`);
};
