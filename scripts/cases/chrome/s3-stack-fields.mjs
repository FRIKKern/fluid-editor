// S3: a value typed in a Stack's Design panel (app/src/stack-fields.js). The oracle's reads come first, from
// parity/findings/S3.json round3 gap and padding, so the rule checked is the one measured; then the text that is not a
// CSS value (a lone dot, two dots, a unit that is no length), which the old field stored as .px, 1.2.3px or 5abc and
// which now keeps the last value. The size reads are children.size: 200 and 50% (threeInARow w200, w50pct).
import { readFileSync } from 'node:fs';
import { stackGapValue, stackPadValue, kidSizeValue } from '../../../app/src/stack-fields.js';

export default ({ errors }) => {
  const r3 = JSON.parse(readFileSync(new URL('../../../parity/findings/S3.json', import.meta.url))).round3;
  const say = (what, raw, got, want) => { if (got !== want) errors.push(`S3 ${what} typed ${JSON.stringify(raw)}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };

  // Gap, every read: a value in px, or "keeps the last" (null here); fill spreads the children.
  let gapReads = 0;
  for (const [raw, read] of Object.entries(r3.gap)) {
    if (raw === 'fill') { say('gap', raw, stackGapValue(raw), 'fill'); gapReads++; continue; }
    const want = read === 'keeps the last' ? null : parseFloat(read);
    if (want !== null && !/^-?[\d.]+px$/.test(read)) { errors.push(`S3 gap read ${raw}: ${read} is neither px nor kept`); continue; }
    say('gap', raw, stackGapValue(raw), want);
    gapReads++;
  }
  if (gapReads < 8) errors.push(`S3 gap: ${gapReads} reads checked, want the 8 of S3.json round3 gap`);

  // Padding, every single-value read (30 is 30px, 2em stays 2em) and each of the typed pairs and fours.
  const pad = r3.padding;
  let padReads = 0;
  for (const [raw, read] of Object.entries(pad)) if (typeof read === 'string') { say('padding', raw, stackPadValue(raw), read); padReads++; }
  for (const raw of [...pad.two.typed, ...pad.four.typed]) { say('padding', raw, stackPadValue(raw), /^\d+$/.test(raw) ? `${raw}px` : raw); padReads++; }
  if (padReads < 8) errors.push(`S3 padding: ${padReads} reads checked, want 8`);
  // The four typed values, in the order the oracle writes them (top, left, bottom, right), give its padding.
  const [t, l, b, rt] = pad.four.typed.map(stackPadValue);
  say('padding four', pad.four.typed.join(' '), `${t} ${rt} ${b} ${l}`, pad.four.padding);
  say('padding two', pad.two.typed.join(' '), pad.two.typed.map(stackPadValue).join(' '), pad.two.padding);

  // A child's size: the reads (200, 50%), the words, and a unit's case.
  for (const [raw, want] of [['200', '200px'], ['50%', '50%'], ['fill', 'Fill'], ['HUG', 'Hug'], ['120px', '120px'], ['120PX', '120px'], [' 75 ', '75px'], ['0.5', '0.5px'], ['.5', '0.5px'], ['5.', '5px']]) say('size', raw, kidSizeValue(raw), want);

  // Not a CSS value: Padding and Size keep the last one. So does a number past a finite length: 400 digits are Infinity
  // to Number, which wrote Infinitypx.
  const huge = '9'.repeat(400);
  for (const raw of ['.', '..', '1.2.3', '1..2', '', 'abc', '-', '5 px', '5abc', '5e3', huge, `${huge}px`, `${huge}%`, `${huge}.5`]) {
    say('size', raw, kidSizeValue(raw), null);
    say('padding', raw, stackPadValue(raw), null);
  }
  // Gap reads the number its text starts with, as the oracle's 2em is 2px: 1.2.3 is 1.2 and 5abc is 5. Words, and a number
  // past a finite one, keep the last.
  for (const raw of ['.', '..', '', 'abc', 'px', huge, `${huge}px`]) say('gap', raw, stackGapValue(raw), null);
  for (const [raw, want] of [['1.2.3', 1.2], ['5abc', 5], ['12 px', 12]]) say('gap', raw, stackGapValue(raw), want);
  // A long number that is still finite is a value: Number writes it as CSS reads it.
  say('padding', `1${'0'.repeat(30)}`, stackPadValue(`1${'0'.repeat(30)}`), '1e+30px');
  // A size takes px or % only; padding takes any CSS length of Values and Units 4, its unit as CSS reads it.
  say('size', '3em', kidSizeValue('3em'), null);
  say('size', '10dvh', kidSizeValue('10dvh'), null);
  for (const [raw, want] of [['3REM', '3rem'], ['10vw', '10vw'], ['2.5%', '2.5%'], ['007', '7px'], ['10dvh', '10dvh'], ['5SVW', '5svw'], ['1.5lh', '1.5lh'],
    ['20cqw', '20cqw'], ['3lvmax', '3lvmax'], ['2dvb', '2dvb'], ['4vi', '4vi'], ['1rlh', '1rlh'], ['2cqmin', '2cqmin'], ['1cap', '1cap'], ['2ric', '2ric'], ['3rex', '3rex'], ['6Q', '6q']]) say('padding', raw, stackPadValue(raw), want);
  for (const raw of ['5vx', '5dvx', '5cq', '5deg', '5s', '5fr']) say('padding', raw, stackPadValue(raw), null);
};
