// scripts/cases/chrome/font-weights-linear.mjs: Export HTML's font styles (export-font-weights.js) read the page's CSS in
// one pass. usedStyles took the CSS apart with regexes that, from every character of a run they could not finish, read on
// to its end: a stylesheet whose last rule is unclosed (Custom CSS cut off inside a long data: URL), unclosed /*, or
// <style with no > or </style>, so time grew with the square of the run: an 80,000 character data: URL after an unclosed { took about
// 7.6 s on every Export HTML or Export Site. keptRules looked up each rule's family among every family the page names and
// compared each dropped rule with every other, so 4,000 rules of 4,000 families took about 5.6 s; and it tested each rule
// against every key of its family, so 8,000 rules over 8,000 keys took 1.7 to 5.4 s. Weights, italics and the rules kept
// read as before.
import { usedStyles, keepRule, keptRules } from '../../../app/src/export-font-weights.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`font weights linear: ${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const fast = (what, size, run, want) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`font weights linear: ${what} (${size}) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const data = 'A'.repeat(100000);
  fast('a <style> whose last rule is unclosed', '100,000 character data: URL',
    () => usedStyles(`<style>h1{font-family:Poppins;font-weight:600}em{font-style:italic}body{background:url(data:image/png;base64,${data})</style><h1>Hi</h1>`),
    { Poppins: ['400', '400i', '600'] });
  fast('site.css ending in an unclosed rule', '100,000 character data: URL',
    () => usedStyles('<p>x</p>', `p{font-family:Lato}h2{font-weight:300}.hero{background:url(data:image/png;base64,${data})`),
    { Lato: ['300', '400'] });
  fast('100,000 unclosed /* before a rule', '300,000 characters',
    () => usedStyles(`<style>p{font-family:Lato}${'/* '.repeat(100000)}h2{font-weight:700}</style>`),
    { Lato: ['400', '700'] });
  fast('40,000 <style with no >', '240,000 characters',
    () => usedStyles(`<p style="font-family:'Open Sans';font-weight:500">x</p>${'<style'.repeat(40000)}`),
    { 'Open Sans': ['400', '500'] });
  fast('60,000 <style> with no </style>', '420,000 characters',
    () => usedStyles(`<style>p{font-family:Lato}</style>${'<style>'.repeat(60000)}h1{font-weight:800}`),
    { Lato: ['400'] });
  const rules = [], used = {};
  for (let i = 0; i < 2000; i++) {
    rules.push(`@font-face{font-family:'F${i}';font-weight:400}`, `@font-face{font-family:'F${i}';font-weight:700}`, `@font-face{font-family:'G${i}';font-weight:700}`);
    used[`F${i}`] = ['400'];
    used[`G${i}`] = ['400'];
  }
  fast('keptRules of 6,000 rules in 4,000 families', '6,000 rules',
    () => { const kept = keptRules(rules, used); return [kept.length, kept.slice(0, 3), kept.at(-1)]; },
    [4000, ["@font-face{font-family:'F0';font-weight:400}", "@font-face{font-family:'G0';font-weight:700}", "@font-face{font-family:'F1';font-weight:400}"], "@font-face{font-family:'G1999';font-weight:700}"]);

  const face700 = Array(4000).fill('@font-face{font-family:A;font-weight:700}');
  fast('keptRules of 4,000 rules over 4,000 copies of one key', '4,000 rules',
    () => { const kept = keptRules(face700, { A: Array(4000).fill('400') }); return [kept.length, kept.every((r, i) => r === face700[i])]; }, [4000, true]);
  const wide = Array.from({ length: 12000 }, (_, i) => `@font-face{font-family:A;font-weight:${i % 2 ? 701 : 700}}`);
  fast('keptRules of 12,000 rules over 12,000 keys', '12,000 rules',
    () => { const kept = keptRules(wide, { A: Array.from({ length: 12000 }, (_, i) => `${i % 2 ? 'x' : ''}${i}`) }); return [kept.length, kept.every((r) => r.endsWith(':700}'))]; }, [6000, true]);
  same('rules, comments and @font-face read as before', [
    usedStyles('<style>/* p{font-weight:900} */@media (min-width:1px){h1{font-family:Lato;font-weight:300}}@font-face{font-family:Lato;font-weight:100}</style>'),
    usedStyles('<STYLE media="all">a{font-family:Lato}</STYLE><styles>b{font-weight:900}</styles>'),
    usedStyles('<style>x{ {font-family:Lato}}{font-weight:600}</style>'),
    usedStyles('<style>p{font-family:Lato}/*/h1{font-weight:700}*/</style><style>q{font:italic 500 1em/2 Lato}</style>'),
    usedStyles('<style>a{font-family:Lato;font-weight:100}', 'b{font-family:Lato;font-weight:200}/* c{font-weight:900}'),
  ], [{ Lato: ['300', '400'] }, { Lato: ['400'] }, { Lato: ['400', '600'] }, { Lato: ['400', '500i'] }, { Lato: ['200', '400', '900'] }]);
  const face = (fam, w, it = '') => `@font-face{font-family:${fam};font-weight:${w}${it && `;font-style:${it}`}}`;
  same('keepRule takes a family in any case, the first named', [
    keepRule(face('POPPINS', 700), { poppins: ['400'], Poppins: ['700'] }), keepRule(face('Poppins', 700), { Poppins: ['400', '700'] }),
    keepRule(face('Poppins', 400, 'italic'), { Poppins: ['400'] }), keepRule(face('Poppins', '100 900', 'italic'), { Poppins: ['500i'] }),
    keepRule(face('Lato', 700), { Poppins: ['400'] }), keepRule('@font-face{font-weight:700}', { Poppins: ['400'] }),
    keepRule(face('Poppins', '900 100'), { Poppins: ['500'] }), keepRule(face('Poppins', 500), { Poppins: ['0x1f4', ' 700 '] }),
    keepRule(face('Poppins', 0), { Poppins: ['i'] }), keepRule(face('Poppins', 0, 'italic'), { Poppins: ['i'] }),
  ], [false, true, false, true, true, true, false, true, false, true]);
  same('keptRules keeps a family none of whose rules is used', keptRules(
    [face('A', 700), face('A', 400), face('B', 700), face('B', 800), face('c', 400, 'italic')], { A: ['400'], b: ['400'], C: ['400'] }),
  [face('A', 400), face('B', 700), face('B', 800), face('c', 400, 'italic')]);
};
