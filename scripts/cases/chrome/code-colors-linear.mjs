// scripts/cases/chrome/code-colors-linear.mjs: the Code Editor view's colour swatch (code-colors.js) finds the colour
// at the caret in an HTML text in linear time. Style tag bodies were found with /<style\b[^>]*>([\s\S]*?)(?:<\/style|$)/gi,
// which scanned to the end of the text from every <style with no > after it: 40,000 <style took about 4 s. Every text
// reads as before: a body from the first > to the next </style in any case or to the end, <stylex and <style_ not a
// tag, style attributes, CSS mode, and a text that is not a string (a Symbol too) read as String() reads it.
import { colourAt } from '../../../app/src/code-colors.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`code colours linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  const hex = (from, rgb, form = 'hex3', upper = false) => ({ from, to: from + (form === 'hex3' ? 4 : 7), rgb, form, upper });
  const ABC = [170, 187, 204];

  for (const [text, at, want, lang = 'html'] of [
    ['<style>a{color:#abc}</style>', 17, hex(15, ABC)],
    ['<style>a{color:#abc}</style>', 15, hex(15, ABC)],
    ['<style>a{color:#abc}</style>', 19, hex(15, ABC)],
    ['<style>a{color:#abc}</style>', 6, null],
    ['<STYLE media="x">a{color:#ABC}</Style>', 28, hex(25, ABC, 'hex3', true)],
    ['<style\n>a{color:#abc}', 17, hex(16, ABC)],
    ['<style>a{color:#abc}</style', 17, hex(15, ABC)],
    ['<style>a{x:1}</STYLE >b{color:#abc}', 30, null],
    ['<stylex>a{color:#abc}</stylex>', 18, null],
    ['<style_>a{color:#abc}', 18, null],
    ['<style1>a{color:#abc}', 18, null],
    ['<style->a{color:#abc}', 18, hex(16, ABC)],
    ['<ſtyle>a{color:#abc}', 17, null],
    ['<<style>a{color:#abc}', 17, hex(16, ABC)],
    ['<style a{color:#abc}', 17, null],
    ['<style>#abc{}</style>', 9, null],
    ['<style>a{color:#abc}</styl', 17, hex(15, ABC)],
    ['<style>a{x:1}</style><style>b{color:#abc}</style>', 38, hex(36, ABC)],
    ['<style>a{x:1}</style>b{color:#abc}', 31, null],
    ['<style>a{x:1}</style>b{color:#abc}<style>', 31, null],
    ['<style>a{color:rgb(1, 2, 3)}</style>', 20, { from: 15, to: 27, rgb: [1, 2, 3], form: 'rgb', name: 'rgb', alpha: null, comma: true }],
    ['<p style="color:#abc">', 18, hex(16, ABC)],
    ["<style><p style='color:#a0b0c0'>", 26, hex(23, [160, 176, 192], 'hex6')],
    ['a{color:#abc}', 10, hex(8, ABC), 'css'],
    ['<style>a{color:#abc}</style>', 17, null, 'js'],
    ['', 0, null],
  ]) {
    const got = colourAt(text, at, lang);
    if (j(got) !== j(want)) say(`colourAt(${short(text)}, ${at}, ${lang}) is ${j(got)}, want ${j(want)}`);
  }

  // Not a string: read as String() reads it (a Symbol too), the offset compared as before.
  const box = { toString: () => '<style>a{color:#abc}' };
  if (j(colourAt(box, 17, 'html')) !== j(hex(15, ABC))) say('an object with toString is not read as its string');
  if (j(colourAt(['<style>a{color:#abc}', ''], 17, 'html')) !== j(hex(15, ABC))) say('an array is not read as its string');
  if (colourAt(null, 0, 'html') !== null || colourAt(undefined, 0, 'html') !== null) say('null or undefined gives a colour');
  if (j(colourAt('<style>a{color:#abc}', '17', 'html')) !== j(hex(15, ABC))) say('an offset of "17" is not read as 17');
  let reads = 0;
  const off = { valueOf: () => { reads++; return 32; } };
  if (j(colourAt('<style></style><style>a{color:#abc}', off, 'html')) !== j(hex(30, ABC)) || reads !== 6) say(`an offset object gives another colour or is read ${reads} times, want 6`);
  let got = null;
  try { got = colourAt(Symbol('<style>a{color:#abc}'), 24, 'html'); } catch (e) { got = e; }
  if (j(got) !== j(hex(22, ABC))) say(`a Symbol text gives ${got}, want it read as String() reads it`);

  const N = 40000;
  for (const [what, text, at, want] of [
    ['a style attribute and 40,000 <style', `<p style="color:#abc">${'<style'.repeat(N)}`, 18, hex(16, ABC)],
    ['40,000 <STYLE  with no >', `${'<STYLE '.repeat(N)}#abc`, N * 7 + 1, null],
    ['a colour off any tag and 40,000 <Style\t', `a{color:#abc}${'<Style\t'.repeat(N)}`, 10, null],
    ['40,000 <style> bodies, the last with a colour', `${'<style>a{x:1}</style>'.repeat(N)}<style>a{color:#abc}`, N * 21 + 17, hex(N * 21 + 15, ABC)],
    ['one <style> and 40,000 </styl', `<style>${'</styl'.repeat(N)}a{color:#abc}`, N * 6 + 17, hex(N * 6 + 15, ABC)],
    ['40,000 <stylex>', `${'<stylex>'.repeat(N)}<style>a{color:#abc}`, N * 8 + 17, hex(N * 8 + 15, ABC)],
  ]) {
    const t = performance.now();
    const got = colourAt(text, at, 'html');
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`colourAt of ${what} is ${j(got)}, want ${j(want)}`);
    if (ms > 800) say(`colourAt of ${what} took ${Math.round(ms)} ms`);
  }
};
