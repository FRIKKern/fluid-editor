// scripts/cases/chrome/block-revert-linear.mjs: Revert Block (block-revert.js) puts a removed block back in linear time.
// Its place, after the nearest block saved before it that is still in the section, was found with a findIndex over the
// section for each saved block walked back over: a section of 30,000 new blocks whose 30,000 saved ones were all removed
// took about 6 s. The place is the same as before.
import { revertBlock } from '../../../app/src/block-revert.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`block revert linear: ${what}`);
  const ids = (sections, sid = 's') => sections.find((s) => s.id === sid).blocks.map((b) => b.id).join(' ');
  const b = (id) => ({ id, type: 'text' });

  // A removed block goes after the nearest saved block before it that is still there, else first.
  for (const [what, now, was, bid, want] of [
    ['after its saved neighbour', ['a', 'c'], ['a', 'b', 'c'], 'b', 'a b c'],
    ['after the nearest kept one, past removed ones', ['c', 'a', 'x'], ['a', 'q', 'c', 'r', 'b'], 'b', 'c b a x'],
    ['first when none before it is left', ['x', 'y'], ['p', 'q', 'b'], 'b', 'b x y'],
    ['first when it was saved first', ['a'], ['b', 'a'], 'b', 'b a'],
    ['after the first of a doubled id', ['a', 'x', 'a'], ['a', 'b'], 'b', 'a b x a'],
    ['into an empty section', [], ['a', 'b'], 'b', 'b'],
  ]) {
    const got = ids(revertBlock([{ id: 's', blocks: now.map(b) }], [{ id: 's', blocks: was.map(b) }], 's', bid, 'desktop'));
    if (got !== want) say(`${what}: ${got}, want ${want}`);
  }
  // A block with no id follows a saved block with no id, as findIndex matched undefined with undefined.
  const noId = revertBlock([{ id: 's', blocks: [{ type: 'x' }, b('y')] }], [{ id: 's', blocks: [b('y'), { type: 'w' }, b('t')] }], 's', 't', 'desktop');
  if (JSON.stringify(noId[0].blocks) !== JSON.stringify([{ type: 'x' }, b('t'), b('y')])) say(`after a block with no id: ${JSON.stringify(noId[0].blocks)}`);

  const N = 30000;
  const saved = [{ id: 's', blocks: Array.from({ length: N }, (_, k) => b(`old${k}`)) }];
  for (const [what, now, wantAt] of [
    [`back first among ${N} new blocks after ${N} removed ones`, Array.from({ length: N }, (_, k) => b(`new${k}`)), 0],
    [`back after the first saved one, kept last of ${N}`, [...Array.from({ length: N - 1 }, (_, k) => b(`new${k}`)), b('old0')], N],
  ]) {
    const t = performance.now();
    const out = revertBlock([{ id: 's', blocks: now }], saved, 's', `old${N - 1}`, 'desktop');
    const ms = performance.now() - t;
    const list = out[0].blocks.map((x) => x.id), at = list.indexOf(`old${N - 1}`);
    if (at !== wantAt) say(`${what}: at ${at}, want ${wantAt}`);
    if (list.length !== N + 1 || list.filter((id) => id !== `old${N - 1}`).join() !== now.map((x) => x.id).join()) say(`${what}: the other blocks moved`);
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
  }
};
