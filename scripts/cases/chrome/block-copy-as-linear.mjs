// scripts/cases/chrome/block-copy-as-linear.mjs: Copy as (block-copy-as.js) tells whether the chosen blocks hold anything
// to copy in linear time. hasCopy took every rule out with /^\s*-{3,}\s*$/gm, whose \s* ran on to the end of the text from
// every line of a long run of blank lines (\s takes line breaks too), so a Code block of 80,000 blank lines took about 4 s
// and time grew with the square of the run. The rules are now found in one pass; the answer is the same for every text:
// rules alone, rules among blank lines, a rule with words on its line, too few dashes, \r, \u2028 and other spaces.
import { copyAsMarkdown, hasCopy } from '../../../app/src/block-copy-as.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`block copy as linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  // The answer as main gave it: the Markdown with every rule taken out, trimmed, not empty.
  const was = (blocks) => !!copyAsMarkdown(blocks, {}).replace(/^\s*-{3,}\s*$/gm, '').trim();
  const md = (text) => [{ id: 'm', type: 'markdown', text }];

  for (const [text, want] of [
    ['', false], ['---', false], ['--', true], ['- - -', true], ['-----', false], ['x', true],
    ['---\n---', false], ['--- ---', true], ['---x', true], ['x---', true], ['---\n\n \n---', false],
    ['---\n--\n---', true], ['---\r\n---', false], ['---\r---', false], ['---\u2028---', false], ['---\u2029 ---', false],
    ['---\u00a0---', true], ['---\u00a0\n\u00a0---', false], ['\u00a0---\t\v\f\n---', false], ['---\ufeff\n\ufeff---', false],
    ['---\u200b', true], ['---\u180e', true], ['--- \n x', true], ['x \n ---', true], ['---\n-\n---', true],
  ]) {
    const got = hasCopy(md(text), {}), old = was(md(text));
    if (got !== want || old !== want) say(`hasCopy of ${short(text)} is ${got} (main ${old}), want ${want}`);
  }

  // Blocks as the editor holds them: a Line, a Spacer, a Text, a Code block, a value that is not a string.
  for (const [what, blocks, want] of [
    ['no blocks', [], false], ['null', null, false], ['a Line', [{ id: 'l', type: 'line' }], false],
    ['a Line and a Spacer', [{ id: 'l', type: 'line' }, { id: 's', type: 'spacer' }], false],
    ['a Line and a Text', [{ id: 'l', type: 'line' }, { id: 't', type: 'text', html: '<p>Hi</p>' }], true],
    ['a blank Code block', [{ id: 'c', type: 'code', code: '\n\n' }], true],
    ['Markdown text that is an object', md({ toString: () => '---\n\n---' }), false],
    ['Markdown text that is a Symbol', md(Symbol('x')), true],
  ]) {
    const got = hasCopy(blocks, {});
    if (got !== want) say(`hasCopy of ${what} is ${got}, want ${want}`);
  }
  // A block that throws throws the same as before, from copyAsMarkdown.
  {
    const bad = [{ id: 'b', get type() { throw new RangeError('no type'); } }];
    let got = null;
    try { hasCopy(bad, {}); } catch (e) { got = `${e.name}: ${e.message}`; }
    if (got !== 'RangeError: no type') say(`hasCopy of a block whose type throws gave ${j(got)}`);
  }

  // Seeded fuzz against main's regex: short texts of dashes, spaces, line breaks and words, one block and several.
  let seed = 20261218;
  const rnd = (n) => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (((t ^ (t >>> 14)) >>> 0) % n); };
  const ABC = ['-', '-', '-', ' ', '\n', '\n', '\r', '\t', '\u2028', '\u00a0', '\ufeff', '\u200b', 'a'];
  let off = 0;
  for (let i = 0; i < 20000; i++) {
    const blocks = [];
    for (let b = 1 + rnd(3); b > 0; b--) { let s = ''; for (let k = rnd(24); k > 0; k--) s += ABC[rnd(ABC.length)]; blocks.push(rnd(5) ? { id: `m${b}`, type: 'markdown', text: s } : { id: `l${b}`, type: 'line' }); }
    const got = hasCopy(blocks, {}), want = was(blocks);
    if (got !== want && off++ < 5) say(`hasCopy of ${short(copyAsMarkdown(blocks, {}))} is ${got}, main ${want}`);
  }
  if (off) say(`${off} of 20,000 fuzzed texts differ from main`);

  // Long texts: the first three took about 4 to 11 s each on main.
  const N = 80000;
  for (const [what, blocks, want] of [
    ['a Code block of 80,000 blank lines', [{ id: 'c', type: 'code', code: `${'\n'.repeat(N)}x` }], true],
    ['a Code block of 80,000 lines of a space', [{ id: 'c', type: 'code', code: ' \n'.repeat(N) }], true],
    ['a word, 80,000 blank lines and two dashes', md(`x${' \n'.repeat(N)}--`), true],
    ['two rules around 80,000 blank lines', md(`---${' \n'.repeat(N)}---`), false],
    ['a rule, 80,000 blank lines and a word', md(`---${'\r\n'.repeat(N)}x`), true],
    ['80,000 lines of two dashes', md('--\n \n'.repeat(N)), true],
    ['80,000 Lines', Array.from({ length: N }, (_, i) => ({ id: `l${i}`, type: 'line' })), false],
  ]) {
    const t = performance.now();
    const got = hasCopy(blocks, {});
    const ms = performance.now() - t;
    if (got !== want) say(`hasCopy of ${what} is ${got}, want ${want}`);
    if (ms > 800) say(`hasCopy of ${what} took ${Math.round(ms)} ms`);
  }
};
