// scripts/cases/chrome/smart-apostrophe-year.mjs: a digit typed straight after an opening single mark at the start or after
// a space makes that mark the apostrophe (the ’90s), taking the mark in so Backspace gives back what was typed; a letter
// leaves the opening mark, as do quotes after a word. English, German and French sets alike.
import { smartEdit } from '../../../app/src/text-smartpunct.js';

export default function ({ errors }) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [what, ok] of [
    ["smartEdit('the ‘', '9', 'en') is { text: '’9', take: 2 }", same(smartEdit('the ‘', '9', 'en'), { text: '’9', take: 2 })],
    ["smartEdit('‘', '9', 'en') is { text: '’9', take: 2 }", same(smartEdit('‘', '9', 'en'), { text: '’9', take: 2 })],
    ["smartEdit('say ‘', 'h', 'en') is null", smartEdit('say ‘', 'h', 'en') === null],
    ["smartEdit('(‘', '9', 'en') is null", smartEdit('(‘', '9', 'en') === null],
    ["smartEdit('the 1', '9', 'en') is null", smartEdit('the 1', '9', 'en') === null],
    ["smartEdit('die ‚', '9', 'de') is { text: '’9', take: 2 }", same(smartEdit('die ‚', '9', 'de'), { text: '’9', take: 2 })],
    ["smartEdit('sag ‚', 'h', 'de') is null", smartEdit('sag ‚', 'h', 'de') === null],
    ["smartEdit('les ‹\\u00a0', '9', 'fr') is { text: '’9', take: 3 }", same(smartEdit('les ‹ ', '9', 'fr'), { text: '’9', take: 3 })],
    ["smartEdit('dit ‹\\u00a0', 'h', 'fr') is null", smartEdit('dit ‹ ', 'h', 'fr') === null],
    ["smartEdit('the ', \"'\", 'en') still opens with '‘'", smartEdit('the ', "'", 'en')?.text === '‘'],
  ]) if (!ok) errors.push(`Smart apostrophe before a year: ${what}`);
}
