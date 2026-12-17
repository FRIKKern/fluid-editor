// scripts/cases/chrome/step-words-linear.mjs: the Undo step names cut a block's or a section's words (step-words.js cut)
// in one pass. The cut words lost their last spaces and , . ; : ! ? - with /[\s,.;:!?-]+$/, which tried every start in a
// run of them and read on to the run's end, so a cut ending in a long run with a letter after it took the square of the
// run's length: 100,000 dots took about 6 s. Read back from the end, the run costs one pass. Every cut reads as before.
import { cut } from '../../../app/src/step-words.js';

const DOTS = 100000;
const MARKS = ',.;:!?-'.repeat(15000);

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`step words linear: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fast = (what, text, n, want) => {
    const t = performance.now();
    const got = cut(text, n);
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`step words linear: ${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  fast('100,000 dots with a letter after', `${'.'.repeat(DOTS)}xx`, DOTS + 1, `${'.'.repeat(DOTS)}x\u2026`);
  fast('105,000 mixed marks with a letter after', `Hi${MARKS}xy`, MARKS.length + 3, `Hi${MARKS}x\u2026`);
  fast('100,000 dashes cut before their letter', `${'-'.repeat(DOTS)}xyz`, DOTS, '\u2026');

  same('plain words cut at a space, the comma dropped', cut('Welcome to Fluid Engine, the editor'), 'Welcome to Fluid\u2026');
  same('a short text is not cut', cut('Short'), 'Short');
  same('spaces read as one and trimmed', cut('  a \n\t b  '), 'a b');
  same('marks before the last space dropped', cut('Hello, world. Again and again', 13), 'Hello\u2026');
  same('a dash run before the last space dropped', cut('One - two -- three', 9), 'One\u2026');
  same('marks with no space after stay up to the cut', cut('a!?!?!?!?b', 8), 'a\u2026');
  same('dots and spaces before the last space dropped', cut('Stop.  ...  Go on', 8), 'Stop\u2026');
  same('only marks before the cut leave the ellipsis alone', cut('----------xyz', 5), '\u2026');
  same('an emoji is not cut in half', cut(`x${'\uD83D\uDE00'.repeat(3)}`, 4), 'x\uD83D\uDE00\u2026');
  same('empty and missing text', [cut(''), cut(null), cut(undefined)].join('|'), '||');
};
