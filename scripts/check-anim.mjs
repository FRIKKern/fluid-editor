// The animation curves and the Animation editor's field names, in plain Node: every ease gives a
// number at each frame, a 0s Duration runs 0 ms, and each editor field has a name.
// Usage: node scripts/check-anim.mjs
import { EASES, curve, seconds, newAnimation } from '../app/src/animations.js';
import { animEditorHtml } from '../app/src/anim-panel.js';
import { slowedRow, speedChipHtml } from '../app/src/anim-slowmo.js';
import { deepStrictEqual } from 'node:assert';

let fails = 0, total = 0;
const is = (what, ok) => { total++; if (!ok) { fails++; console.log(`anim DIFF ${what}`); } };

for (const ease of EASES) for (const bounce of ['0', '1']) for (let i = 1; i <= 9; i++) {
  const t = i / 10, p = curve({ ease, bounce, duration: '0.5s', custom: '0.25, 0.1, 0.25, 1' }, t);
  is(`${ease} bounce ${bounce} at t ${t} is a number (${p})`, Number.isFinite(p));
}
is(`a 0s Duration runs 0 ms (${seconds({ duration: '0s' })})`, seconds({ duration: '0s' }) === 0);
is(`an empty Duration runs 400 ms (${seconds({ duration: '' })})`, seconds({ duration: '' }) === 400);

// Preview speed: a slowed copy stretches Duration and Delay; at 1x it is the row as it is.
const q = slowedRow({ duration: '0.4s', delay: '0.2s', trigger: 'hover' }, 0.25);
is(`0.25x stretches 0.4s and 0.2s to 1.6s and 0.8s (${q.duration}, ${q.delay})`, q.duration === '1.6s' && q.delay === '0.8s');
const row = newAnimation('hover');
is('0.5x runs twice as long', seconds(slowedRow(row, 0.5)) === 2 * seconds(row));
let same = true; try { deepStrictEqual(slowedRow(row, 1), row); } catch { same = false; }
is('1x is the row as it is', same);
is('On Scroll and Follow have no speed chip', speedChipHtml({ trigger: 'scroll' }) === '' && speedChipHtml({ trigger: 'follow' }) === '');
is('the speed chip says its speed', /aria-label="Preview speed, 1x"/.test(animEditorHtml(row, 'Timing')));

const html = animEditorHtml(newAnimation('hover'), 'End');
const inputs = [...html.matchAll(/<input\b[^>]*\bdata-afield="[^"]*"[^>]*>/g)].map((m) => m[0]);
const label = (tag) => /\baria-label="([^"]*)"/.exec(tag)?.[1] ?? '';
is('the End tab has fields', inputs.length > 0);
for (const tag of inputs) is(`field ${/data-afield="([^"]*)"/.exec(tag)[1]} has a name`, label(tag).trim() !== '');
for (const name of ['Opacity', 'Scale X']) is(`a field named ${name}`, inputs.some((tag) => label(tag) === name));

console.log(`check-anim: ${total - fails} of ${total} pass`);
if (fails || !total) process.exit(1);
