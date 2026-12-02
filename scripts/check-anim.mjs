// The animation curves and the Animation editor's field names, in plain Node: every ease gives a
// number at each frame, a 0s Duration runs 0 ms, and each editor field has a name.
// Usage: node scripts/check-anim.mjs
import { runCaseFiles } from './lib/case-files.mjs';
import { EASES, curve, seconds, newAnimation } from '../app/src/animations.js';
import { animEditorHtml, animOptionsHtml } from '../app/src/anim-panel.js';
import { lineGroups } from '../app/src/anim-split-lines.js';
import { loopFinished, loopRoundsDone, repeatTyped } from '../app/src/anim-loop-count.js';
import { waitOf, roundLength, inWait, waitNudged } from '../app/src/loop-wait.js';
import { slowedRow, speedChipHtml } from '../app/src/anim-slowmo.js';
import { countdownText, endedAt, COUNTDOWN_SCRIPT } from '../app/src/announce-countdown.js';
import { announcementHtml, ANNOUNCEMENT_SCRIPT } from '../app/src/announcement-bar.js';
import { messagesOf, nextIndex, changeEvery } from '../app/src/announcement-rotate.js';
import { staggerDelays, staggerRowHtml } from '../app/src/site-anim-stagger.js';
import { SITE_ANIM_SCRIPT, siteAnimAttr } from '../app/src/site-anim.js';
import { scheduleOf, shownAt, scheduleAttrs, SCHEDULE_SCRIPT } from '../app/src/block-schedule.js';
import { parseCount, countText, countTargets, countUpRows, COUNT_UP_SCRIPT } from '../app/src/count-up.js';
import { timelineBars, timelineHtml } from '../app/src/anim-timeline.js';
import { readEase, easeCss } from '../app/src/ease-paste.js';
import { endOf } from '../app/src/video-end.js';
import { trimAttrs } from '../app/src/video-trim.js';
import { backToTopHtml, backToTopShown, scrollTopMs, BACK_TO_TOP_SCRIPT } from '../app/src/back-to-top.js';
import { timeLink, copyRowHtml, VIDEO_TIME_LINK_SCRIPT } from '../app/src/video-time-link.js';
import { hashTime, VIDEO_CHAPTERS_SCRIPT } from '../app/src/video-chapters.js';
import { chaptersIn, chapterAt } from '../app/src/video-chapter-menu.js';
import { VIDEO_SEEK_SCRIPT } from '../app/src/video-seek.js';
import { playOrder } from '../app/src/anim-playall.js';
import { frameTime, frameKey, frameSize } from '../app/src/video-scrub.js';
import { shouldDock, dockHtml, AUDIO_DOCK_SCRIPT } from '../app/src/audio-dock.js';
import { frameLooksBlank, nextTry, POSTER_TIMES, VIDEO_POSTER_SCRIPT } from '../app/src/video-poster.js';
import { VIDEO_VIEW_SCRIPT } from '../app/src/video-view.js';
import { hideOnScroll, bindInfoHide } from '../app/src/info-bar-hide.js';
import { swingAt, SWING_MS } from '../app/src/compare-hint.js';
import { IMAGE_COMPARE_SCRIPT } from '../app/src/image-compare.js';
import { resumeWorth, keptPlaces } from '../app/src/audio-resume.js';
import { AUDIO_NEXT_SCRIPT } from '../app/src/audio-next.js';
import { audioTimeAt } from '../app/src/audio-time-link.js';
import { AUDIO_SCRIPT } from '../app/src/audio-block.js';
import { cssOutline, jsOutline, htmlOutline, filterOutline } from '../app/src/code-outline.js';

let fails = 0, total = 0;
const is = (what, ok) => { total++; if (!ok) { fails++; console.log(`anim DIFF ${what}`); } };
// New cases go in scripts/cases/anim/<feature>.mjs, one file each (scripts/lib/case-files.mjs), not at the end of this file.
await runCaseFiles('anim', { is });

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
// Wait between rounds (loop-wait.js): a rest after each round, in the round's length; held to 0..10 s; the arrows step 0.1 s.
is('a Continuous 1s round with a 2s wait is 3s', roundLength({ duration: '1s', type: 'Continuous', wait: '2' }) === 3);
is('a Ping Pong 1s round with a 0.5s wait is 2.5s', roundLength({ duration: '1s', type: 'Ping Pong', wait: '0.5' }) === 2.5);
is('a 1s round with a 2s wait rests at 1.5s', inWait({ duration: '1s', wait: '2' }, 1.5) === true);
is('a 1s round with a 2s wait plays at 3.2s', inWait({ duration: '1s', wait: '2' }, 3.2) === false);
is('no wait never rests', inWait({ duration: '1s' }, 1.5) === false);
is('3 rounds of 1s with 2s waits: 2 done at 6.5s', loopRoundsDone({ duration: '1s', wait: '2', repeat: 3 }, 6.5) === 2);
is('3 rounds of 1s with 2s waits end at 7s, no wait after the last', !loopFinished({ duration: '1s', wait: '2', repeat: 3 }, 6.9) && loopFinished({ duration: '1s', wait: '2', repeat: 3 }, 7.01));
is('a wait of 99 is 10', waitOf({ wait: '99' }) === 10);
is('ArrowUp from 0s is 0.1s, Shift ArrowDown from 0.5s is 0s', waitNudged('0s', 1) === '0.1s' && waitNudged('0.5s', -1, true) === '0s');
is('a Loop shows Wait between rounds', animEditorHtml(newAnimation('loop'), 'Timing').includes('aria-label="Wait between rounds" value="0s"'));

// Split Lines: word boxes grouped by line (a line's words within 2 px of its top), and the Split choice lists Lines.
is('lineGroups of two lines', JSON.stringify(lineGroups([{ top: 0, left: 0 }, { top: 0, left: 40 }, { top: 24, left: 0 }, { top: 24.4, left: 30 }])) === JSON.stringify([[0, 1], [2, 3]]));
is('lineGroups of no words', JSON.stringify(lineGroups([])) === JSON.stringify([]));
is('lineGroups of one word', JSON.stringify(lineGroups([{ top: 5, left: 0 }])) === JSON.stringify([[0]]));
const linesHtml = animEditorHtml({ ...newAnimation('appear'), split: 'Lines' }, 'Timing', null, false, true);
is('a Text appear row with Split Lines shows Lines and its Stagger', /data-key="split"[^>]*><span>Lines<\/span>/.test(linesHtml) && linesHtml.includes('aria-label="Stagger"'));
is('the Split choices list Lines after Words and Letters', /data-an-opt="Words".*data-an-opt="Letters".*data-an-opt="Lines"/.test(animOptionsHtml('split', 'Lines')));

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

// The Announcement Bar's countdown (announce-countdown.js): days, hours and minutes with a day or more, a clock under one;
// past its end the bar is ended and left off the page; before it the bar carries its end and the time left.
const cd = countdownText(Date.UTC(2026, 0, 3, 12), Date.UTC(2026, 0, 1, 8, 45)), t0 = Date.UTC(2026, 0, 1);
is(`2d 03h 15m left (${cd})`, cd === '2d 03h 15m');
is(`3723 s left is 01:02:03 (${countdownText(t0 + 3723000, t0)})`, countdownText(t0 + 3723000, t0) === '01:02:03');
is('an end a day ago has come', endedAt({ ends: '2026-01-01T00:00:00Z' }, Date.UTC(2026, 0, 2)) === true && endedAt({ ends: '' }, t0) === false);
const abEnd = (now) => announcementHtml({ announcement: { on: true, message: 'Spring sale ends in', ends: '2026-01-01T00:00:00Z', countdown: true } }, now);
is('a bar past its end is left off the page', abEnd(Date.UTC(2026, 0, 2)) === '');
is(`a bar before its end shows the time left (${abEnd(Date.UTC(2025, 11, 29, 20, 44, 45))})`, /data-ends="\d+"/.test(abEnd(Date.UTC(2025, 11, 29, 20, 44, 45))) && abEnd(Date.UTC(2025, 11, 29, 20, 44, 45)).includes('Spring sale ends in <span class="fe-countdown" aria-hidden="true">2d 03h 15m</span>'));
is('the countdown script parses as source', (() => { try { new Function(COUNTDOWN_SCRIPT); return true; } catch { return false; } })());

// Its messages take turns (announcement-rotate.js): the first and up to four more with words, each with its link; the turn
// wraps both ways; Change every is held to 3..15 seconds; two messages draw both, Pause and one Close, one draws no Pause.
const msgs = messagesOf({ message: 'A', messages: [{ message: 'B', href: 'https://x.test' }, { message: '' }] });
is(`two messages, A then B with its link (${JSON.stringify(msgs)})`, JSON.stringify(msgs) === JSON.stringify([{ message: 'A', href: '' }, { message: 'B', href: 'https://x.test' }]));
is(`the turn wraps (${nextIndex(4, 5, 1)}, ${nextIndex(0, 5, -1)})`, nextIndex(4, 5, 1) === 0 && nextIndex(0, 5, -1) === 4 && nextIndex(1, 5, 1) === 2);
is(`Change every 2 is 3 s and 40 is 15 s (${changeEvery(2)}, ${changeEvery(40)})`, changeEvery(2) === 3 && changeEvery(40) === 15 && changeEvery('') === 6);
const turns = announcementHtml({ announcement: { on: true, message: 'Spring sale', messages: [{ message: 'Free shipping', href: '/shop' }] } });
const count = (h, re) => (h.match(re) || []).length;
is('two messages draw two words, a Pause and one Close', count(turns, /class="fe-announcement-words"/g) === 2 && turns.includes('aria-label="Pause announcements"') && count(turns, /class="fe-announcement-close"/g) === 1);
const one = announcementHtml({ announcement: { on: true, message: 'Spring sale' } });
is('one message draws no Pause', count(one, /class="fe-announcement-words"/g) === 1 && !one.includes('fe-announcement-pause'));
is('the announcement script parses as source', (() => { try { new Function(ANNOUNCEMENT_SCRIPT); return true; } catch { return false; } })());

// Site Styles' Stagger (site-anim-stagger.js): blocks entering together wait in reading order, capped at 1.2s; Off waits none.
const sd = staggerDelays([{ top: 0, left: 300 }, { top: 0, left: 0 }, { top: 200, left: 0 }], 0.2);
is(`a row then the next, left to right, at 0.2s (${sd})`, JSON.stringify(sd) === JSON.stringify([0.2, 0, 0.4]));
const ten = Array.from({ length: 10 }, (_, i) => ({ top: 0, left: i * 100 }));
is(`ten in a row at 0.3s end at 1.2s (${staggerDelays(ten, 0.3).at(-1)})`, staggerDelays(ten, 0.3).at(-1) === 1.2);
is('a 0 step waits none', staggerDelays(ten, 0).every((d) => d === 0));
is('Stagger 0.2s is on the page body', siteAnimAttr({ anim: { style: 'Fade', stagger: '0.2s' } }) === ' data-site-anim="fade" data-site-anim-stagger="0.2"' && siteAnimAttr({ anim: { style: 'Fade', stagger: 'Off' } }) === ' data-site-anim="fade"');
is('the Stagger row shows with a style, 0.2s on', /aria-checked="true" data-ss-set="anim\.stagger" data-v="0\.2s"/.test(staggerRowHtml({ anim: { style: 'Fade', stagger: '0.2s' } })) && staggerRowHtml({ anim: { style: 'None' } }) === '');
is('the site animation script parses as source', (() => { try { new Function(SITE_ANIM_SCRIPT); return true; } catch { return false; } })());

// A block's schedule (block-schedule.js): hidden before Show from and from Show until on; an until before from is named.
const fromMar = { schedule: { from: '2026-03-01T00:00:00Z' } }, untilMar = { schedule: { until: '2026-03-31T00:00:00Z' } };
is('a block from 1 Mar is hidden on 28 Feb', shownAt(fromMar, Date.UTC(2026, 1, 28)) === false);
is('a block from 1 Mar is shown on 2 Mar', shownAt(fromMar, Date.UTC(2026, 2, 2)) === true);
is('a block until 31 Mar is hidden on 1 Apr', shownAt(untilMar, Date.UTC(2026, 3, 1)) === false);
is(`an until before from is named (${scheduleOf({ schedule: { from: '2026-04-01', until: '2026-03-01' } })?.error})`, scheduleOf({ schedule: { from: '2026-04-01', until: '2026-03-01' } })?.error === 'Show until is before Show from');
is('a block with no schedule has no attributes', scheduleAttrs({ id: 'x' }) === '' && scheduleAttrs(untilMar) === ` data-show-until="${Date.UTC(2026, 2, 31)}"`);
is('the schedule script parses as source', (() => { try { new Function(SCHEDULE_SCRIPT); return true; } catch { return false; } })());

// Back to Top (back-to-top.js): shown past one and a half window heights; the glide is at once with less motion, else
// 300 to 800 ms; the button is named and placed, and off draws nothing.
is('shown at 1300 of an 800 px window, not at 1100', backToTopShown(1300, 800) === true && backToTopShown(1100, 800) === false);
is(`the glide: 0 ms with less motion, 300 to 800 ms without (${scrollTopMs(3000, false)})`, scrollTopMs(3000, true) === 0 && scrollTopMs(3000, false) >= 300 && scrollTopMs(3000, false) <= 800);
const top = backToTopHtml({ backToTop: { on: true, position: 'left' } });
is('the button is named Back to top and sits bottom left', top.includes('aria-label="Back to top"') && /class="[^"]*\bfe-top-left\b/.test(top));
is('off, there is no button', backToTopHtml({}) === '' && backToTopHtml({ backToTop: { on: 'Off' } }) === '');
is('the Back to Top script parses as source', (() => { try { new Function(BACK_TO_TOP_SCRIPT); return true; } catch { return false; } })());

// Edit Section's Animations timeline (anim-timeline.js): an On Appear row is a bar from its Delay to Delay plus Duration;
// On Hover is listed under interaction without a bar; a switched-off row's bar is off; no bars draw nothing.
const tl = timelineBars([{ id: 'a', label: 'Heading', animations: [{ trigger: 'appear', delay: '0.2s', duration: '0.6s' }] }, { id: 'b', label: 'Button', animations: [{ trigger: 'hover', duration: '0.3s' }] }]);
is(`one bar from 0.2 to 0.8 for a (${JSON.stringify(tl.bars)})`, tl.bars.length === 1 && tl.bars[0].id === 'a' && tl.bars[0].start === 0.2 && tl.bars[0].end === 0.8);
is('b is listed under interaction', tl.interaction.length === 1 && tl.interaction[0].id === 'b');
is('no bars draw no Timeline', timelineHtml({ bars: [], interaction: [] }) === '' && timelineHtml(timelineBars([{ id: 'b', label: 'Button', animations: [{ trigger: 'press' }] }])) === '');
is('a switched-off row\'s bar is off', timelineBars([{ id: 'c', label: 'Image', animations: [{ trigger: 'appear', duration: '0.4s', off: true }] }]).bars[0]?.off === true);
is('the bar is named and opens its block', timelineHtml(tl).includes('aria-label="Heading, On Appear, 0.2 s to 0.8 s"') && timelineHtml(tl).includes('data-sanim="a"'));

// The Custom ease box reads a pasted curve (ease-paste.js): cubic-bezier() with or without spaces and leading dots, a CSS
// ease name, an x held to 0..1 and a y to -1..2 (held), nothing for a text it cannot read; Copy CSS writes cubic-bezier().
for (const [text, want] of [['cubic-bezier(.42,0,.58,1)', { c: [0.42, 0, 0.58, 1] }], ['ease-in-out', { c: [0.42, 0, 0.58, 1] }], ['linear', { c: [0, 0, 1, 1] }],
  ['cubic-bezier(0.68, -0.6, 0.32, 1.6)', { c: [0.68, -0.6, 0.32, 1.6] }], ['cubic-bezier(1.5, 0, 0.5, 3)', { c: [1, 0, 0.5, 2], held: true }],
  ['0.25, 0.1, 0.25, 1', { c: [0.25, 0.1, 0.25, 1] }], ['bouncy', null], ['cubic-bezier(1, 2)', null], ['0, , 1, 1', null]]) {
  const got = readEase(text);
  is(`readEase('${text}') is ${JSON.stringify(want)} (${JSON.stringify(got)})`, JSON.stringify(got) === JSON.stringify(want));
}
is(`easeCss is cubic-bezier(0.42, 0, 0.58, 1) (${easeCss([0.42, 0, 0.58, 1])})`, easeCss([0.42, 0, 0.58, 1]) === 'cubic-bezier(0.42, 0, 0.58, 1)');

// A Video's End Screen (video-end.js): a button needs words and a safe link, else it is Replay alone; Loop has no end;
// the <video> names its end screen only when it has one.
const endIs = (what, got, want) => is(`${what} is ${JSON.stringify(want)} (${JSON.stringify(got)})`, JSON.stringify(got) === JSON.stringify(want));
endIs('endOf a button to /about', endOf({ endScreen: 'button', endLabel: 'Next', endHref: '/about' }), { kind: 'button', label: 'Next', href: '/about' });
endIs('endOf a button to javascript:', endOf({ endScreen: 'button', endLabel: 'X', endHref: 'javascript:alert(1)' }), { kind: 'replay' });
endIs('endOf a looping video', endOf({ loop: true, endScreen: 'replay' }), null);
is('trimAttrs of a video with endScreen replay holds data-end-screen="replay"', trimAttrs({ endScreen: 'replay' }).includes('data-end-screen="replay"'));
is('trimAttrs of a video without an end screen holds none', !trimAttrs({ start: 2 }).includes('data-end-'));

// A video's link at its time (video-time-link.js): the page's address, its hash dropped, ending #<block>&t=<whole
// seconds>; a trimmed video counts from its Start at; no time is the plain link; video-chapters.js reads it back.
const vlink = timeLink('https://a.test/page#x', 'block-v1', 65.4, 0);
is(`at 65.4 s the link is …#block-v1&t=65 (${vlink})`, vlink === 'https://a.test/page#block-v1&t=65');
is(`trimmed from 10 s, 70 s ends &t=60 (${timeLink('https://a.test/page', 'block-v1', 70, 10)})`, timeLink('https://a.test/page', 'block-v1', 70, 10).endsWith('&t=60'));
is('no time yet is the plain link', timeLink('https://a.test/page', 'block-v1', 0, 0) === 'https://a.test/page#block-v1');
is('the page reads the link back as 65 s', hashTime(vlink.split('&').pop().slice(2)) === 65 && vlink.split('&').pop() === 't=65');
is('the Settings row reads Copy link at 1:05, or Copy link with no time', copyRowHtml('1:05').includes('>Copy link at 1:05<') && copyRowHtml('').includes('>Copy link<') && copyRowHtml('1:05').includes('role="menuitem"'));
is('the time link script parses and runs with the video seek script', (() => { try { new Function(VIDEO_TIME_LINK_SCRIPT); return VIDEO_SEEK_SCRIPT.includes(VIDEO_TIME_LINK_SCRIPT); } catch { return false; } })());

// A video's chapters in its Settings menu (video-chapter-menu.js): the one playing is the last that has begun; a
// trimmed video lists the chapters inside its part, counted from its Start at.
const chaps = [{ t: 0 }, { t: 102 }, { t: 200 }];
is(`at 150 s the second chapter plays (${chapterAt(chaps, 150)})`, chapterAt(chaps, 150) === 1);
is(`at 0 s the first chapter plays (${chapterAt(chaps, 0)})`, chapterAt(chaps, 0) === 0);
const part = chaptersIn(chaps, 100, 190);
is(`trimmed 100 to 190 s, one chapter at 2 s (${JSON.stringify(part)})`, part.length === 1 && part[0].t === 2);
is('the chapters script parses and holds the chapter menu', (() => { try { new Function(VIDEO_CHAPTERS_SCRIPT); return VIDEO_CHAPTERS_SCRIPT.includes('bindChapterMenu') && VIDEO_SEEK_SCRIPT.includes(VIDEO_CHAPTERS_SCRIPT); } catch { return false; } })());

// Play all (anim-playall.js): the On Appear blocks in page order, section by section, top row first; an On Hover block
// and a switched-off row play nothing; the Site Styles stagger puts the second block of a section a step later.
const blk = (id, row, animations) => ({ id, layout: { desktop: { area: [row, 1, row + 1, 5] } }, animations });
const appear = () => newAnimation('appear', 'appear-1');
const order = playOrder([
  { id: 's1', blocks: [blk('b3', 3, [appear()]), blk('hov', 2, [newAnimation('hover', 'hover-1')]), blk('b1', 1, [appear()]), blk('off', 4, [{ ...appear(), off: true }])] },
  { id: 's2', blocks: [blk('c1', 1, [appear()])] },
], 'desktop', 0.1);
is(`Play all plays b1, b3, then c1 (${order.map((x) => x.id)})`, order.map((x) => x.id).join() === 'b1,b3,c1');
is(`with stagger 0.1 the second block starts 0.1 s after the first, a new section at 0 (${order.map((x) => x.at)})`, order.map((x) => x.at).join() === '0,0.1,0');
is('each plays its On Appear row', order.every((x) => x.rows.length === 1 && x.rows[0].trigger === 'appear' && x.site === ''));
const siteOrder = playOrder([{ id: 's1', blocks: [blk('plain', 1, []), blk('own', 2, [appear()]), blk('offOnly', 3, [{ ...appear(), off: true }])] }], 'desktop', 0, 'fade');
is(`Site Styles plays only on a block with no rows of its own (${siteOrder.map((x) => `${x.id}:${x.site}`)})`, siteOrder.map((x) => `${x.id}:${x.site}`).join() === 'plain:fade,own:');

// The picture over a video's Seek label (video-scrub.js): the time under the pointer, a trimmed part spanning the bar;
// pictures kept by the quarter second; drawn at the video's shape, 160 px on its longer side.
const bar = { left: 50, width: 400 };
is(`a quarter along a 100 s bar is 25 s (${frameTime(150, bar, 100, 0, 0)})`, frameTime(150, bar, 100, 0, 0) === 25);
is(`a quarter along the part 10–50 s is 20 s (${frameTime(150, bar, 100, 10, 50)})`, frameTime(150, bar, 100, 10, 50) === 20);
is(`25.37 s is kept as 25.25 (${frameKey(25.37)})`, frameKey(25.37) === 25.25);
is(`1920×1080 draws 160×90 (${JSON.stringify(frameSize(1920, 1080))})`, JSON.stringify(frameSize(1920, 1080)) === '{"w":160,"h":90}');
is(`1080×1920 draws 90×160 (${JSON.stringify(frameSize(1080, 1920))})`, JSON.stringify(frameSize(1080, 1920)) === '{"w":90,"h":160}');
is('the seek script parses with the picture script in it', (() => { try { new Function(VIDEO_SEEK_SCRIPT); return VIDEO_SEEK_SCRIPT.includes('vp-frame'); } catch { return false; } })());

// A playing Audio scrolled wholly out of view docks at the window's foot (audio-dock.js); in view or paused it does not.
is('a playing Audio above the window docks', shouldDock({ top: -300, bottom: -10 }, { h: 800 }, true) === true);
is('a playing Audio in view does not dock', shouldDock({ top: 100, bottom: 160 }, { h: 800 }, true) === false);
is('a paused Audio above the window does not dock', shouldDock({ top: -300, bottom: -10 }, { h: 800 }, false) === false);
const dockBar = dockHtml({ title: 'Ep 1', artist: '' });
is('the audio bar holds Back to audio and a button named Pause', dockBar.includes('Back to audio') && /<button[^>]*aria-label="Pause"/.test(dockBar) && dockBar.includes('Ep 1'));
is('the audio dock script parses', (() => { try { new Function(AUDIO_DOCK_SCRIPT); return true; } catch { return false; } })());

// A video opening on black shows a clear frame from its first seconds (video-poster.js): black, white and flat frames
// are blank, half black and half white is a picture; the tries stay inside the clip and inside the Start at–End at part.
is('an all-zero frame (black, alpha 0) is blank', frameLooksBlank(new Uint8ClampedArray(64).fill(0)) === true);
const halves = new Uint8ClampedArray(64);
for (let i = 0; i < 16; i++) halves.set(i % 4 < 2 ? [0, 0, 0, 255] : [255, 255, 255, 255], i * 4);
is('a 4×4 frame half black, half white is not blank', frameLooksBlank(halves) === false);
is('a frame all (250, 250, 250, 255) is blank', frameLooksBlank(new Uint8ClampedArray(64).map((_, i) => (i % 4 === 3 ? 255 : 250))) === true);
endIs('nextTry inside a 3 s clip', nextTry([1, 2, 4, 8], 0, 0, 3), [1, 2]);
endIs('nextTry inside the part 5–9 s of 60 s', nextTry([1, 2, 4, 8], 5, 9, 60), [6, 7]);
is(`the poster tries 1, 2, 4 and 8 s (${POSTER_TIMES})`, POSTER_TIMES.join() === '1,2,4,8');
is('the poster script parses and the page runs it with the video view script', (() => { try { new Function(VIDEO_POSTER_SCRIPT); return VIDEO_VIEW_SCRIPT.includes(VIDEO_POSTER_SCRIPT); } catch { return false; } })());

// The Mobile Information Bar slides away scrolling down (info-bar-hide.js): back up, at the end, after a stop; under 24 px no change.
for (const [args, want] of [[[100, 180, false, false], true], [[180, 150, false, false], false], [[100, 110, false, false], null],
  [[900, 1000, true, false], false], [[100, 300, false, true], false], [[60, 10, false, false], false]]) is(`hideOnScroll(${args}) is ${want}`, hideOnScroll(...args) === want);
is('the info bar hide watcher parses as text', (() => { try { new Function(`const hideOnScroll = ${hideOnScroll}, w = ${bindInfoHide};`); return true; } catch { return false; } })());

// A published Compare slider swings once in view (compare-hint.js): from the middle toward After, toward Before, home, in 1.2 s.
is(`swingAt(0) is 50 and swingAt(1) 50 (${swingAt(0)}, ${swingAt(1)})`, swingAt(0) === 50 && swingAt(1) === 50);
is(`swingAt(0.25) is between 60 and 70 (${swingAt(0.25)})`, swingAt(0.25) > 60 && swingAt(0.25) < 70);
is(`swingAt(0.75) is between 30 and 40 (${swingAt(0.75)})`, swingAt(0.75) > 30 && swingAt(0.75) < 40);
for (let i = 0; i <= 20; i++) is(`swingAt(${i / 20}) stays within 30 and 70 (${swingAt(i / 20)})`, swingAt(i / 20) >= 30 && swingAt(i / 20) <= 70);
is(`SWING_MS is 1200 (${SWING_MS})`, SWING_MS === 1200);
is('IMAGE_COMPARE_SCRIPT holds bindCompareHint and parses', (() => { try { new Function(IMAGE_COMPARE_SCRIPT); return IMAGE_COMPARE_SCRIPT.includes('bindCompareHint'); } catch { return false; } })());

// A published Audio block left part way offers to resume on the next visit (audio-resume.js): past 15 s, before the last 15, for 30 days.
is('resumeWorth(8, 1800) is false', resumeWorth(8, 1800) === false);
is('resumeWorth(760, 1800) is true', resumeWorth(760, 1800) === true);
is('resumeWorth(1790, 1800) is false', resumeWorth(1790, 1800) === false);
is('keptPlaces drops a place older than 30 days', Object.keys(keptPlaces('{"p|a1":{"t":760,"at":0}}', 31 * 86400000)).length === 0);
is('keptPlaces keeps a place from yesterday', keptPlaces('{"p|a1":{"t":760,"at":0}}', 86400000)['p|a1']?.t === 760);
is('keptPlaces reads broken text as none', Object.keys(keptPlaces('{', 0)).length === 0);
is('AUDIO_NEXT_SCRIPT parses and holds bindAudioResume', (() => { try { new Function(AUDIO_NEXT_SCRIPT); return AUDIO_NEXT_SCRIPT.includes('bindAudioResume'); } catch { return false; } })());

// A published Audio's time link (audio-time-link.js): #block-<id>&t=83 (or t=1m23s) names that block at 83 s; another block's id is none.
is(`audioTimeAt('#block-a1&t=83', ['block-a1']) is { id: 'block-a1', t: 83 } (${JSON.stringify(audioTimeAt('#block-a1&t=83', ['block-a1']))})`, JSON.stringify(audioTimeAt('#block-a1&t=83', ['block-a1'])) === '{"id":"block-a1","t":83}');
is("audioTimeAt('#block-a1&t=1m23s', ['block-a1']).t is 83", audioTimeAt('#block-a1&t=1m23s', ['block-a1'])?.t === 83);
is("audioTimeAt('#block-a1&t=1:23', ['block-a1']).t is 83", audioTimeAt('#block-a1&t=1:23', ['block-a1'])?.t === 83);
is("audioTimeAt('#block-zz&t=5', ['block-a1']) is null", audioTimeAt('#block-zz&t=5', ['block-a1']) === null);
is("audioTimeAt('#block-a1', ['block-a1']) is null (no time)", audioTimeAt('#block-a1', ['block-a1']) === null);
is('AUDIO_SCRIPT parses and holds bindAudioTimeLinks', (() => { try { new Function(AUDIO_SCRIPT); return AUDIO_SCRIPT.includes('bindAudioTimeLinks'); } catch { return false; } })());

// code outline: the Code Editor view's Outline for a Code block (code-outline.js), read from its Mode, lines from 1.
{
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), css = cssOutline('.a { x: 1 }\n@media (max-width: 600px) {\n  .b { y: 2 }\n}');
  is(`code outline: cssOutline lists .a, the @media block and .b under it (${JSON.stringify(css)})`, same(css, [{ name: '.a', line: 1, depth: 0 }, { name: '@media (max-width: 600px)', line: 2, depth: 0 }, { name: '.b', line: 3, depth: 1 }]));
  const js = jsOutline('function go() {}\nconst run = () => 1;\nclass Box {}');
  is(`code outline: jsOutline names go, run and Box on lines 1 to 3 (${JSON.stringify(js)})`, same(js.map((o) => [o.name, o.line]), [['go', 1], ['run', 2], ['Box', 3]]));
  const meth = jsOutline('class Box {\n  open() {\n    if (x) {}\n  }\n}');
  is(`code outline: jsOutline lists a class's method under it, no if (${JSON.stringify(meth)})`, same(meth, [{ name: 'Box', line: 1, depth: 0 }, { name: 'open', line: 2, depth: 1 }]));
  const html = htmlOutline('<h2>Prices</h2><div id="menu"></div>');
  is(`code outline: htmlOutline names 'Prices' and '#menu' (${JSON.stringify(html)})`, same(html.map((o) => o.name), ['Prices', '#menu']));
  is("code outline: filterOutline(cssOutline('.btn-primary{}'), 'btn') keeps it", filterOutline(cssOutline('.btn-primary{}'), 'btn').length === 1);
  is("code outline: filterOutline(cssOutline('.btn-primary{}'), 'card') drops it", filterOutline(cssOutline('.btn-primary{}'), 'card').length === 0);
}
console.log(`check-anim: ${total - fails} of ${total} pass`);
if (fails || !total) process.exit(1);
