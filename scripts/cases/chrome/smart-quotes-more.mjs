// scripts/cases/chrome/smart-quotes-more.mjs: smart punctuation's quotes for Danish » « and › ‹, Ukrainian « » and „ “,
// and a region's own set looked up before its language's: de-CH and de-LI write « » and ‹ ›, de-AT keeps „ “.
import { quotesFor } from '../../../app/src/smart-quotes.js';
import { smartEdit } from '../../../app/src/text-smartpunct.js';

export default function ({ errors }) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [what, ok] of [
    ["quotesFor('da').double is ['»', '«']", same(quotesFor('da').double, ['»', '«'])],
    ["quotesFor('da').single is ['›', '‹']", same(quotesFor('da').single, ['›', '‹'])],
    ["quotesFor('uk').double is ['«', '»']", same(quotesFor('uk').double, ['«', '»'])],
    ["quotesFor('uk').single is ['„', '“']", same(quotesFor('uk').single, ['„', '“'])],
    ["quotesFor('de-CH').double is ['«', '»']", same(quotesFor('de-CH').double, ['«', '»'])],
    ["quotesFor('de_li').single is ['‹', '›']", same(quotesFor('de_li').single, ['‹', '›'])],
    ["quotesFor('de-AT').double stays ['„', '“']", same(quotesFor('de-AT').double, ['„', '“'])],
    ["quotesFor('da-DK') is the Danish set", quotesFor('da-DK') === quotesFor('da')],
    ["smartEdit('', '\"', 'da').text is '»'", smartEdit('', '"', 'da')?.text === '»'],
    ["smartEdit('Hus', '\"', 'da').text is '«'", smartEdit('Hus', '"', 'da')?.text === '«'],
    ["smartEdit(' ', \"'\", 'de-CH').text is '‹'", smartEdit(' ', "'", 'de-CH')?.text === '‹'],
    ["smartEdit('»', \"'\", 'da').text is '›'", smartEdit('»', "'", 'da')?.text === '›'],
  ]) if (!ok) errors.push(`Smart quotes, more languages: ${what}`);
}
