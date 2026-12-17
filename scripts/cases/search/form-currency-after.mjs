// T9: a published Number or Currency field reads an amount written with its currency code or a whole-amount dash after
// the number, as Norwegian, Swedish, Danish, German and Polish write prices: '1 200 kr', '100 NOK', '12,50 EUR',
// '1 200 zł', '1 200,-'. The old reader took a code only before the number (NOK 1 200) and a sign either side (12,50 €),
// so these were 'not a number' and the form held the send. A lone letter glued to the number (12a) is still no number,
// a code on both sides is refused as a sign on both sides is, and the field's Minimum and Maximum read the amount.
// Ours, not read on the oracle (readNumber and FORM_NUMBER_SCRIPT in form-number-format.js).
import { readNumber, FORM_NUMBER_SCRIPT } from '../../../app/src/form-number-format.js';

// The page script on one field, as a visitor leaves it: its data-fe-num ('', 'nan', 'min' or 'max') and its value.
function leave(value, lang, { min = '', max = '' } = {}) {
  const on = {}, field = { value, min, max, dataset: {}, matches: (s) => s === 'input[data-fe-num]', setCustomValidity() {} };
  const doc = { documentElement: { lang }, addEventListener: (t, h) => { on[t] = h; }, defaultView: { addEventListener() {} } };
  new Function('document', FORM_NUMBER_SCRIPT)(doc);
  on.focusout({ target: field });
  return { bad: field.dataset.feNum, value: field.value };
}

export default ({ query }) => {
  const reads = [
    // A code after the number, with a space, any case, a trailing dot (Danish kr.).
    ['1 200 kr', 'nb', 1200], ['1 200,50 kr', 'nb', 1200.5], ['100 NOK', 'nb', 100], ['1 200 kr.', 'da', 1200],
    ['12,50 EUR', 'de', 12.5], ['1.234,50 EUR', 'de', 1234.5], ['99 SEK', 'sv', 99], ['1 200 zł', 'pl', 1200],
    ['1,200 USD', 'en', 1200], ['-5 kr', 'nb', -5], ['−5 kr', 'nb', -5], ['1 200 kr', 'nb', 1200],
    // Two or three letters glued on: a code too.
    ['1200kr', 'nb', 1200], ['12,50EUR', 'de', 12.5],
    // A whole amount written with a dash, alone or with a code either side.
    ['1 200,-', 'nb', 1200], ['kr 1 200,-', 'nb', 1200], ['1 200,- kr', 'nb', 1200], ['12,–', 'de', 12], ['5.-', 'en', 5],
    // Unchanged: a code or a sign before, a sign after.
    ['NOK 1 200', 'nb', 1200], ['kr 1 200', 'nb', 1200], ['12,50 €', 'de', 12.5], ['$1,200', 'en', 1200],
    // Still refused: one letter glued on, a code or sign on both sides, a dash with no number, a dash not at the end,
    // words, and a code too long to be one.
    ['12a', 'en', null], ['NOK 5 kr', 'nb', null], ['$5 USD', 'en', null], ['5 € EUR', 'de', null], ['kr ,-', 'nb', null],
    [',-', 'nb', null], ['1,-5', 'nb', null], ['5-', 'nb', null], ['5 kroner', 'nb', null], ['12 abcd', 'en', null],
    ['kr', 'nb', null], ['1 2 kr', 'nb', null],
  ];
  for (const [text, lang, want] of reads) {
    const got = readNumber(text, lang);
    query(Object.is(got, want), `readNumber(${JSON.stringify(text)}, '${lang}') is ${want}, got ${got}`);
  }

  // The published field: an amount with its code after it is sent grouped, not held as 'not a number', and its bounds hold.
  for (const [value, lang, bounds, want] of [
    ['1 200 kr', 'nb', {}, { bad: '', value: '1 200' }],
    ['12,50 EUR', 'de', {}, { bad: '', value: '12,5' }],
    ['1 200,-', 'nb', {}, { bad: '', value: '1 200' }],
    ['1 200 kr', 'nb', { max: '1000' }, { bad: 'max', value: '1 200' }],
    ['50 kr', 'nb', { min: '100' }, { bad: 'min', value: '50' }],
    ['12a', 'en', {}, { bad: 'nan', value: '12a' }],
  ]) {
    const got = leave(value, lang, bounds);
    query(got.bad === want.bad && got.value === want.value, `a ${lang} field left at ${JSON.stringify(value)} ${JSON.stringify(bounds)}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
};
