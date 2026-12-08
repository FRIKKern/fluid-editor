// scripts/cases/search/form-number-format.mjs: a published Number or Currency field reads what is typed by the page's
// language (readNumber and groupNumber in form-number-format.js; ours, not read). One separator with three digits after
// it is a group only when it is not that language's decimal sign; with both signs the last one is the decimal one; a
// sign on both sides of a currency sign, and junk, give null. groupNumber writes negatives and passes a non-number on.
import { readNumber, groupNumber } from '../../../app/src/form-number-format.js';

export default ({ query }) => {
  const reads = [
    // One separator, three digits after it.
    ['1.200', 'en', 1.2], ['1,200', 'en', 1200], ['1.200', 'de', 1200], ['1,200', 'de', 1.2],
    ['1,200', 'fr', 1.2], ['1,200', 'nb', 1.2], ['1 200', 'fr', 1200], ['1 200', 'nb', 1200],
    // One separator, not three digits after it: the decimal one.
    ['12,5', 'en', 12.5], ['12.5', 'de', 12.5], ['12,50', 'nb', 12.5],
    // The same sign twice is a group.
    ['1.234.567', 'de', 1234567], ['1,234,567', 'en', 1234567], ['1 234 567', 'fr', 1234567],
    // Mixed: the last sign is the decimal one.
    ['1.234,5', 'de', 1234.5], ['1,234.5', 'en', 1234.5], ['12 500,5', 'nb', 12500.5], ['1 234,56', 'fr', 1234.56],
    // Signs and currency.
    ['-$5', 'en', -5], ['$-5', 'en', -5], ['$1,200', 'en', 1200], ['12,50 €', 'de', 12.5], ['EUR 12,50', 'de', 12.5],
    ['NOK 1 200', 'nb', 1200], ['−5', 'fr', -5], ['+5', 'en', 5], ['1.200', 'de-DE', 1200],
    ['1\u202f234,50', 'fr', 1234.5], ["1’234.50", 'en', 1234.5], ['1.234e-7', 'de', 1.234e-7], ['1e+21', 'de', 1e21],
    // Refused.
    ['-$-5', 'en', null], ['+-5', 'en', null], ['1,2,3', 'en', null], ['', 'en', null], ['abc', 'de', null],
    ['12a', 'en', null], ['1..2', 'en', null], ['1.234,567.8', 'en', null], ['5-', 'nb', null],
    ['1 2', 'fr', null], ['1\n234', 'en', null], ['1,2 3', 'de', null], ['1 234.567,89', 'de', null],
    ['$5€', 'en', null], ['NaN', 'en', null], ['Infinity', 'en', null], ['9'.repeat(310), 'en', null], ['1e309', 'en', null],
    ['USD' + ' '.repeat(250) + 'x', 'en', null],
  ];
  for (const [text, lang, want] of reads) {
    const got = readNumber(text, lang);
    query(Object.is(got, want), `readNumber(${JSON.stringify(text)}, '${lang}') is ${want}, got ${got}`);
  }
  const groups = [
    [-1234.5, 'en', '-1,234.5'], [1234567.25, 'nb', '1 234 567,25'], [1234.5, 'de', '1.234,5'], [12500, 'fr', '12 500'],
    [-0.5, 'de', '-0,5'], [999, 'en', '999'], [NaN, 'en', 'NaN'], [1e21, 'de', '1e+21'],
    [1234.5, 'constructor', '1,234.5'],
  ];
  for (const [n, lang, want] of groups) {
    const got = groupNumber(n, lang);
    query(got === want, `groupNumber(${n}, '${lang}') is '${want}', got '${got}'`);
  }
};
