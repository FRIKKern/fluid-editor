// scripts/cases/chrome/stack-fields-linear.mjs: a value typed in a Stack's Design panel (stack-fields.js) reads in one
// pass. Its number was \d+\.?\d*, so digits with no dot could split between \d+ and \d* every way; a long run of digits
// that is no value (40,000 then x) took about 3 s for Padding and 2 s for Size, and time grew with the square of the
// length. The values read as before: the S3 reads, the words that keep the last value, and a number past a finite length.
import { stackGapValue, stackPadValue, kidSizeValue } from '../../../app/src/stack-fields.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`stack fields linear: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fast = (what, read, raw, want) => {
    const t = performance.now();
    const got = read(raw);
    const ms = performance.now() - t;
    if (ms > 300) errors.push(`stack fields linear: ${what} (${raw.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const d = (n) => '1'.repeat(n);

  // Long typed text, each no value or a value past a finite length: null keeps the last value.
  fast('padding, 40,000 digits then x', stackPadValue, `${d(40000)}x`, null);
  fast('padding, 40,000 digits then pxx', stackPadValue, `${d(40000)}pxx`, null);
  fast('padding, 20,000 digits, a dot, 20,000 digits then x', stackPadValue, `${d(20000)}.${d(20000)}x`, null);
  fast('padding, 40,000 digits then a second dot', stackPadValue, `${d(40000)}.5.`, null);
  fast('padding, 40,000 digits and px', stackPadValue, `${d(40000)}px`, null);
  fast('padding, a dot then 40,000 digits then x', stackPadValue, `.${d(40000)}x`, null);
  fast('size, 40,000 digits then x', kidSizeValue, `${d(40000)}x`, null);
  fast('size, 40,000 digits then %%', kidSizeValue, `${d(40000)}%%`, null);
  fast('size, 20,000 digits, a dot, 20,000 digits then x', kidSizeValue, `${d(20000)}.${d(20000)}x`, null);
  fast('padding, 40,000 spaces round 12', stackPadValue, `${' '.repeat(20000)}12${' '.repeat(20000)}`, '12px');
  fast('size, 40,000 zeros then 5%', kidSizeValue, `${'0'.repeat(40000)}5%`, '5%');
  fast('padding, 40,000 zeros, a dot, 40,000 zeros then 25em', stackPadValue, `${'0'.repeat(40000)}.${'0'.repeat(40000)}25em`, '0em');
  fast('gap, 40,000 digits then x', stackGapValue, `${d(40000)}x`, null);
  fast('gap, 40,000 zeros then 7px', stackGapValue, `${'0'.repeat(40000)}7px`, 7);

  // The short reads the old number gave, unchanged.
  for (const [raw, want] of [['30', '30px'], ['2em', '2em'], ['2EM', '2em'], ['5.', '5px'], ['.5', '0.5px'], ['05', '5px'], ['1.25rem', '1.25rem'],
    ['10dvh', '10dvh'], ['3cqmin', '3cqmin'], ['50%', '50%'], ['.', null], ['..', null], ['1.2.3', null], ['1..2', null], ['', null],
    ['5abc', null], ['5 px', null], ['5e3', null], ['-5', null], ['\u0663', null], ['\uff15', null], ['5px\u00a0', '5px']]) same(`padding typed ${JSON.stringify(raw)}`, stackPadValue(raw), want);
  for (const [raw, want] of [['200', '200px'], ['50%', '50%'], ['120PX', '120px'], [' 75 ', '75px'], ['0.5', '0.5px'], ['.5', '0.5px'], ['5.', '5px'],
    ['fill', 'Fill'], ['HUG', 'Hug'], ['2em', null], ['.', null], ['1.2.3', null], ['5%%', null]]) same(`size typed ${JSON.stringify(raw)}`, kidSizeValue(raw), want);
};
