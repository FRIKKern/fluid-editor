// scripts/cases/chrome/video-chapter-rows-linear.mjs: a Video's Chapters rows (video-chapter-rows.js) add and sort
// chapters in linear time. Add chapter cut the Description's last line breaks with /\n+$/, which V8 retries at every line
// break of a run that does not end the text: 40,000 blank lines then a word took about 0.9 s, growing with the square of
// the run. Sorting split the whole Description again for each chapter: 20,000 chapter lines took about 10 s. The last
// line breaks are now cut by a walk back and the text is split once; the Descriptions read as before.
import { addChapter, sortChapters } from '../../../app/src/video-chapter-rows.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`video chapter rows linear: ${what}`);
  const short = (s) => (s.length > 60 ? `${JSON.stringify(s.slice(0, 30))}…${JSON.stringify(s.slice(-30))} (${s.length} characters)` : JSON.stringify(s));
  const fast = (what, run, want) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${short(got)}, want ${short(want)}`);
  };
  const run = '\n'.repeat(60000);

  // Add chapter after long runs of blank lines, inside the Description and at its end: one pass each.
  fast('add after 60,000 line breaks then a word', () => addChapter(`${run}x`, 95, 'Chorus'), `${run}x\n1:35 Chorus`);
  fast('add after a word, 60,000 line breaks, a word', () => addChapter(`a${run}b`, 95, 'Chorus'), `a${run}b\n1:35 Chorus`);
  fast('add after a word, 60,000 line breaks, a return', () => addChapter(`a${run}\r`, 95, 'Chorus'), `a${run}\r\n1:35 Chorus`);
  fast('add after a word then 60,000 line breaks', () => addChapter(`a${run}`, 95, 'Chorus'), 'a\n1:35 Chorus');
  fast('add after 60,000 line breaks only', () => addChapter(run, 3725, ' Outro '), '1:02:05 Outro');

  // Sort 20,000 chapter lines written last to first, with a note line before every fifth: the chapters take the
  // chapter lines' places in time order and the notes stay put.
  const at = (s) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const rows = [];
  for (let k = 0; k < 20000; k++) {
    if (k % 5 === 0) rows.push({ note: true, line: `Note ${k}` });
    rows.push({ line: `${at(20000 - k)} Part ${k}` });
  }
  const chapters = rows.filter((r) => !r.note).map((r) => r.line).reverse();
  let c = 0;
  const sorted = rows.map((r) => (r.note ? r.line : chapters[c++]));
  fast('sort 20,000 chapters and 4,000 notes', () => sortChapters(rows.map((r) => r.line).join('\n')), sorted.join('\n'));
  fast('sort 20,000 chapters after 60,000 line breaks', () => sortChapters(`${run}${rows.map((r) => r.line).join('\n')}`), `${run}${sorted.join('\n')}`);

  // Short Descriptions: only the last line breaks go before an added chapter, and chapters with the same time keep
  // their order.
  for (const [text, want] of [
    ['', '1:05 X'],
    [null, '1:05 X'],
    ['\n\n', '1:05 X'],
    ['Intro\n', 'Intro\n1:05 X'],
    ['Intro\n\n\n', 'Intro\n1:05 X'],
    ['Intro\n\nMore', 'Intro\n\nMore\n1:05 X'],
    ['Intro\r\n', 'Intro\r\n1:05 X'],
    ['Intro\n\r', 'Intro\n\r\n1:05 X'],
    ['Intro \n', 'Intro \n1:05 X'],
  ]) {
    const got = addChapter(text, 65, 'X');
    if (got !== want) say(`addChapter(${JSON.stringify(text)}): got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
  for (const [text, want] of [
    ['0:10 A\n0:05 B\n0:10 C\n0:05 D', '0:05 B\n0:05 D\n0:10 A\n0:10 C'],
    ['Intro\n2:00 B\nsee (1:00)\n1:00 A\n', 'Intro\n1:00 A\nsee (1:00)\n2:00 B\n'],
    ['', ''],
    [null, ''],
  ]) {
    const got = sortChapters(text);
    if (got !== want) say(`sortChapters(${JSON.stringify(text)}): got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
};
