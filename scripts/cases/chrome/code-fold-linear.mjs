// scripts/cases/chrome/code-fold-linear.mjs: an HTML Code block's folds (code-fold.js foldRanges) read many open tags and
// then many close tags in one pass. Each close tag used to copy every open tag's name to look for its own, so a close
// that matched none read the whole stack: 20,000 <div> lines and then 20,000 </x> lines took about 3 s and froze the
// view on every key. A close now finds its open tag by name. Folds, their order and their ends read as before.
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
