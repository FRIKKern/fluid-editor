// The corpus rebuilds record several gestures between reads. Given the captured areas
// in the preceding page order, check the new order alone, independently of drag timing.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resizedAhead } from '../../app/src/phone-order.js';

export function checkPhoneOrder() {
  for (const file of ['CAP-A2CORPUS1STEPS', 'CAP-A2CORPUS2']) {
    const { reads } = JSON.parse(readFileSync(new URL(`../../parity/findings/${file}.json`, import.meta.url)));
    let previous, checked = 0;
    for (const [name, { stack }] of Object.entries(reads)) {
      const blocks = stack.map(({ id, phone, z }) => ({ id, layout: { mobile: { area: phone.split('/').map(Number), z: Number(z[1]) } } }));
      // s0 starts each build, s7/p7 switches back to desktop.
      if (/^[sp][1-6] /.test(name)) {
        const edited = previous.map((old) => blocks.find((b) => b.id === old.id));
        const order = resizedAhead(edited, previous);
        assert.deepEqual(order?.map((b) => b.id), blocks.map((b) => b.id), `${file} ${name}`);
        checked++;
      }
      previous = blocks;
    }
    assert.equal(checked, 12, `${file}: six phone placements in each build`);
  }
}
