// Exercise the menu and its one commit in Node, with the canvas calls stubbed as in layers-picked-linear.mjs.
import { readFileSync } from 'node:fs';
import { placeAtCell } from '../../../app/src/dblclick-add.js';
import { demoModel } from '../../../app/src/demo.js';
import { wasFinder } from '../../../app/src/phone-rows-was.js';
import { textBarKeys } from '../../../app/src/text-bar-keys.js';
import { LAST_LINE } from '../../../app/src/render.js';
import { STANDINS } from '../../../app/src/block-kind.js';
import { contextMenuHtml } from '../../../app/src/menus.js';
import { followPairs } from '../../../app/src/phone-follow-pairs.js';
import * as rows from '../../../app/src/row-insert.js';
import * as phone from '../../../app/src/phone-order.js';
import { textBarPosition } from '../../../app/src/text-bar.js';
import { toolbarPosition } from '../../../app/src/toolbar.js';

const editor = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
const method = (name) => editor.match(new RegExp('^function ' + name + '\\([\\s\\S]*?^}', 'm'))[0];
const block = (id, desktop, mobile) => ({ id, layout: { desktop: { area: desktop, z: 1 }, mobile: { area: mobile, z: 1 } } });
const fixture = () => ({ id: 's', rows: { desktop: 6, mobile: 6 }, blocks: [
  block('title', [1, 2, 4, 15], [1, 2, 3, 10]), block('words', [4, 2, 7, 15], [3, 2, 7, 10]),
] });
const pick = (s, name, bid = null, cell = null) => {
  const noop = () => {}, steps = [];
  const deps = {
    ...phone, ...rows, LAST_LINE, placeAtCell, cell, landedPast: false, model: { sections: [s] }, S: () => s, B: (_, id) => s.blocks.find((b) => b.id === id),
    ADD_TYPES: [['Quote', ...STANDINS.Quote, () => ({ label: 'Quote' })], ['Image', 6, 6, () => ({ type: 'image' })]],
    PHONE_ROWS: {}, NEW_ALIGN: {}, landingRow: () => 1, bp: 'desktop', sel: bid && { sid: 's', bid },
    addOnly: { hides: noop }, recentBlocks: { add: noop }, addMenu: { dataset: {} }, closeAddMenu: noop,
    renderSectionDom: noop, frameToLanded: noop, refocusSelected: noop, commit: (before) => steps.push(before),
  };
  const run = new Function(...Object.keys(deps), method('addBlock') + '\n' + method('addPicked') + '\nreturn (type) => { addPicked(type, "s", cell); return B("s", sel.bid); }');
  return { added: run(...Object.values(deps))(name), steps };
};
const move = (s, b, bp, area) => {
  const was = structuredClone(s), deps = { ...phone, followPairs, bp };
  b.layout[bp].area = area;
  new Function(...Object.keys(deps), method('phoneFollowsMove') + '\nreturn phoneFollowsMove;')(...Object.values(deps))(s, was);
};
const order = (s) => phone.phoneOrder(s.blocks).map((b) => b.label || b.type || b.id).join();

// Exercise the same before/after comparison the editor runs at commit, including footer sections.
function followStep(model, before, bp, placed = null) {
  const deps = { ...phone, model, wasFinder, followPairs, bp, editing: null, softening: false, sectionEl: () => null };
  const run = new Function(...Object.keys(deps), method('followPhoneRows') + '\n' + method('phoneFollowsMove') + '\nreturn followPhoneRows;');
  run(...Object.values(deps))(before, placed);
}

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
  check(order(s) === 'title,Quote,words,image', 'phone stack after the two adds was ' + order(s));

  // A drag to a lower row in a column to the left used to float the quote above both text blocks.
  const moved = fixture();
  moved.blocks[0].layout.desktop.area = [1, 14, 4, 24];
  moved.blocks[1].layout.desktop.area = [4, 14, 7, 24];
  const q = pick(moved, 'Quote', 'title').added;
  move(moved, q, 'desktop', [14, 2, 20, 8]);
  check(order(moved) === 'title,words,Quote', 'phone should read top to bottom after a desktop move, got ' + order(moved));
  move(moved, q, 'desktop', [10, 2, 16, 8]);
  check(order(moved) === 'title,Quote,words', 'same-row ties should read left to right');
  const saved = fixture();
  move(saved, saved.blocks[0], 'desktop', [8, 2, 11, 15]);
  check(order(saved) === 'words,title', 'a saved section should follow a desktop reorder before any insert');
  const custom = fixture();
  move(custom, custom.blocks[0], 'mobile', [7, 2, 9, 10]);
  pick(custom, 'Quote', 'words');
  check(order(custom) === 'words,Quote,title' && !custom.phoneFollows, 'manual phone order must survive an insert');

  move(custom, custom.blocks[1], 'desktop', [16, 2, 19, 15]);
  check(order(custom) === 'words,Quote,title', 'desktop drags must leave a hand-arranged phone alone');
  phone.restackFromDesktop(custom);
  check(order(custom) === 'title,Quote,words' && custom.phoneFollows, 'Restack should resume desktop reading order');

  // Pages saved before phone moves had a flag. Infer from the old layout, before moving anything.
  const manual = fixture();
  manual.blocks[0].layout.mobile.area = [7, 2, 9, 10];
  const reopened = JSON.parse(JSON.stringify(manual));
  pick(reopened, 'Image');
  check(order(reopened) === 'words,title,image' && reopened.phoneFollows === false, 'a saved hand arrangement must survive an append');
  move(manual, manual.blocks[0], 'desktop', [9, 2, 12, 15]);
  move(manual, manual.blocks[0], 'desktop', [1, 2, 4, 15]);
  check(order(manual) === 'words,title', 'a temporary match on desktop must not erase a saved hand arrangement');

  const auto = fixture();
  auto.phoneFollows = true;
  auto.blocks[0] = block('title', [1, 14, 4, 24], [7, 2, 9, 10]);
  auto.blocks[1] = block('words', [4, 14, 7, 24], [9, 2, 13, 10]);
  auto.blocks.unshift(block('Quote', [1, 2, 7, 8], [1, 2, 7, 10]));
  move(auto, auto.blocks[0], 'desktop', [14, 2, 20, 8]);
  check(auto.phoneReadingOrder && order(auto) === 'title,words,Quote', 'old automatic sections must follow the new row order on a drag');

  const footer = fixture();
  footer.phoneFollows = true;
  const page = { sections: [], footer: [footer] }, savedPage = JSON.stringify(page);
  footer.blocks[0].layout.mobile.area = [7, 2, 9, 10];
  followStep(page, savedPage, 'mobile');
  pick(footer, 'Image');
  check(footer.phoneFollows === false && footer.phoneEdited && order(footer) === 'words,title,image', 'a hand move in the footer must survive the next insert');

  for (const section of demoModel().sections) {
    const original = structuredClone(section.blocks);
    const { added: appended, steps: history } = pick(section, 'Image');
    followStep({ sections: [section] }, history[0], 'desktop', section.id);
    const prior = section.blocks.filter((b) => b !== appended);
    check(JSON.stringify(prior) === JSON.stringify(original) && phone.phoneOrder(section.blocks).at(-1) === appended,
      'an append must keep every demo block in place in ' + section.id);
  }

  for (const follows of [true, false]) {
    const locked = fixture();
    locked.phoneFollows = follows;
    locked.blocks[1].locked = true;
    const fixed = JSON.stringify(locked.blocks[1]);
    const added = pick(locked, 'Quote', 'title').added;
    check(JSON.stringify(locked.blocks[1]) === fixed && ['desktop', 'mobile'].every((v) => added.layout[v].area[0] >= 7),
      'a locked paragraph must stay put and clear of the new quote on both widths, follows ' + follows);
  }

  const gap = fixture();
  gap.blocks.push({ ...block('fixed', [15, 2, 17, 15], [16, 2, 18, 10]), locked: true });
  const inGap = pick(gap, 'Quote', 'title').added;
  check(inGap.layout.desktop.area[0] === 4 && gap.blocks[2].layout.desktop.area[0] === 15,
    'use the room above a distant lock when the paragraph still fits there');

  const dropped = fixture();
  dropped.phoneFollows = true;
  dropped.blocks[1].locked = true;
  const fixed = JSON.stringify(dropped.blocks[1]);
  pick(dropped, 'Image', null, [1, 18]);
  check(JSON.stringify(dropped.blocks[1]) === fixed, 'an explicit desktop drop must leave a locked phone block alone');

  const columns = fixture();
  columns.blocks.unshift(block('tall', [1, 16, 10, 23], [8, 2, 17, 10]));
  columns.blocks[1].layout.desktop.area = [1, 23, 4, 26];
  columns.blocks[2].layout.desktop.area = [14, 2, 17, 15];
  const wide = pick(columns, 'Image', 'title').added;
  check(wide.layout.desktop.area.join() === '10,20,16,26' && columns.blocks[2].layout.desktop.area[0] === 16,
    'a wide insert must stay in the grid, clear an earlier column and consume the existing gap');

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
  checkToolbarScroll(check);

  const geo = JSON.parse(readFileSync(new URL('../../../parity/findings/TOOLBARGEO.json', import.meta.url)));
  for (const name of Object.keys(geo.cases)) {
    const { block: [left, top, , h], frameTop, bar: { box: [dx, dy] } } = geo[name];
    const canvas = { left: 0, top: frameTop, height: 945 - frameTop };
    const p = toolbarPosition(canvas, canvas, { left, top, bottom: top + h });
    check(Math.abs(p.left - left - dx) <= 1 && Math.abs(p.top - top - dy) <= 1, 'stored toolbar position for ' + name);
  }
};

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
