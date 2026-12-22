// U5. Main (4853c9a) picks the phone slot at the default landing cell. On a saved phone arranged by hand (these two
// columns) a desktop insert goes below every block and moves none (A2, ours).
// Compare complete areas, row count and follow state before any DOM sorting.
import { fixture, pick } from './block-insertion.mjs';

export default ({ errors }) => {
  const check = (ok, label) => { if (!ok) errors.push('Phone insertion differs from main: ' + label); };
  const areas = (s) => s.blocks.map((b) => b.layout.mobile.area.join('/')).join(' ');
  const inputs = [
    ['menu', 'title', {}], ['append', null, {}], ['cell', null, { cell: [8, 12] }],
    ['box', null, { box: [8, 12, 14, 18] }], ['files', null, { path: 'files' }],
    // A plain drop and a paste share addBlock and a normal commit. Replay can skip that commit.
    ['drop/paste', null, { path: 'direct' }], ['replay', null, { path: 'replay' }],
    ['phone', 'title', { bp: 'phone' }],
  ];
  for (const stop of [null, 'move', 'overlap']) for (const lock of [null, 'title', 'words']) {
    for (const [action, selected, options] of inputs) {
      const s = fixture(), [title, words] = s.blocks;
      if (stop) Object.assign(s, { phoneFollows: false, phoneStop: stop });
      if (lock) s.blocks.find((b) => b.id === lock).locked = true;
      title.layout.mobile.area = [1, 2, 4, 6];
      words.layout.mobile.area = [1, stop === 'overlap' ? 5 : 6, 4, 10];
      const { followed } = pick(s, 'Image', selected, options);
      // A 6 x 6 Image fits neither desktop block. A stopped overlap puts
      // it last. Otherwise it follows the title and shifts the second column.
      const expected = !stop && action !== 'phone' ? '1/2/4/6 1/6/4/10 4/2/10/10' : stop === 'overlap' ? '1/2/4/6 1/5/4/10 4/2/10/10' : '1/2/4/6 7/6/10/10 4/2/10/10';
      const label = action + ', ' + (stop || 'saved') + ', lock ' + lock;
      check(areas(s) === expected && s.rows.mobile === 9, label + ' areas and rows');
      check(s.phoneFollows === (stop ? false : undefined) && s.phoneStop === (stop || undefined)
        && !!s.phoneEdited === (action === 'phone' && stop === 'move'), label + ' follow flags');
      check(followed === (action === 'replay' ? 0 : 1), label + ' ordinary commit');
    }
  }

  // On a phone a drawn box restores all old areas before committing. With
  // no move or overlap, the section still follows its desktop on the next edit.
  const drawn = fixture();
  drawn.phoneFollows = true;
  drawn.blocks[0].locked = true;
  pick(drawn, 'Image', null, { bp: 'phone', box: [8, 3, 12, 9] });
  check(areas(drawn) === '1/2/3/10 3/2/7/10 8/3/12/9' && drawn.rows.mobile === 11
    && drawn.phoneFollows && !drawn.phoneEdited && !drawn.phoneStop, 'drawn phone box with an existing lock');
};
