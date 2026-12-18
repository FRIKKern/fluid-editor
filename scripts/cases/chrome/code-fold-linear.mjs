// scripts/cases/chrome/code-fold-linear.mjs: an HTML Code block's folds (code-fold.js foldRanges) read many open tags and
// then many close tags in one pass. Each close tag used to copy every open tag's name to look for its own, so a close
// that matched none read the whole stack: 20,000 <div> lines and then 20,000 </x> lines took about 3 s and froze the
// view on every key. A close now finds its open tag by name. Folds, their order and their ends read as before.
// Each script or style with a // or /* comment looked for the comment's end through the rest of the text, so 40,000
// <script>/*x</script> took about 2.5 s; and a JavaScript regex with an open [ and no end read to the end of its line
// from every / after it, so 40,000 [/[ took about 4 s. The end is kept until it is passed, and a regex stops where an
// earlier one that found no end read in the same state.
import { foldRanges } from '../../../app/src/code-fold.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`code fold linear: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fold = (text) => [...foldRanges(text, 'html')];
  const fast = (what, text, folds) => {
    const t = performance.now();
    const got = foldRanges(text, 'html');
    const ms = performance.now() - t;
    if (ms > 1000) errors.push(`code fold linear: ${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    if (got.size !== folds) errors.push(`code fold linear: ${what}: ${got.size} folds, want ${folds}`);
  };
  fast('20,000 <div> lines, then 20,000 </x> lines', `${'<div>\n'.repeat(20000)}${'</x>\n'.repeat(20000)}`, 20000);
  fast('20,000 <a1>…<a20000> lines, then 20,000 </b> lines', `${Array.from({ length: 20000 }, (_, i) => `<a${i}>\n`).join('')}${'</b>\n'.repeat(20000)}`, 20000);
  fast('20,000 <div> lines, 20,000 </span> lines and one </div>', `${'<div>\n'.repeat(20000)}${'</span>\n'.repeat(20000)}</div>`, 20000);
  const lang = (l) => (what, text, folds) => {
    const t = performance.now();
    const got = foldRanges(text, l);
    const ms = performance.now() - t;
    if (ms > 1000) errors.push(`code fold linear: ${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    if (got.size !== folds) errors.push(`code fold linear: ${what}: ${got.size} folds, want ${folds}`);
  };
  fast('150,000 <script>//x</script> on one line', '<script>//x</script>'.repeat(150000), 0);
  fast('40,000 <script>/*x</script> on one line', '<script>/*x</script>'.repeat(40000), 0);
  fast('40,000 <style>/*x</style> on one line', '<style>/*x</style>'.repeat(40000), 0);
  lang('javascript')('40,000 [/[ on one line', '[/['.repeat(40000), 0);
  lang('javascript')('40,000 (/[ on one line, then a brace', `${'(/['.repeat(40000)}\n{\n}`, 1);
  const js = (text) => [...foldRanges(text, 'javascript')];
  same('a regex with [ ] reads / inside it', js('x = /[/]\n/;\n{\n}'), [[2, [13, 14]]]);
  same('a regex with no end is read as code', js('x = /[/\n{\n}\n'), [[1, [9, 10]]]);
  same('a / after one with no end still starts a regex', js('(/[/ (/a/ {\n}'), [[0, [11, 12]]]);
  same('a regex that ends after a [ ] holds the brace inside it', js('(/[/ ] {\n}/ {\n}'), [[0, [8, 9]], [1, [13, 14]]]);
  same('a \\ before a line end carries the regex on', js('(/a\\\n/ {\n}'), [[1, [8, 9]]]);
  same('a comment that runs past its script reads its end from the rest of the text', fold('<script>/*x\n</script>\n<p>\n*/\n</p>'), [[0, [8, 12]], [2, [25, 29]]]);
  same('comments in a script and a style', fold('<script>//a\n{\n}</script><style>/*\n*/b{\n}</style>'),
    [[1, [13, 14]], [0, [8, 15]], [3, [38, 39]], [2, [31, 40]]]);
  same('a CSS comment of several lines does not fold', [...foldRanges('a { /* x\n*/ }\n', 'css')], [[0, [3, 12]]]);
  const deep = foldRanges(`${'<div>\n'.repeat(20000)}${'</x>\n'.repeat(20000)}`, 'html');
  same('20,000 unclosed <div> each fold to the end', [...deep.values()].every(([from, to]) => to === 20000 * 6 + 20000 * 5 && from % 6 === 5), true);

  same('a close shuts the nearest open of its name and what it holds, innermost first',
    fold('<div>\n<p>\n<span>\n</div>\n'), [[2, [16, 17]], [1, [9, 17]], [0, [5, 17]]]);
  same('a close of no open tag changes nothing', fold('<div>\n</x>\n</div>'), [[0, [5, 11]]]);
  same('the nearest of two opens of one name closes first', fold('<div>\n<div>\n</div>\n</div>'), [[1, [11, 12]], [0, [5, 19]]]);
  same('a close after its open was shut finds none', fold('<b>\n<i>\n</b>\n</i>\n'), [[1, [7, 8]], [0, [3, 8]]]);
  same('names read in any case', fold('<DIV>\n<Span>\n</div>'), [[1, [12, 13]], [0, [5, 13]]]);
  same('an implied close (li, td, p) pops before the next opens', fold('<ul>\n<li>\na\n<li>\nb\n</ul>'),
    [[1, [9, 12]], [3, [16, 19]], [0, [4, 19]]]);
  same('an implied pop is not found again by a later close', fold('<p>\n<p>\nx\n</p>\n'), [[0, [3, 4]], [1, [7, 10]]]);
  same('void and self-closed tags and comments hold nothing', fold('<div>\n<br>\n<img/>\n<!-- </div> -->\n</div>'), [[0, [5, 34]]]);
  same('script and style fold as their own code', fold('<script>\nif (a) {\n}\n</script>\n<style>\na {\n}\n</style>'),
    [[1, [17, 18]], [0, [8, 20]], [5, [41, 42]], [4, [37, 44]]]);
  same('a tag named like a property of every object is just a name', fold('<valueOf>\nx\n</valueOf>\n<hasOwnProperty>\n</hasOwnProperty>'),
    [[0, [9, 12]], [3, [39, 40]]]);
  same('empty text', fold(''), []);
};
