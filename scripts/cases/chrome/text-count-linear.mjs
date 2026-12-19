// scripts/cases/chrome/text-count-linear.mjs: the text bar's count (text-count.js) reads a long run of blank lines in
// linear time. Its characters left out the text's last line breaks with /\n+$/, which V8 retries at every line break of
// a run that does not end the text: 40,000 blank lines then a word took about 2.4 s, and time grew with the square of the
// run. The last line breaks are now cut by a walk back; the counts read as before.
import { blockCountHtml } from '../../../app/src/text-count.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`text count linear: ${what}`);
  const html = (words, chars, bare) => `<span class="tx-count" aria-live="polite" title="${chars} character${chars === '1' ? '' : 's'}, ${bare} without spaces">${words}</span>`;
  const fast = (what, args, want) => {
    const t = performance.now();
    const got = blockCountHtml(...args);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  };
  const run = '\n'.repeat(60000);

  // Long runs of blank lines, inside the text and at its end: one pass each.
  fast('60,000 line breaks then a word', [`${run}x`], html('1 word', '60,001', '1'));
  fast('a word, 60,000 line breaks, a word', [`a${run}b`], html('2 words', '60,002', '2'));
  fast('a word, 60,000 line breaks, a return', [`a${run}\r`], html('1 word', '60,002', '1'));
  fast('a word then 60,000 line breaks', [`a${run}`], html('1 word', '1', '1'));
  fast('a word, 30,000 line breaks, a word, 30,000 line breaks', [`a${run.slice(30000)}b${run.slice(30000)}`], html('2 words', '30,002', '2'));
  fast('60,000 line breaks only', [run], html('0 words', '0', '0'));
  fast('a selection after 60,000 line breaks', [`${run}x y`, 'y'], html('1 of 2 words', '1', '1'));

  // Short texts: the last line breaks, and only those, leave the characters.
  for (const [all, sel, want] of [
    ['', '', html('0 words', '0', '0')],
    [null, undefined, html('0 words', '0', '0')],
    ['one two\n\n', '', html('2 words', '7', '6')],
    ['one\n\ntwo\n', '', html('2 words', '8', '6')],
    ['one\r\n', '', html('1 word', '4', '3')],
    ['one\n\r', '', html('1 word', '5', '3')],
    ['one \n', '', html('1 word', '4', '3')],
    ['one\n\n', 'one\n', html('1 of 1 word', '4', '3')],
    ['one two', ' \n ', html('2 words', '7', '6')],
  ]) {
    const got = blockCountHtml(all, sel);
    if (got !== want) say(`${JSON.stringify(all)} with ${JSON.stringify(sel)} selected: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }

  // Every text of up to 6 characters from line breaks, returns, spaces and a letter counts its characters as the
  // old /\n+$/ cut did.
  const parts = ['\n', '\r', ' ', 'a'];
  let texts = [''];
  for (let len = 1; len <= 6; len++) {
    texts = texts.flatMap((t) => parts.map((p) => t + p));
    for (const t of texts) {
      const got = /title="([^"]*)"/.exec(blockCountHtml(t))?.[1];
      const left = [...t.replace(/\n+$/, '')];
      const want = `${left.length.toLocaleString('en-US')} character${left.length === 1 ? '' : 's'}, ${left.filter((c) => !/\s/.test(c)).length} without spaces`;
      if (got !== want) { say(`${JSON.stringify(t)} counts ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); return; }
    }
  }
};
