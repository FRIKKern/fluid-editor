// The animation curves and the Animation editor's field names, in plain Node: every ease gives a
// number at each frame, a 0s Duration runs 0 ms, and each editor field has a name.
// Usage: node scripts/check-anim.mjs
import { EASES, curve, seconds, newAnimation } from '../app/src/animations.js';
import { animEditorHtml } from '../app/src/anim-panel.js';
import { loopFinished, repeatTyped } from '../app/src/anim-loop-count.js';
import { slowedRow, speedChipHtml } from '../app/src/anim-slowmo.js';
import { parseCount, countText, countTargets, countUpRows, COUNT_UP_SCRIPT } from '../app/src/count-up.js';
import { scheduleOf, shownAt, scheduleAttrs, scheduleLabel, setSchedule, shownNow, SCHEDULE_SCRIPT } from '../app/src/block-schedule.js';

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

// A Text block's Count Up Numbers: a number's parts, its value part of the way, and which numbers in the words count.
const parsed = parseCount('$1,500+');
is(`$1,500+ parses (${JSON.stringify(parsed)})`, JSON.stringify(parsed) === JSON.stringify({ pre: '$', n: 1500, dec: 0, sep: ',', post: '+' }));
is(`$1,500+ halfway is $750+ (${countText(parsed, 0.5)})`, countText(parsed, 0.5) === '$750+');
is(`4.9 at the end is 4.9 (${countText(parseCount('4.9'), 1)})`, countText(parseCount('4.9'), 1) === '4.9');
is(`$2.4M from 0 is $0.0M (${countText(parseCount('$2.4M'), 0)})`, countText(parseCount('$2.4M'), 0) === '$0.0M');
const found = countTargets('<p>Founded 2024, 1,500 clients, 12/05</p>');
is(`only 1,500 counts beside a year and a date (${JSON.stringify(found)})`, JSON.stringify(found) === JSON.stringify(['1,500']));
const more = countTargets('<p>98% of <a href="/x">250 shops</a>, code <code>A12</code>, rated 4.9 by $2.4M+</p>');
is(`a link's and a code's numbers stay (${JSON.stringify(more)})`, JSON.stringify(more) === JSON.stringify(['98%', '4.9', '$2.4M+']));
is('the Design row has the switch, and Duration with it on', countUpRows({}).includes('aria-label="Count Up Numbers"') && !countUpRows({}).includes('Duration') && countUpRows({ countUp: true }).includes('value="2s"'));
is('the page script parses as source', (() => { try { new Function(COUNT_UP_SCRIPT); return true; } catch { return false; } })());

// A block's Schedule: shown only from Show from until Show until; an until before from is named; no schedule writes nothing.
const fromMar = { schedule: { from: '2026-03-01T00:00:00Z' } }, untilMar = { schedule: { until: '2026-03-31T00:00:00Z' } };
is('from 1 Mar is hidden on 28 Feb', shownAt(fromMar, Date.UTC(2026, 1, 28)) === false);
is('from 1 Mar is shown on 2 Mar', shownAt(fromMar, Date.UTC(2026, 2, 2)) === true);
is('until 31 Mar is hidden on 1 Apr', shownAt(untilMar, Date.UTC(2026, 3, 1)) === false);
is(`an until before from is named (${scheduleOf({ schedule: { from: '2026-04-01', until: '2026-03-01' } })?.error})`, scheduleOf({ schedule: { from: '2026-04-01', until: '2026-03-01' } })?.error === 'Show until is before Show from');
is('a block with no schedule has no attributes and is shown', scheduleAttrs({ id: 'a' }) === '' && shownAt({ id: 'a' }, 0));
is(`a scheduled block carries its dates (${scheduleAttrs(fromMar)})`, scheduleAttrs(fromMar) === ` data-show-from="${Date.UTC(2026, 2, 1)}"`);
is(`the badge names its dates (${scheduleLabel(untilMar)})`, /^Until 3[01] Mar$/.test(scheduleLabel(untilMar)));
const pair = [{ id: 'a' }, { id: 'b' }];
is('a group takes one schedule in one step', setSchedule(pair, '2026-03-01', '')?.label === 'Scheduled 2 blocks' && pair.every((b) => b.schedule.from === '2026-03-01'));
is('an until before from does not save', setSchedule(pair, '2026-04-01', '2026-03-01')?.error === 'Show until is before Show from' && pair[0].schedule.from === '2026-03-01' && !pair[0].schedule.until);
is('Clear schedule removes it', setSchedule(pair, '', '')?.label === 'Cleared schedule' && pair.every((b) => !b.schedule));
is('a block scheduled out now leaves the shown page', shownNow({ sections: [{ id: 's', blocks: [{ id: 'x', ...untilMar }, { id: 'y' }] }] }, Date.UTC(2026, 3, 1)).sections[0].blocks.map((b) => b.id).join() === 'y');
is('the schedule script parses as source', (() => { try { new Function(SCHEDULE_SCRIPT); return true; } catch { return false; } })());

console.log(`check-anim: ${total - fails} of ${total} pass`);
if (fails || !total) process.exit(1);
