// Hand-written snapshots and frame distributions exercise the four scorecard decisions (#1932).
// No browser input, timing capture or editor history is simulated here. Recorded traces are checked separately.
import assert from 'node:assert/strict';
import { keyPath, scoreFeel, scoreKeys, scoreUndo } from './feel-laws.mjs';

const position = (area) => ({ rows: 4, blocks: { title: { area, z: 1 } } });
const start = () => position([1, 1, 2, 3]);
const end = () => position([1, 2, 2, 4]);
const trace = { id: 'move', before: start(), after: end(), undo: { afterUndo: start() } };
const move = keyPath([1, 1, 2, 3], [1, 2, 2, 4]);
const changed = 'title: area want 1/2/2/4, got 1/1/2/3';

const undo = scoreUndo(trace, 1, start(), end());
assert.deepEqual(undo, { trace: 'move', pass: true, why: [] });
for (const steps of [0, 2]) {
  assert.deepEqual(scoreUndo(trace, steps, start(), end()),
    { trace: 'move', pass: false, why: [steps + ' undo steps'] });
}
const missedUndo = scoreUndo(trace, 1, end(), end());
assert.deepEqual(missedUndo, { trace: 'move', pass: false, why: ['undo: title: area want 1/1/2/3, got 1/2/2/4'] });
assert.deepEqual(scoreUndo(trace, 1, start(), start()), { trace: 'move', pass: false, why: ['redo: ' + changed] });

const keys = scoreKeys(trace, move, end());
assert.deepEqual(keys, { trace: 'move', keys: 'ArrowRight', pass: true, why: [] });
const missedKey = scoreKeys({ ...trace, id: 'second' }, move, start());
assert.deepEqual(missedKey, { trace: 'second', keys: 'ArrowRight', pass: false, why: [changed] });

// 97 single misses and three doubles put p95 at 1 and p99 at 2, away from any rank ties.
const limit = [2, 2, 2, ...Array(97).fill(1)];
const quick = Array(60).fill(0);
const score = (patch) => scoreFeel({
  undo: [undo], keys: [keys], trivial: [], drag: limit, typing: quick, held: true,
  blockCount: 224, commit: 'fixture', ...patch,
});

function expect(patch, failures) {
  const card = score(patch);
  assert.deepEqual(card.map(r => r.law), ['UNDO-1', 'KEY-1', 'LAT-1', 'LAT-2']);
  assert.deepEqual(card.filter(r => !r.pass).map(r => r.law), failures);
  return card;
}

const clean = expect({}, []);
assert.deepEqual(clean.map(r => r.n), [1, 1, 100, 60]);
assert.deepEqual(clean.map(r => r.value), ['1/1', '1/1', { p95: 1, p99: 2 }, { p95: 0, p99: 0 }]);
assert.deepEqual(expect({ undo: [missedUndo] }, ['UNDO-1'])[0].failures, [missedUndo]);
assert.deepEqual(expect({ keys: [keys, missedKey] }, ['KEY-1'])[1].failures, [missedKey]);
expect({ keys: [] }, ['KEY-1']);
expect({ held: false }, ['LAT-1', 'LAT-2']);

for (const [source, law, index] of [['drag', 'LAT-1', 2], ['typing', 'LAT-2', 3]]) {
  const row = expect({ [source]: limit }, [])[index];
  assert.deepEqual(row.threshold, { p95: 1, p99: 2 });
  assert.deepEqual(row.value, { p95: 1, p99: 2 });
  expect({ [source]: [] }, [law]);
  const slow = expect({ [source]: Array(100).fill(2) }, [law]);
  assert.deepEqual(slow[index].value, { p95: 2, p99: 2 });
  const tail = expect({ [source]: [3, 3, 3, ...Array(97).fill(0)] }, [law]);
  assert.deepEqual(tail[index].value, { p95: 0, p99: 3 });
}
