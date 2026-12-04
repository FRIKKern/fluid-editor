// scripts/cases/chrome/undo-history-names.mjs: the Undo history's names, marks and This block rules in plain Node
// (step-labels.js, history-marks.js, history-block.js), so they are not proven only through a browser. Titles read
// 'Undo <name>' or plain 'Undo'; the menu lists the nearest HISTORY_ROWS, an unnamed step as 'Edit'; at UNDO_LIMIT the
// oldest name drops with its step; a replaced step's name is not shown; a mark rides with its step; This block keeps
// only the steps made with that block selected.
import { nameSteps, stepNames, pushStep, labelOf, undoLabelAt, HISTORY_ROWS, UNDO_LIMIT } from '../../../app/src/step-labels.js';
import { markRows, setMark, isMarkKey } from '../../../app/src/history-marks.js';
import { stepsWith } from '../../../app/src/history-block.js';

export default async ({ errors }) => {
  const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`undo-history-names: ${what}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };
  const P = 'case:undo-history-names:'; // entries no other case pushes, so names kept by place elsewhere never match

  // Titles: the step on top by name, else bare 'Undo'; Redo disabled with nothing to redo.
  const undo = { title: '' }, redo = { title: '', disabled: false };
  const stack = [];
  pushStep(stack, `${P}a`, 'Moved t');
  nameSteps(undo, redo, stack, [], '');
  is('title of a named step', undo.title, 'Undo Moved t');
  is('Redo title with nothing to redo', redo.title, 'Redo');
  is('Redo disabled with nothing to redo', redo.disabled, true);
  stack.push(`${P}b`); // a step pushed by a path that names nothing
  nameSteps(undo, redo, stack, [], '');
  is('title of an unnamed step', undo.title, 'Undo');
  nameSteps(undo, redo, stack, [], 'Typing');
  is('title while a text edit is open', undo.title, 'Undo Typing');

  // The menu: at most HISTORY_ROWS rows, nearest first, an unnamed step as 'Edit'.
  is('HISTORY_ROWS', HISTORY_ROWS, 15);
  const twenty = [];
  for (let i = 0; i < 20; i++) {
    if (i % 5 === 4) twenty.push(`${P}t${i}`); else pushStep(twenty, `${P}t${i}`, `Step ${i}`);
  }
  const want = [];
  for (let i = 19; i >= 5; i--) want.push(i % 5 === 4 ? 'Edit' : `Step ${i}`);
  is('15 of 20 rows, nearest first', stepNames(twenty), want);

  // A step replaced in its place keeps no name.
  twenty[18] = `${P}other`;
  is('a replaced step has no name', undoLabelAt(twenty, 18), '');
  is('a replaced step lists as Edit', stepNames(twenty, 3), ['Edit', 'Edit', 'Step 17']);

  // UNDO_LIMIT: one push past it drops the oldest step and its name, and every name moves down with its step.
  is('UNDO_LIMIT', UNDO_LIMIT, 500);
  const full = [];
  for (let i = 0; i <= UNDO_LIMIT; i++) pushStep(full, `${P}f${i}`, `Full ${i}`);
  is('steps kept past the limit', full.length, UNDO_LIMIT);
  is('the oldest step left', full[0], `${P}f1`);
  is('the oldest name left', undoLabelAt(full, 0), 'Full 1');
  is('a middle name moved with its step', undoLabelAt(full, 249), 'Full 250');
  is('the newest name', labelOf('undo', full), `Full ${UNDO_LIMIT}`);
  is('the oldest rows', stepNames(full, UNDO_LIMIT).slice(-2), ['Full 2', 'Full 1']);

  // Marks: each on the page its step led to, so at(i) names step i's mark and the list reads nearest first.
  const pages = [0, 1, 2, 3].map((i) => `${P}page${i}`);
  setMark(pages[2], 'Before colour'); setMark(pages[3], 'Done');
  let m = markRows(pages.slice(0, 3), pages[3]);
  is('mark on each step', [0, 1, 2].map((i) => m.at(i)), ['', 'Before colour', 'Done']);
  is('marks nearest first', m.list, [['Done', 0], ['Before colour', 1]]);
  m = markRows(pages.slice(0, 2), pages[2]); // one Undo: the newest step went to Redo with its mark
  is('a mark rides with its step after Undo', [m.at(0), m.at(1)], ['', 'Before colour']);
  is('marks after Undo', m.list, [['Before colour', 0]]);
  is('no place out of the stack', m.at(5), '');

  // The mark key: Cmd+Alt+S or Ctrl+Alt+S, not with Shift (isMarkKey returns a truthy or falsy value).
  is('Cmd+Alt+S', !!isMarkKey({ metaKey: true, altKey: true, code: 'KeyS' }), true);
  is('Ctrl+Alt+S', !!isMarkKey({ ctrlKey: true, altKey: true, code: 'KeyS' }), true);
  is('Cmd+Alt+Shift+S', !!isMarkKey({ metaKey: true, altKey: true, shiftKey: true, code: 'KeyS' }), false);
  is('Cmd+S', !!isMarkKey({ metaKey: true, code: 'KeyS' }), false);

  // This block: the places whose selection before or after held the block, oldest first.
  const sel = (...ids) => ({ sid: 's1', ids });
  const sels = [
    { before: null, after: sel('b1') },
    { before: sel('b2'), after: sel('b2') },
    null,
    { before: sel('b2', 'b1'), after: null },
    { before: sel('b3'), after: sel('b3') },
  ];
  is('steps with b1', stepsWith(sels, 'b1'), [0, 3]);
  is('steps with b2', stepsWith(sels, 'b2'), [1, 3]);
  is('steps with a block never selected', stepsWith(sels, 'b9'), []);
  is('no kept selections', stepsWith(null, 'b1'), []);
};
