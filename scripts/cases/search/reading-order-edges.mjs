import { jumps, matchLayout, moveRead } from '../../../app/src/reading-order.js';

export default ({ query }) => {
  const block = (id, area, hidden) => ({ id, layout: { desktop: { area, hidden } } });
  const ids = (blocks) => blocks.map((b) => b.id).join();
  const view = 'desktop';
  const right = block('right', [2, 4, 6, 8]), left = block('left', [2, 2, 5, 7]);
  const tied = block('tied', [2, 2, 4, 6]), higher = block('higher', [-2, 5, 3, 8]);
  const hidden = block('hidden', [1, 1, 2, 2], true);
  const blocks = [right, hidden, left, tied, higher];
  query(ids(matchLayout(blocks, view)) === 'higher,hidden,left,tied,right', 'overlapping blocks sort by top then left, with exact ties in section order');
  query(jumps(blocks, view).map(({ n, jump }) => `${n}:${jump}`).join() === '1:false,2:true,3:true,4:true', 'jumps use each shown block’s reading number and layout rank');
  query(ids(moveRead(blocks, view, 'right', 1)) === 'left,hidden,right,tied,higher', 'moving by one shown place keeps hidden blocks in their slots');

  const broken = [block('bad-row', [NaN, 2, 4, 8]), block('bad-col', [1, Infinity, 4, 8]), block('bad-end', [1, 3, -Infinity, 8])];
  const mixed = [right, ...broken, higher];
  query(ids(jumps(mixed, view)) === 'right,higher', 'coordinates must be finite for a block to get a reading number');
  query(ids(matchLayout(mixed, view)) === 'higher,bad-row,bad-col,bad-end,right', 'blocks with invalid coordinates keep their slots');

  query(jumps([], view).length === 0 && matchLayout([], view).length === 0, 'an empty section has no reading order');
  try { query(matchLayout(undefined, view).length === 0, 'a section with no blocks array matches as empty'); }
  catch { query(false, 'a section with no blocks array matches as empty'); }
  query(jumps([left], view)[0]?.n === 1 && !jumps([left], view)[0]?.jump, 'the only block reads first without a jump');
  query(moveRead([left], view, 'left', -1) === null && moveRead([left], view, 'left', 1) === null, 'the only block cannot move');
  query(moveRead([left, right], view, 'left', 0.5) === null, 'a fractional move cannot corrupt the section');
};
