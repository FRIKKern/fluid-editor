// scripts/cases/chrome/menu-marks-linear.mjs: Menu's Marks row (menu-marks.js) reads the caret's item's name line in one
// pass. It used to strip trailing spaces and look for the last bracket group with regexes that, at every space of a long
// run, read on to the run's end, ran the group regex over the whole line again for every group it took off, and kept each
// mark once with indexOf, so time grew with the square of the line: a name line with 40,000 spaces before its last word
// took about 9 s, and one with 20,000 '(V)' groups about 20 s, on every key press in the Menu text. Marks, the text a
// press writes and where the caret goes read as before.
import { marksAt, toggleMark } from '../../../app/src/menu-marks.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`menu marks linear: ${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const fast = (what, text, caret, marks, mark, written) => {
    const t = performance.now();
    const got = marksAt(text, caret), toggled = toggleMark(text, caret, mark);
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`menu marks linear: ${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    same(`${what}: marks`, got, marks);
    same(`${what}: ${mark} pressed writes`, toggled && toggled.text === written, true);
  };
  const run = ' '.repeat(40000);
  fast('40,000 spaces before the last word', `Soup${run}x`, 0, [], 'S', `Soup${run}x (S)`);
  fast('40,000 spaces before a lone )', `Soup${run})`, 0, [], 'S', `Soup${run}) (S)`);
  fast('40,000 spaces inside a group', `Soup (V${run})`, 0, [], 'S', `Soup (V${run}) (S)`);
  fast('40,000 trailing spaces after a group', `Soup (V)${run}`, 0, ['V'], 'V', 'Soup');
  fast('20,000 (V) groups', `Soup${' (V)'.repeat(20000)}`, 0, ['V'], 'S', 'Soup (V, S)');
  fast('40,000 V and 40,000 GF in one group', `Soup (${'V, '.repeat(40000)}${'GF, '.repeat(40000)}N)`, 0, ['V', 'GF', 'N'], 'GF', 'Soup (V, N)');
  const long = `Pizzas\n------\nMargherita (GF)\n${'Tomato, basil\n'.repeat(40000)}$12`;
  fast('the caret 40,000 lines under its item', long, long.length, ['GF'], 'V', long.replace('Margherita (GF)', 'Margherita (GF, V)'));

  const at = (text, caret = 0) => marksAt(text, caret);
  same('two groups and one group read alike', [at('Soup (V) (GF)'), at('Soup (V, GF)'), at('Soup (v,gf)'), at('Soup(V)')], [['V', 'GF'], ['V', 'GF'], ['V', 'GF'], ['V']]);
  same('a group with a word that is no mark stays in the words', [at('Soup (add)'), at('Soup (V) (X)'), at('Soup (X) (V)'), at('Soup (ABCD)')], [[], [], ['V'], []]);
  same('a group that is all the line holds stays in the words', [at('(V)'), at('  (V)'), at('(GF) (V)')], [[], [], ['V']]);
  same('spaces at a group\'s ends, empty marks and nested brackets', [at('Soup ( V)'), at('Soup (V )'), at('Soup (,V)'), at('Soup (V,)'), at('Soup ((V))'), at('Soup ((V)')], [[], [], [], [], [], ['V']]);
  same('a mark twice is kept once, in first order', [at('Soup (V, V)'), at('Soup (GF) (V) (gf)'), at('Soup (V) \t(GF)　')], [['V'], ['GF', 'V'], ['V', 'GF']]);
  same('a heading and a blank line take no marks', [at('Pizzas\n------\n\nMargherita (V)', 2), at('\n(V)', 0)], [null, null]);
  same('a press puts the mark on, then takes it off, the caret kept',
    [toggleMark('Soup (V)  \nHot', 12, 'GF'), toggleMark('Soup (V, GF)\nHot', 14, 'V')],
    [{ text: 'Soup (V, GF)\nHot', caret: 14, marks: ['V', 'GF'] }, { text: 'Soup (GF)\nHot', caret: 11, marks: ['GF'] }]);
};
