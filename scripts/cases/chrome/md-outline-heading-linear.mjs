// scripts/cases/chrome/md-outline-heading-linear.mjs: the Markdown Outline (md-outline-move.js) reads a heading line in
// one pass. Its heading pattern tried every end of the lazy heading text against the rest of the line, so a long run
// of spaces or tabs inside a heading took time with its square: 40,000 took about 3 s on every read of the Outline.
// Levels, texts, closing #s and lines that are no heading read as before.
import { headingsOf } from '../../../app/src/md-outline-move.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`md outline heading linear: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fast = (what, source, want) => {
    const t = performance.now();
    const got = headingsOf(source);
    const ms = performance.now() - t;
    if (ms > 1000) errors.push(`md outline heading linear: ${what} (${source.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const n = 40000, sp = ' '.repeat(n), tab = '\t'.repeat(n);
  fast('40,000 spaces inside a heading', `# a${sp}b`, [{ line: 0, level: 1, text: `a${sp}b` }]);
  fast('40,000 tabs inside a heading', `## a${tab}b`, [{ line: 0, level: 2, text: `a${tab}b` }]);
  fast('40,000 spaces before closing #s', `### a${sp}#${sp}b`, [{ line: 0, level: 3, text: `a${sp}#${sp}b` }]);
  fast('40,000 spaces and tabs around closing #s', `# a${sp}##${tab}`, [{ line: 0, level: 1, text: 'a' }]);
  fast('a heading of 40,000 #s after a space', `# ${'#'.repeat(n)}`, [{ line: 0, level: 1, text: '#'.repeat(n) }]);
  fast('2,000 headings of 20 spaces each', `# a${' '.repeat(20)}b\n`.repeat(2000), Array.from({ length: 2000 }, (_, line) => ({ line, level: 1, text: `a${' '.repeat(20)}b` })));

  same('levels, closing #s and trailing spaces', headingsOf('# One\n## Two ##\n### Three #  \n#### Four\t#\t\n##### Five#\n###### Six'),
    [{ line: 0, level: 1, text: 'One' }, { line: 1, level: 2, text: 'Two' }, { line: 2, level: 3, text: 'Three' }, { line: 3, level: 4, text: 'Four' }, { line: 4, level: 5, text: 'Five#' }, { line: 5, level: 6, text: 'Six' }]);
  same('seven #s, no space after the #s, four spaces before them: no heading', headingsOf('####### Seven\n#Tight\n    # Code'), []);
  same('up to three spaces before the #s', headingsOf('   # Three'), [{ line: 0, level: 1, text: 'Three' }]);
  same('an empty heading and one of only spaces are left out', headingsOf('#\n##   \n# Kept'), [{ line: 2, level: 1, text: 'Kept' }]);
  same('a heading of only #s after its space keeps them', headingsOf('# #\n# ##'), [{ line: 0, level: 1, text: '#' }, { line: 1, level: 1, text: '##' }]);
  same('a line break other than \\n inside a heading: no heading', headingsOf('# a\u2028b\n# c\u2029\n# d'), [{ line: 2, level: 1, text: 'd' }]);
  same('a no-break space is text, trimmed at the ends', headingsOf('# \u00a0a\u00a0'), [{ line: 0, level: 1, text: 'a' }]);
  same('a heading in a code fence is none', headingsOf('```\n# no\n```\n# Yes'), [{ line: 3, level: 1, text: 'Yes' }]);
  same('a Setext heading still reads', headingsOf('Title\n===\n\nSub\n---'), [{ line: 0, level: 1, text: 'Title' }, { line: 3, level: 2, text: 'Sub' }]);
  same('empty text', headingsOf(''), []);
};
