// Gate B, QUALITY.md: every box within 1 px. Change one measured coordinate at a time.
// These are synthetic measurements. Browser CI covers collection and the CSS swap itself.
import assert from 'node:assert/strict';
import { scoreBoxes } from './box-score.mjs';

const oracle = { boxes: { title: [10, 20, 30, 40] } };
const score = (title, listed = new Set()) => scoreBoxes(oracle, { boxes: { title } }, null, 1, listed);
assert.deepEqual(score([10, 20, 30, 40]), { n: 1, fails: [], kept: [] });
for (const delta of [-2, 2]) {
  for (let i = 0; i < 4; i++) {
    const box = [10, 20, 30, 40];
    box[i] += delta;
    const diff = { block: 'title', oracle: [10, 20, 30, 40], ours: box };
    assert.deepEqual(score(box), { n: 1, fails: [diff], kept: [] });
    // Named decisions can move blocks vertically only. They never count as verified matches.
    const vertical = i === 1 || i === 3;
    assert.deepEqual(score(box, new Set(['title'])), {
      n: 1, fails: vertical ? [] : [diff], kept: vertical ? [diff] : [],
    });
  }
}

// Identical boxes are insufficient if --swap never replaced a section.
const swap = swapped => scoreBoxes(oracle, { boxes: { title: [10, 20, 30, 40] }, swapped }, {}, 1, new Set());
assert.deepEqual(swap(1), { n: 1, fails: [], kept: [] });
assert.deepEqual(swap(0).fails, [{ block: '(none)', reason: 'no section swapped' }]);
