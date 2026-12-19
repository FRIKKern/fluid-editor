// scripts/cases/chrome/export-dialog-linear.mjs: the export dialog's failure line (failedLine, export-dialog.js) reads an
// error whose message has a long run of stops and spaces in linear time. It cut the trailing stops with /[.\s]+$/, which
// V8 retries at every stop or space of a run that does not end the line: a run of 40,000 '. ' pairs then a word took
// about 7.6 s, and time grew with the square of the run. The trailing stops are now cut by a walk back; the line reads
// as before.
import { failedLine, NO_SERVER } from '../../../app/src/export-dialog.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`export dialog linear: ${what}`);
  const line = (why) => `Export failed: ${why}. Nothing was saved.`;
  const fast = (what, err, want) => {
    const t = performance.now();
    const got = failedLine(err);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${JSON.stringify(got.slice(0, 120))}, want ${JSON.stringify(want.slice(0, 120))}`);
  };
  const run = '. '.repeat(40000);

  // Long runs of stops and spaces, inside the message and at its end: one pass each.
  fast('40,000 stop-space pairs then a word', new Error(`a${run}x`), line(`a${run}x`));
  fast('40,000 stop-space pairs ending the message', new Error(`a${run}`), line('a'));
  fast('80,000 stops then a word', new Error(`a${'.'.repeat(80000)}x`), line(`a${'.'.repeat(80000)}x`));
  fast('80,000 spaces then a word', new Error(`a${' '.repeat(80000)}x`), line(`a${' '.repeat(80000)}x`));
  fast('a string error with the run inside', `why${run}not`, line(`why${run}not`));
  fast('the run only', new Error(run), line('something went wrong'));
  fast('the run inside a first line, a second line after', new Error(`a${run}b.\nmore`), line(`a${run}b`));
  fast('an offline fetch with the run after', new TypeError(`Failed to fetch${run}x`), line(NO_SERVER));

  // Short messages: the trailing stops and spaces, and only those, go.
  for (const [err, want] of [
    [new Error('Disk full.'), line('Disk full')],
    [new Error('Disk full...  '), line('Disk full')],
    [new Error('v1.2 broke.  　.'), line('v1.2 broke')],
    [new Error('...'), line('something went wrong')],
    [new Error('first.\nsecond.'), line('first')],
    [new Error('$& and $$ and $` and $\'.'), line('$& and $$ and $` and $\'')],
    [new TypeError('Failed to fetch'), line(NO_SERVER)],
    [new TypeError('Load failed.'), line(NO_SERVER)],
    [new Error('Failed to fetch'), line('Failed to fetch')],
    ['plain words.', line('plain words')],
    [undefined, line('something went wrong')],
    [null, line('something went wrong')],
    [1, line('1')],
    [[], line('something went wrong')],
    [{}, line('[object Object]')],
    [{ message: 2.5 }, line('2.5')],
  ]) {
    const got = failedLine(err);
    if (got !== want) say(`${String(err?.message ?? err)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }

  // An error whose words cannot be read still throws, as before.
  let threw = '';
  try { failedLine({ toString() { throw new RangeError('unreadable'); } }); } catch (e) { threw = `${e.constructor.name}: ${e.message}`; }
  if (threw !== 'RangeError: unreadable') say(`an unreadable error threw ${JSON.stringify(threw)}, want "RangeError: unreadable"`);

  // Every message of up to 6 characters from stops, spaces, line breaks and a letter cuts its end as the old
  // /[.\s]+$/ did.
  const parts = ['.', ' ', '\n', '\t', ' ', 'a'];
  let texts = [''];
  for (let len = 1; len <= 6; len++) {
    texts = texts.flatMap((t) => parts.map((p) => t + p));
    for (const t of texts) {
      const why = t.split('\n')[0].trim().replace(/[.\s]+$/, '');
      const want = line(why || 'something went wrong');
      const got = failedLine(new Error(t));
      if (got !== want) { say(`${JSON.stringify(t)} reads ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); return; }
    }
  }
};
