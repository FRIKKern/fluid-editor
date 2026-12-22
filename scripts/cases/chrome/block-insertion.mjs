// Exercise the menu and its one commit in Node, with the canvas calls stubbed as in layers-picked-linear.mjs.
import { readFileSync } from 'node:fs';
import { placeAtCell } from '../../../app/src/dblclick-add.js';
import { demoModel } from '../../../app/src/demo.js';
import { textBarKeys } from '../../../app/src/text-bar-keys.js';
import { LAST_LINE } from '../../../app/src/render.js';
import { STANDINS } from '../../../app/src/block-kind.js';
import { contextMenuHtml } from '../../../app/src/menus.js';
import * as rows from '../../../app/src/row-insert.js';
import { followPairs } from '../../../app/src/phone-follow-pairs.js';
import * as phone from '../../../app/src/phone-order.js';
import * as textTools from '../../../app/src/text-bar.js';
import { toolbarPosition } from '../../../app/src/toolbar.js';

const { textBarPosition } = textTools;
const editor = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
const method = (name) => editor.match(new RegExp('^function ' + name + '\\([\\s\\S]*?^}', 'm'))[0];
const block = (id, desktop, mobile) => ({ id, layout: { desktop: { area: desktop, z: 1 }, mobile: { area: mobile, z: 1 } } });
export const fixture = () => ({ id: 's', rows: { desktop: 6, mobile: 6 }, blocks: [
  block('title', [1, 2, 4, 15], [1, 2, 3, 10]), block('words', [4, 2, 7, 15], [3, 2, 7, 10]),
] });
const followMove = (bp) => new Function('bp', 'sel', 'placing', 'followPairs', ...Object.keys(phone),
  method('phoneFollowsMove') + '\nreturn phoneFollowsMove;')(bp, null, { has: () => true }, followPairs, ...Object.values(phone));
export const pick = (s, name, bid = null, { bp: view = 'desktop', cell = null, box = null, path = 'menu', canvas = {} } = {}) => {
  const bp = view === 'phone' ? 'mobile' : view;
  const noop = () => {}, steps = [];
  let focused = 0, followed = 0;
  const deps = {
    ...phone, ...rows, LAST_LINE, placeAtCell, cell, box, path, lay: (b) => b.layout[bp], landedPast: false, model: { sections: [s] }, S: () => s, B: (_, id) => s.blocks.find((b) => b.id === id),
    sayHeld: noop, sayLocked: noop, document: {}, LOCK_NOTE: 'locked', placing: new WeakSet(), note: noop, updateUi: noop,
    ADD_TYPES: [['Text', 8, 2, () => ({ type: 'text' })], ['Line', 4, 1, () => ({ type: 'line' })],
      ['Quote', ...STANDINS.Quote, () => ({ label: 'Quote' })], ['Image', 6, 6, () => ({ type: 'image' })], ['Wide', 24, 3, () => ({ type: 'shape' })]],
    PHONE_ROWS: {}, NEW_ALIGN: {}, bp, sel: bid && { sid: 's', bid },
    sectionEl: noop, feEl: noop, blockEl: noop, ...canvas,
    addOnly: { hides: noop }, recentBlocks: { add: noop }, addMenu: { dataset: {} }, closeAddMenu: noop,
    renderSectionDom: noop, refocusSelected: (keep) => { if (keep) focused = steps.length; },
    commit: (before, label, force, base = before, placed = null) => {
      steps.push(before);
      // As in followPhoneRows, an explicit placement skips the follow bookkeeping.
      if (s.id !== placed) {
        followed++;
        const was = JSON.parse(base).sections[0];
        phone.settlePhone(s, was, bp);
        followMove(bp)(s, was);
      }
    },
  };
  const methods = ['growRows', 'landingRow', 'frameToLanded', 'addBlock', 'addInDropOrder', 'addPicked'].map(method).join('\n');
  const run = new Function(...Object.keys(deps), methods + `
    return (type) => {
      if (path === 'menu') addPicked(type, 's', cell, box);
      else {
        const before = JSON.stringify(model);
        if (path === 'files') sel = { sid: 's', bid: addInDropOrder('s', [type], [() => {}])[0] };
        else addBlock('s', type);
        if (path !== 'replay') commit(before, type);
      }
      return sel && B('s', sel.bid);
    };`);
  return { added: run(...Object.values(deps))(name), steps, focused, followed };
};

export default ({ errors }) => {
  const check = (ok, what) => { if (!ok) errors.push('Block insertion: ' + what); };
  check(contextMenuHtml({}).includes('data-cm="add-after"'), 'a selected block needs an insertion action');
  const s = fixture(), before = JSON.stringify({ sections: [s] });
  const { added: quote, steps } = pick(s, 'Quote', 'title');
  check(quote.layout.desktop.area.join() === '4,2,10,8' && s.blocks[1].layout.desktop.area.join() === '10,2,13,15'
    && s.rows.desktop === 12, 'Quote should open six rows between the title and paragraph');
  check(steps.length === 1 && steps[0] === before, 'insertion and reflow need one undo step');
  const { added: image } = pick(s, 'Image');
  check(image.layout.desktop.area.join() === '13,2,19,8' && s.rows.desktop === 18, 'Image without a selection should clear every block');
  check(!('phoneFollows' in s) && !('phoneReadingOrder' in s), 'inserting on a saved page must not opt into phone ordering');

  for (const section of demoModel().sections) {
    const original = section.blocks.map((b) => b.layout.desktop.area);
    const { added: appended } = pick(section, 'Image');
    check(original.every((a, i) => a === section.blocks[i].layout.desktop.area && a[2] <= appended.layout.desktop.area[0]),
      'append below every desktop block in ' + section.id);
  }

  for (const follows of [true, false]) {
    const locked = fixture();
    locked.phoneFollows = follows;
    locked.blocks[1].locked = true;
    const fixed = JSON.stringify(locked.blocks[1].layout.desktop);
    const added = pick(locked, 'Quote', 'title').added;
    check(JSON.stringify(locked.blocks[1].layout.desktop) === fixed && added.layout.desktop.area[0] >= 7,
      'a locked paragraph must stay put and clear of the new quote on desktop, follows ' + follows);
  }

  const gap = fixture();
  gap.blocks.push({ ...block('fixed', [15, 2, 17, 15], [16, 2, 18, 10]), locked: true });
  const inGap = pick(gap, 'Quote', 'title').added;
  check(inGap.layout.desktop.area[0] === 4 && gap.blocks[2].layout.desktop.area[0] === 15,
    'use the room above a distant lock when the paragraph still fits there');

  checkColumns(check);
  checkOverlays(check);
  checkFrameAfterInsert(check);
  checkInsertionLocks(check);
  checkPhoneSpace(check);

  const columns = fixture();
  columns.blocks.unshift(block('tall', [1, 16, 10, 23], [8, 2, 17, 10]));
  columns.blocks[1].layout.desktop.area = [1, 23, 4, 26];
  columns.blocks[2].layout.desktop.area = [14, 2, 17, 15];
  const wide = pick(columns, 'Image', 'title').added;
  check(wide.layout.desktop.area.join() === '10,20,16,26' && columns.blocks[2].layout.desktop.area[0] === 14,
    'a wide insert must stay in the grid, clear an earlier column and leave the other column still');

  const frame = { top: 90, left: 40, height: 500 }, stage = { top: 80, left: 20, height: 520 };
  const title = { top: 12, bottom: 86, left: 16 };
  const bar = toolbarPosition(frame, stage, title);
  check(bar.top >= 96 && bar.top + 42 <= 510, 'a selected title must clear the block toolbar');
  const above = textBarPosition({ ...title, top: 160, bottom: 244 }, frame, stage);
  check(above.top === 112, 'a clear title keeps its measured 58 px offset');
  const tall = { ...title, bottom: 560 }, line = { top: 18, bottom: 86 };
  const text = textBarPosition(tall, frame, stage, 44, 124, line);
  check(text.top >= 96 && text.top + 124 <= 510, 'an expanded text toolbar must clear the active line and draft notice');
  const low = textBarPosition(tall, frame, stage, 44, 124, { top: 370, bottom: 435 });
  check(low.top >= 44 && low.top + 124 <= 380, 'a low caret needs the expanded tools above it');
  const small = textBarPosition(tall, { ...frame, height: 220 }, stage, 44, 160, { top: 105, bottom: 147 });
  check(small.limit >= 44 && small.top >= 44 && small.top + small.limit <= 115,
    'when More cannot fit on either side, its rows should scroll clear of the caret');
  const side = toolbarPosition({ ...frame, right: 430 }, stage, { top: 488, bottom: 532 }, true);
  check(side.top + 42 <= 506 && side.top >= 450, 'the toolbar beside a phone must stop inside its lower edge');
  const short = { top: 0, left: 0, height: 170 };
  const notice = textBarPosition(tall, short, short, 70, 125, { top: 16, bottom: 37 });
  check(notice.top >= 70 && notice.top + (notice.limit || 125) <= 166 && notice.limit >= 44,
    'expanded tools must fit below the notice in a short stage');
  const tiny = { top: 0, left: 0, height: 98, width: 375 };
  const heading = textBarPosition(tall, tiny, tiny, 0, 44, { top: 0, bottom: 76 });
  check(heading.top >= 76 && heading.top + heading.limit <= 94, 'an actual tall heading in a short stage stays clear');
  checkToolbarScroll(check);
  checkAnchors(check);
  checkEmptyLine(check);
  checkParagraphEdge(check);

  const geo = JSON.parse(readFileSync(new URL('../../../parity/findings/TOOLBARGEO.json', import.meta.url)));
  for (const name of Object.keys(geo.cases)) {
    const { block: [left, top, , h], frameTop, bar: { box: [dx, dy] } } = geo[name];
    const canvas = { left: 0, top: frameTop, height: 945 - frameTop };
    const p = toolbarPosition(canvas, canvas, { left, top, bottom: top + h });
    check(Math.abs(p.left - left - dx) <= 1 && Math.abs(p.top - top - dy) <= 1, 'stored toolbar position for ' + name);
  }
};

// Run the same follow-up as a desktop edit. A nudge must not reveal a displacement
// that was already made while placing the new block on the other grid.
function checkPhoneSpace(check) {
  const follow = followMove('desktop');
  checkMainPhonePlacement(check, follow);
  // A fresh section follows the final desktop placement on this very edit.
  for (const type of ['Text', 'Line', 'Image']) for (const after of ['b', 'c', null]) {
    const section = { id: 's', phoneFollows: true, rows: { desktop: 9, mobile: 9 }, blocks: [
      block('a', [1, 2, 4, 8], [1, 2, 4, 10]), block('b', [4, 2, 7, 8], [4, 2, 7, 10]),
      block('c', [7, 2, 10, 8], [7, 2, 10, 10]),
    ] };
    const { added, focused, steps } = pick(section, type, after);
    const order = (view) => section.blocks.slice().sort((a, b) => a.layout[view].area[0] - b.layout[view].area[0])
      .map((b) => b === added ? '+' : b.id).join('');
    const label = type + ' after ' + (after || 'the end');
    check(order('desktop') === (after === 'b' ? 'ab+c' : 'abc+') && order('mobile') === order('desktop')
      && focused === 1 && steps.length === 1, 'both views place ' + label + ' in one edit');
    const was = structuredClone(section), a = section.blocks[0].layout.desktop.area;
    a[1]++; a[3]++;
    follow(section, was);
    const areas = (s) => s.blocks.map((b) => b.layout.mobile.area.join('/')).join(' ');
    check(areas(section) === areas(was) && section.rows.mobile === was.rows.mobile,
      'a later desktop nudge cannot change phone placement of ' + label);
  }
}

// More has three rows but room for only one. Keyboard focus must reveal the tool, leaving the page still.
function checkToolbarScroll(check) {
  const events = {}, doc = {}, row = { scrollTop: 0, clientHeight: 44, scrollHeight: 132, getBoundingClientRect: () => ({ top: 10, bottom: 54 }) };
  const tools = [0, 44, 88].map((offset) => ({
    parentElement: row, closest: (sel) => sel === '.tx-row' ? row : true,
    getClientRects: () => [1], getAttribute: () => null,
    getBoundingClientRect: () => ({ top: 14 + offset - row.scrollTop, bottom: 50 + offset - row.scrollTop }),
    focus: () => { doc.activeElement = tools[offset / 44]; events.focusin?.({ target: doc.activeElement }); },
  }));
  const bar = { ownerDocument: doc, querySelectorAll: () => tools, addEventListener: (key, fn) => { events[key] = fn; } };
  const observer = globalThis.MutationObserver;
  try {
    globalThis.MutationObserver = class { observe() {} };
    textBarKeys({ bar }).open();
    const key = (k) => events.keydown({ key: k, target: doc.activeElement, preventDefault() {}, stopPropagation() {} });
    key('End');
    check(doc.activeElement === tools[2] && tools[2].getBoundingClientRect().bottom <= 54, 'End must scroll the last tool into view');
    key('Home');
    check(doc.activeElement === tools[0] && tools[0].getBoundingClientRect().top >= 10, 'Home must reveal the first tool again');
  } finally {
    if (observer === undefined) delete globalThis.MutationObserver; else globalThis.MutationObserver = observer;
  }
}

function checkInsertionLocks(check) {
  for (const how of ['section', 'stack', 'outer stack']) {
    const s = fixture();
    if (how === 'section') s.locked = true;
    else Object.assign(s.blocks[0], { type: 'stack', locked: true, children: [{ id: 'child' }] });
    if (how === 'outer stack') s.blocks[0].children = [{ id: 'inner', children: [{ id: 'child' }] }];
    const before = JSON.stringify(s);
    const { steps } = pick(s, 'Quote', how === 'section' ? 'title' : 'child');
    check(!steps.length && JSON.stringify(s) === before, 'Add Block After must respect a locked ' + how + ' without a step or a layout flag');
  }
  check(/data-cm="add-after"[^>]* disabled/.test(contextMenuHtml({ canAddAfter: false })), 'a locked parent disables Add Block After');
}

// Expand away from the writing. More stays on the row nearest the text so a second
// press at the same point closes it (text-bar-phone.mjs, 390 and 375 px).
function checkAnchors(check) {
  const box = (r) => ({ getBoundingClientRect: () => r });
  const block = { top: 0, bottom: 0, left: 12 }, row = { style: {}, scrollHeight: 44 };
  const stage = { top: 55, left: 0, height: 789 }, el = box(block);
  const textBar = { style: {}, querySelector: () => row };
  const deps = { ...textTools, frame: box(stage), stage: box(stage), editing: { bid: 'b', ce: el }, blockEl: () => el, textBar, textBarPosition,
    win: { getSelection: () => null }, noticeClear: () => -Infinity };
  const place = new Function(...Object.keys(deps), method('placeTextBar') + '\nreturn placeTextBar;')(...Object.values(deps));
  const button = (height) => {
    row.scrollHeight = height;
    place();
    const visible = parseFloat(row.style.maxHeight) || height;
    const offset = row.style.flexWrap === 'wrap-reverse' ? visible - 44 : 0;
    return stage.top + parseFloat(textBar.style.top) + offset + 4;
  };
  for (const [w, h, top] of [[390, 844, 366.9], [375, 667, 279.3], [390, 844, 8], [390, 844, 90], [375, 667, 90]]) {
    Object.assign(stage, { width: w, height: h - stage.top });
    Object.assign(block, { top, bottom: top + 55 });
    const closed = button(44), open = button(125);
    const y = parseFloat(textBar.style.top);
    check(Math.abs(open - closed) < 0.01 && (y + 125 <= top || y >= block.bottom),
      'More should open clear of the text and stay under the pointer at ' + w + ' by ' + h + ', top ' + top);
  }

  Object.assign(stage, { width: 390, height: 180 });
  Object.assign(block, { top: 108, bottom: 163 });
  check(Math.abs(button(44) - button(125)) < 0.01 && parseFloat(row.style.maxHeight) < 125,
    'a clipped More opening upward must keep its first row anchored');

  Object.assign(stage, { width: 390, height: 789 });
  const { reads } = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-TBTOP.json', import.meta.url)));
  const toolbar = { ...box({ left: 0, right: 190 }), style: {}, querySelector: () => null };
  const tools = { frame: box(stage), stage: box(stage), toolbar, bp: 'desktop', toolbarPosition,
    toolbarLeft: (x) => x, document: { querySelector: () => null }, avoidSectionButtons() {} };
  const draw = new Function(...Object.keys(tools), method('positionBlockToolbar') + '\nreturn positionBlockToolbar;')(...Object.values(tools));
  for (let gap = 0; gap <= 80; gap += 10) {
    const edit = reads['gap ' + gap].controls.find((c) => c.label === 'Edit');
    const r = { top: gap, bottom: gap + 180, left: 30 };
    draw(r, false, 'line');
    check(stage.top + parseFloat(toolbar.style.top) + 3 === edit.box[1], 'Line should keep its CAP-TBTOP stop at gap ' + gap);
    draw(r, false, 'text');
    const y = parseFloat(toolbar.style.top);
    check(y + 42 <= gap || y >= r.bottom, 'Text must still clear its toolbar at gap ' + gap);
  }
}

function checkColumns(check) {
  const first = demoModel().sections[0];
  first.id = 's';
  const area = (b) => b.layout.desktop.area;
  const before = first.blocks.map(area);
  const selected = first.blocks.find((b) => area(b).join() === '2,18,12,25');
  const { added, steps, focused } = pick(first, 'Image', selected.id);
  check(area(added).join() === '15,18,21,24' && before.every((a, i) => a === area(first.blocks[i])),
    'demo Image clears the overlapping right pictures while the entire left column stays put');
  check(steps.length === 1 && focused === 1 && added === first.blocks.at(-1), 'focus the new Image after its single commit');

  const s = fixture();
  s.blocks[1].layout.desktop.area = [5, 2, 8, 11];
  s.blocks.push(block('next', [10, 7, 13, 12], [8, 2, 10, 10]),
    block('gap', [19, 3, 22, 11], [11, 2, 13, 10]), block('beside', [4, 14, 9, 20], [14, 2, 16, 10]));
  // An Image is six columns wide. Moving the paragraph carries the next block through only the remaining gap.
  const image = pick(s, 'Image', 'title').added;
  check(area(image).join() === '4,2,10,8' && s.blocks.slice(1, 5).map((b) => area(b)[0]).join() === '10,13,19,4',
    'use each gap, propagate real collisions and stop before an untouched row or column');
  const lock = fixture();
  lock.blocks.push({ ...block('locked', [9, 11, 12, 15], [9, 2, 12, 10]), locked: true });
  const beside = pick(lock, 'Quote', 'title').added;
  check(area(beside)[0] === 7 && area(lock.blocks[1])[0] === 4 && area(lock.blocks[2])[0] === 9,
    'a lock in a neighbour stops the paragraph without blocking free space alongside it');
}

function checkFrameAfterInsert(check) {
  const calls = [], win = { innerHeight: 600, scrollBy: ({ top }) => calls.push(top) };
  const blockEl = () => ({ getBoundingClientRect: () => ({ top: 500, bottom: 550, height: 50 }) });
  const frame = new Function('win', 'blockEl', 'let landedPast = true;\n' + method('frameToLanded') + '\nreturn frameToLanded;')(win, blockEl);
  frame('image', true);
  frame('later-panel-click');
  check(calls.join() === '412', 'an ordinary insert consumes the pending landing scroll before a later panel click');
}

function checkEmptyLine(check) {
  const box = (r) => ({ getBoundingClientRect: () => r });
  const row = { style: {}, scrollHeight: 44 }, textBar = { style: {}, querySelector: () => row };
  const stage = { top: 55, left: 0 }, block = { left: 10 }, line = { height: 24 };
  const paragraph = { ...box(line), nodeType: 1, nodeName: 'P', childNodes: [], closest: () => paragraph };
  const selection = { rangeCount: 1, isCollapsed: true, focusNode: paragraph, focusOffset: 0,
    getRangeAt: () => box({ top: 0, bottom: 0, height: 0 }) };
  const ce = { ...box(block), contains: () => true };
  const deps = { ...textTools, frame: box(stage), stage: box(stage), editing: { bid: 'b', ce }, blockEl: () => ce,
    textBar, win: { getSelection: () => selection }, noticeClear: () => -Infinity };
  const place = new Function(...Object.keys(deps), method('placeTextBar') + '\nreturn placeTextBar;')(...Object.values(deps));
  for (const [width, height, top] of [[390, 844, 20], [390, 844, 40], [1440, 900, 38]]) {
    Object.assign(stage, { width, height: height - stage.top });
    Object.assign(block, { top, bottom: height + 300 });
    for (const y of [top + 6, height - 120]) {
      Object.assign(line, { top: y, bottom: y + line.height });
      place();
      const bar = parseFloat(textBar.style.top);
      check(!row.style.maxHeight && bar >= 4 && bar + 44 <= stage.height - 4 && (bar + 44 <= y || bar >= line.bottom),
        'zero-height range after Enter should use the empty paragraph at ' + width + ', top ' + top + ', caret ' + y);
    }
    // A line break inside a tall paragraph has a smaller box than its parent.
    Object.assign(line, { top, bottom: block.bottom, height: block.bottom - top });
    paragraph.childNodes = [{ ...box({ top, bottom: top + 24, height: 24 }), nodeName: 'BR' }];
    place();
    check(!row.style.maxHeight && parseFloat(textBar.style.top) >= top + 24,
      'the empty break should take precedence over a paragraph spanning the screen');
    paragraph.childNodes = [];
    line.height = 24;
    const unknown = textBarPosition(block, stage, stage, 0, 44, null);
    check(!unknown.limit && unknown.top >= 4 && unknown.top + 44 <= stage.height - 4,
      'a missing line rectangle must not clip closed tools at ' + width + ', top ' + top);
  }
}

// startTextEdit collapses a range at the last paragraph's child boundary.
// A single paragraph can span several screens while its collapsed range has no box.
function checkParagraphEdge(check) {
  const text = { nodeType: 3, nodeName: '#text', childNodes: [] };
  const root = { contains: () => true, ownerDocument: { defaultView: { getComputedStyle: () => ({ lineHeight: '30px' }) } } };
  const empty = { getBoundingClientRect: () => ({ height: 0 }) };
  const span = [];
  root.ownerDocument.createRange = () => ({
    setStart: (_, i) => span.push(i), setEnd: (_, i) => span.push(i),
    getBoundingClientRect: () => ({ top: 190, bottom: 218, height: 28 }),
  });
  const para = { nodeType: 1, childNodes: [{ ...text, length: 256 }], closest: () => null };
  const at = textTools.textCaretLine(root, { rangeCount: 1, isCollapsed: true, focusNode: para, focusOffset: 1, getRangeAt: () => empty });
  check(span.join() === '255,256' && at.top === 190 && at.bottom === 218, 'measure the final character when the range has no rectangle');
  for (const [width, height] of [[390, 789], [375, 612], [1440, 845]]) {
    const stage = { left: 0, top: 55, width, height };
    for (const top of [5, 20, 30, height - 25 - 1800]) {
      const block = { left: 10, top, bottom: top + 1800, height: 1800 };
      const p = { nodeType: 1, childNodes: [text], closest: () => p, getBoundingClientRect: () => block };
      const label = width + ' at ' + top;
      for (const offset of [0, 1]) {
        const line = textTools.textCaretLine(root, { rangeCount: 1, isCollapsed: true, focusNode: p, focusOffset: offset, getRangeAt: () => empty });
        const y = offset ? block.bottom - 30 : block.top;
        check(line?.top === y && line.bottom === y + 30, 'measure just the boundary line ' + offset + ' on ' + label);
        const bar = textBarPosition(block, stage, stage, 0, 44, line);
        check(!bar.limit && bar.top >= 4 && bar.top + 44 <= height - 4 && (bar.top + 44 <= y || bar.top >= y + 30),
          'bar clears the first or last line on ' + label);
      }
      const fallback = textBarPosition(block, stage, stage, 0, 44, block);
      check(!fallback.limit, 'a paragraph-sized fallback cannot squeeze the primary tools on ' + label);
    }
  }
}

// Main (4853c9a) follows the desktop area at insertion time. A cell drop
// changes that area later. Compare by block, before DOM sorting.
function checkMainPhonePlacement(check, follow) {
  const section = (lock) => {
    const blocks = ['a', 'b', 'c'].map((id, i) => block(id, [1 + 3 * i, 2, 4 + 3 * i, 8], [1 + 3 * i, 2, 4 + 3 * i, 10]));
    if (lock) blocks.find((b) => b.id === lock).locked = true;
    return { id: 's', phoneFollows: true, rows: { desktop: 18, mobile: 9 }, blocks };
  };
  const areas = (s) => s.blocks.map((b) => b.layout.mobile.area.join('/')).join(' ');
  const first = '7/2/10/10 10/2/13/10 13/2/16/10 1/2/7/10';
  const afterA = '1/2/4/10 10/2/13/10 13/2/16/10 4/2/10/10';
  const afterB = '1/2/4/10 4/2/7/10 13/2/16/10 7/2/13/10';
  const last = '1/2/4/10 4/2/7/10 7/2/10/10 10/2/16/10';

  // Moving a below c on desktop puts b first on the phone, despite b's lock.
  const drag = section('b'), before = structuredClone(drag);
  drag.blocks[0].layout.desktop.area = [10, 2, 13, 8];
  follow(drag, before);
  check(areas(drag) === '7/2/10/10 1/2/4/10 4/2/7/10' && drag.rows.mobile === 9,
    'a desktop drag with b locked must leave no leading phone gap or extra rows');

  for (const lock of ['a', 'b', 'c']) {
    for (const after of ['a', 'b', 'c', null, 'columns']) {
      const s = section(lock), held = s.blocks.find((b) => b.locked);
      if (after === 'columns') s.blocks[2].layout.desktop.area = [1, 15, 4, 21];
      const fixed = held.layout.desktop.area.join(), label = 'Image after ' + after + ' with ' + lock + ' locked';
      const edit = s.blocks.find((b) => !b.locked);
      Object.assign(edit, { type: 'text', html: '<p>a</p>' });
      const { followed } = pick(s, 'Image', after === 'columns' ? 'a' : after);
      // These are main's stacks for the resulting desktop rectangles. The
      // right column follows all left-column blocks, even when it starts higher.
      const expected = {
        a: { a: afterA, b: afterB, c: last }, b: { a: afterB, b: afterB, c: last },
        columns: { a: afterA, b: afterB, c: afterA },
      }[after]?.[lock] ?? last;
      check(followed === 1 && areas(s) === expected && s.rows.mobile === 15 && s.phoneFollows && held.layout.desktop.area.join() === fixed,
        label + ' uses the main phone stack and ordinary commit');
      const was = structuredClone(s);
      edit.html = '<p>ab</p>';
      follow(s, was);
      check(areas(s) === areas(was) && s.rows.mobile === was.rows.mobile, label + ' should be settled before typing');
      const typed = structuredClone(s);
      edit.layout.desktop.area[3]++;
      follow(s, typed);
      check(areas(s) === areas(was) && s.rows.mobile === was.rows.mobile, label + ' should be settled before a desktop resize');
    }
    const drop = section(lock), drawn = section(lock);
    pick(drop, 'Image', null, { cell: [10, 2] });
    pick(drawn, 'Image', null, { box: [10, 2, 16, 8] });
    check(areas(drop) === first && areas(drawn) === last,
      'main follows a drawn box but keeps the landing stack on a cell drop, lock ' + lock);
  }

  for (const lock of [null, 'a', 'b', 'c']) for (const after of ['a', 'b', 'c', null]) {
    const s = section(lock), label = 'phone Image after ' + after + ', lock ' + lock;
    const { added, steps, focused, followed } = pick(s, 'Image', after, { bp: 'phone' });
    check(followed === 1 && areas(s) === first && s.rows.mobile === 15 && s.phoneEdited && s.phoneFollows === false && s.phoneStop === 'move',
      label + ' must record the moved phone rows as on main');
    check(added.layout.desktop.area.join() === '1,2,7,8', label + ' keeps the default desktop landing on a phone edit');
    const was = structuredClone(s);
    added.layout.desktop.area[3]++;
    follow(s, was);
    check(areas(s) === first && s.rows.mobile === 15 && steps.length === 1 && focused === 1,
      label + ' must keep focus, one undo step and the same rows after the next desktop resize');
  }
}

function checkOverlays(check) {
  const area = (b) => b.layout.desktop.area;
  for (const locked of [false, true]) {
    const s = fixture();
    s.blocks[0].layout.desktop.area = [1, 2, 5, 12];
    s.blocks[1].layout.desktop.area = [5, 2, 15, 8];
    s.blocks.push(block('caption', [13, 2, 15, 9], [7, 2, 9, 10]),
      { ...block('badge', [14, 8, 16, 10], [9, 2, 11, 10]), locked });
    const { added } = pick(s, 'Image', 'title');
    check(area(added)[0] === (locked ? 15 : 5) && s.blocks.slice(1, 4).map((b) => area(b)[0]).join() === (locked ? '5,13,14' : '11,19,20'),
      'the picture, caption and badge must move as one, badge locked ' + locked);
  }
  // The bridge is outside the new block's columns. Pulling its foot down
  // would pull its top into the new block from above.
  const linked = fixture();
  linked.blocks[0].layout.desktop.area = [1, 2, 5, 6];
  linked.blocks[1].layout.desktop.area = [2, 7, 5, 12];
  linked.blocks.push(block('bridge', [4, 10, 9, 12], [7, 2, 10, 10]), block('foot', [7, 7, 10, 12], [10, 2, 12, 10]));
  const image = pick(linked, 'Image', 'title').added;
  check(area(image)[0] === 10 && area(linked.blocks[1])[0] === 2, 'clear both ends of a connected overlay across the insertion line');
  let pairs = 0, preserved = 0;
  for (const section of demoModel().sections) for (const selected of section.blocks) for (const type of ['Image', 'Text', 'Wide']) {
    const s = structuredClone(section);
    s.id = 's';
    const before = s.blocks.map((b) => [...area(b)]);
    pick(s, type, selected.id);
    for (const [i, a] of before.entries()) for (let j = 0; j < i; j++) {
      const b = before[j];
      if (s.blocks[i].layout.desktop.hidden || s.blocks[j].layout.desktop.hidden) continue;
      if (a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3]) continue;
      pairs++;
      if (area(s.blocks[i])[0] - area(s.blocks[j])[0] === a[0] - b[0]) preserved++;
    }
  }
  check(pairs > 0 && pairs === preserved, 'demo overlap pairs preserved ' + preserved + '/' + pairs);
}
