// A2: reversing only DOM order must fail, even when the blocks otherwise match a named w2 repeat.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compareRead } from './lib/neworder-compare.mjs';

const first = 'CAP-A2SHRINKWHY', repeat = 'CAP-A2SHRINKWHY2';
const reads = (file) => JSON.parse(readFileSync(new URL(`../parity/findings/${file}.json`, import.meta.url))).reads;
const original = reads(first), repeated = reads(repeat);

function checkOrder(file, label, expected, actual, known) {
  const blocks = actual.stack.map((b) => [b.desktop, b.phone, Number(b.z[0])]);
  const compare = (order) => compareRead(file, label, expected, order, actual.section.rows, []);
  const ordered = compare(blocks);
  const context = `${file} ${label}${known ? ' against repeat' : ''}`;
  assert.equal(ordered.same, !known, context);
  assert.equal(ordered.known, known, context);

  const reversed = compare(blocks.toReversed());
  assert.equal(reversed.same, false, `${context}: reversed DOM matched`);
  assert.equal(reversed.known, false, `${context}: reversed DOM accepted as a known miss`);
}

for (const [file, capture] of [[first, original], [repeat, repeated]]) {
  for (const [label, read] of Object.entries(capture)) checkOrder(file, label, read, read, false);
}
for (const label of ['w2 two-row Line above typed once', 'w2 two-row Line above typed twice']) {
  checkOrder(first, label, original[label], repeated[label], true);
}
console.log('neworder: reversed DOM rejected for both SHRINKWHY captures and both named w2 repeats');
