// scripts/cases/chrome/md-alert-fold-linear.mjs: a Markdown alert's first line (md-alert-fold.js alertHead) is read in one
// pass. It was read whole as /^\s*\[!([a-z]+)\]([+-]?)(?:[ \t]+(.*?))?\s*$/i, whose lazy title tried \s*$ at each of its
// places, so a title with a long run of spaces inside took the square of the run's length (100,000 spaces: about 6 s), and
// a line break after a run of spaces tried every shorter run too (2,500 spaces: about 3 s, 4,000: about 19 s). Every line
// reads as before.
import { alertHead } from '../../../app/src/md-alert-fold.js';

const SPACES = ' '.repeat(100000);
const TABS = ' \t'.repeat(50000);

export default ({ errors }) => {
  const same = (what, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`md alert fold linear: ${what}: got ${JSON.stringify(got)?.slice(0, 120)}, want ${JSON.stringify(want)?.slice(0, 120)}`);
  };
  const fast = (what, line, want) => {
    const t = performance.now();
    const got = alertHead(line);
    const ms = performance.now() - t;
    if (ms > 1000) errors.push(`md alert fold linear: ${what} (${line.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  fast('100,000 spaces inside the title', `[!NOTE] a${SPACES}x`, { kind: 'note', title: `a${SPACES}x`, fold: null });
  fast('100,000 spaces and tabs inside a folded title', `[!TIP]- a${TABS}b `, { kind: 'tip', title: `a${TABS}b`, fold: 'shut' });
  fast('2,500 spaces then a line break in the title', `[!NOTE]${' '.repeat(2500)}x\ny`, null);
  fast('100,000 spaces after the marker', `[!WARNING]+${SPACES}`, { kind: 'warning', title: null, fold: 'open' });

  same('a title after the marker', alertHead('[!TIP] Packing list'), { kind: 'tip', title: 'Packing list', fold: null });
  same('a minus folds it shut', alertHead('[!NOTE]-'), { kind: 'note', title: null, fold: 'shut' });
  same('a plus and a title, any case', alertHead('  [!warning]+ Mind the gap \t'), { kind: 'warning', title: 'Mind the gap', fold: 'open' });
  same('tabs before the title, white space after', alertHead('[!CAUTION]\t\tHot \n'), { kind: 'caution', title: 'Hot', fold: null });
  same('a line break ends the marker line', alertHead('[!NOTE]\n'), { kind: 'note', title: null, fold: null });
  same('a line break inside the title is not a marker', alertHead('[!NOTE] a\r\nb'), null);
  same('a no-break space is no title gap', alertHead('[!NOTE] Title'), null);
  same('a word straight after the marker is not a marker', alertHead('[!NOTE]x'), null);
  same('an unknown kind', alertHead('[!FOO] x'), null);
  same('a dollar title kept as typed', alertHead('[!TIP] $& $1'), { kind: 'tip', title: '$& $1', fold: null });
  same('missing and non-string lines', [alertHead(null), alertHead(undefined), alertHead(0), alertHead({ toString: () => '[!tip] Hi' })], [null, null, null, { kind: 'tip', title: 'Hi', fold: null }]);
};
