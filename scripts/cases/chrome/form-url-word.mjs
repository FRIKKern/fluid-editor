// scripts/cases/chrome/form-url-word.mjs: a published Website field (type=url) that is not a full address names the form
// it wants, in the page's language (form-words.js url, used by form-errors.js on typeMismatch), and the other lines stay.
import { wordsFor } from '../../../app/src/form-words.js';

const LANGS = ['en', 'es', 'fr', 'de', 'pt', 'it', 'nl', 'sv', 'nb', 'da', 'fi', 'pl'];

export default ({ errors }) => {
  const en = wordsFor('en');
  if (typeof en.url !== 'function') { errors.push('form url word: wordsFor has no url word'); return; }
  const got = en.url('Website');
  if (got !== 'Website must be a web address, like https://example.com.') errors.push(`form url word: en reads '${got}', want 'Website must be a web address, like https://example.com.'`);
  for (const lang of LANGS) {
    const w = wordsFor(lang), s = w.url('Website');
    if (typeof s !== 'string' || !s.includes('Website') || !s.includes('https://') || s.includes('{n}') || s === w.invalid('Website')) errors.push(`form url word: ${lang} reads '${s}', want its own web address line`);
    if (lang !== 'en' && s === got) errors.push(`form url word: ${lang} reads the English line`);
  }
  if (wordsFor('no').url('Nettside') !== wordsFor('nb').url('Nettside')) errors.push('form url word: no does not read Bokmål');
  // The lines next to it are unchanged.
  if (en.email('Email') !== 'Email must be an email, like name@example.com.') errors.push(`form url word: email reads '${en.email('Email')}'`);
  if (en.required('Email') !== 'Email is required.') errors.push(`form url word: required reads '${en.required('Email')}'`);
  if (en.min('Age', 18) !== 'Age must be 18 or more.' || en.max('Age', 99) !== 'Age must be 99 or less.' || en.step('Age', 5) !== 'Age must be a whole step of 5.') errors.push('form url word: a number line changed');
  if (en.invalid('Website') !== 'Website is not valid.') errors.push(`form url word: invalid reads '${en.invalid('Website')}'`);
  if (en.weekday !== 'Pick a weekday') errors.push(`form url word: weekday reads '${en.weekday}'`);
};
