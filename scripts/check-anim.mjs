// The animation curves and the Animation editor's field names, in plain Node: every ease gives a
// number at each frame, a 0s Duration runs 0 ms, and each editor field has a name.
// Usage: node scripts/check-anim.mjs
import { EASES, curve, seconds, newAnimation } from '../app/src/animations.js';
import { animEditorHtml } from '../app/src/anim-panel.js';
import { loopFinished, repeatTyped } from '../app/src/anim-loop-count.js';
import { slowedRow, speedChipHtml } from '../app/src/anim-slowmo.js';

let fails = 0, total = 0;
const is = (what, ok) => { total++; if (!ok) { fails++; console.log(`anim DIFF ${what}`); } };

for (const ease of EASES) for (const bounce of ['0', '1']) for (let i = 1; i <= 9; i++) {
  const t = i / 10, p = curve({ ease, bounce, duration: '0.5s', custom: '0.25, 0.1, 0.25, 1' }, t);
  is(`${ease} bounce ${bounce} at t ${t} is a number (${p})`, Number.isFinite(p));
}
is(`a 0s Duration runs 0 ms (${seconds({ duration: '0s' })})`, seconds({ duration: '0s' }) === 0);
is(`an empty Duration runs 400 ms (${seconds({ duration: '' })})`, seconds({ duration: '' }) === 400);

const html = animEditorHtml(newAnimation('hover'), 'End');
const inputs = [...html.matchAll(/<input\b[^>]*\bdata-afield="[^"]*"[^>]*>/g)].map((m) => m[0]);
const label = (tag) => /\baria-label="([^"]*)"/.exec(tag)?.[1] ?? '';
is('the End tab has fields', inputs.length > 0);
for (const tag of inputs) is(`field ${/data-afield="([^"]*)"/.exec(tag)[1]} has a name`, label(tag).trim() !== '');
for (const name of ['Opacity', 'Scale X']) is(`a field named ${name}`, inputs.some((tag) => label(tag) === name));

// A Loop's Repeat: a Continuous round is one Duration, a Ping Pong round there and back; Forever never ends.
const loop = { type: 'Continuous', duration: '1s', delay: '0s', repeat: '3' }, pong = { ...loop, type: 'Ping Pong' };
for (const [what, row, at, want] of [['Continuous x3', loop, 2.9, false], ['Continuous x3', loop, 3.01, true], ['Ping Pong x3', pong, 3.01, false],
  ['Ping Pong x3', pong, 6.01, true], ['Forever', { ...loop, repeat: 'Forever' }, 1e6, false]]) is(`${what} finished at ${at}s is ${want}`, loopFinished(row, at) === want);
for (const [raw, want] of [['3', '3'], ['0', null], ['abc', null], ['45', '20'], ['forever', 'Forever']]) is(`Repeat typed ${raw} is ${want}`, repeatTyped(raw) === want);
const loopHtml = animEditorHtml({ ...newAnimation('loop'), repeat: '2' }, 'Timing');
is('a Loop with Repeat 2 shows Repeat and End at', /aria-label="Repeat" value="2"/.test(loopHtml) && loopHtml.includes('End at'));

// Preview speed: a slowed copy stretches Duration and Delay; 1x is the row itself; the editor's foot has the chip.
const hov = { duration: '0.4s', delay: '0.2s', trigger: 'hover' }, slow = slowedRow(hov, 0.25);
is(`0.25x of 0.4s and 0.2s is 1.6s and 0.8s (${slow.duration}, ${slow.delay})`, slow.duration === '1.6s' && slow.delay === '0.8s');
is('0.5x runs twice as long', seconds(slowedRow(hov, 0.5)) === 2 * seconds(hov));
is('1x is the row as it is', JSON.stringify(slowedRow(hov, 1)) === JSON.stringify(hov));
is('the editor foot has a Preview speed chip at 1x', /data-an-speed[^>]*aria-label="Preview speed, 1x">1x</.test(html));
for (const t of ['scroll', 'follow']) { const r = newAnimation(t); is(`${t} has no speed chip and plays as it is`, speedChipHtml(r) === '' && slowedRow(r, 0.25) === r); }

console.log(`check-anim: ${total - fails} of ${total} pass`);
if (fails || !total) process.exit(1);
