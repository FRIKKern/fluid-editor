// scripts/cases/chrome/paste-md-linear.mjs: a plain-text paste (paste-md.js) asks whether the text has bold words in
// linear time. Bold was found with /(\*\*|__)(?=\S)[^\n]*?\S\1/, which ran to the line's end from every ** or __, so a
// line of 25,000 unclosed **a took seconds. Every text reads as before.
import { looksMarkdown, mdToText } from '../../../app/src/paste-md.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`paste-md linear: ${what}`);
  const j = (v) => JSON.stringify(v.length > 40 ? `${v.slice(0, 12)}… (${v.length})` : v);

  for (const [text, want] of [
    ['**a**', true], ['__a__', true], ['**ab**', true], ['x **bold** y', true], ['****', false], ['*****', true],
    ['_____', true], ['** a**', false], ['**a **', false], ['**a__', false], ['__a**', false], ['**a\n**', false],
    ['**a\r**', false], ['**a b**', true], ['** a**', false], ['a **b** __c', true], ['**a **b**', true],
    ['**', false], ['***', false], ['**a', false], ['a**', false], ['', false], ['plain words', false],
    ['# Title', true], ['- item', true], ['1. one', true], ['> quote', true], ['```', true], ['#Title', false],
    ['**a\n**b**', true], ['**a\n__b**', false], ['**😀**', true], ['**\uD800**', true],
    [`**a${' '.repeat(1000)}`, false], [`${'**a '.repeat(1000)}b**`, true], [`${'__a '.repeat(1000)}`, false],
  ]) {
    const got = looksMarkdown(text);
    if (got !== want) say(`looksMarkdown(${j(text)}) is ${got}, want ${want}`);
  }
  for (const [text, want] of [[undefined, false], [null, false], [0, false], [new String('**a**'), true], [new String(''), false]]) {
    if (looksMarkdown(text) !== want) say(`looksMarkdown(${String(text)}) is ${looksMarkdown(text)}, want ${want}`);
  }
  if (mdToText('plain words') !== '') say(`mdToText of plain words is ${JSON.stringify(mdToText('plain words'))}`);
  if (mdToText(`${'**a '.repeat(1000)}`) !== '') say('mdToText of 1,000 unclosed **a is not empty');

  const N = 25000;
  for (const [what, read, want] of [
    ['looksMarkdown of 25,000 unclosed **a', () => looksMarkdown('**a '.repeat(N)), false],
    ['looksMarkdown of 25,000 unclosed __a', () => looksMarkdown('__a '.repeat(N)), false],
    ['looksMarkdown of 25,000 unclosed **a then a close', () => looksMarkdown(`${'**a '.repeat(N)}b**`), true],
    ['mdToText of 25,000 unclosed **a', () => mdToText('**a '.repeat(N)), ''],
  ]) {
    const t = performance.now();
    const got = read();
    const ms = performance.now() - t;
    if (got !== want) say(`${what} is ${JSON.stringify(got).slice(0, 40)}, want ${JSON.stringify(want)}`);
    if (ms > 600) say(`${what} took ${Math.round(ms)} ms`);
  }
};
