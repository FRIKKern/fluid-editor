// scripts/cases/chrome/form-url-word.mjs: a published form's Website field (type=url) that is not a whole web address
// says the form it wants (form-words.js, form-errors.js), in every language of the table, not the bare 'is not valid'.
import { wordsFor } from '../../../app/src/form-words.js';

const LANGS = ['en', 'es', 'fr', 'de', 'pt', 'it', 'nl', 'sv', 'nb', 'da', 'fi', 'pl'];

export default ({ errors }) => {
  const en = wordsFor('en');
  const want = 'Website must be a web address, like https://example.com.';
  if (typeof en.url !== 'function') { errors.push('form url word: wordsFor has no url word'); return; }
  if (en.url('Website') !== want) errors.push(`form url word: en reads '${en.url('Website')}', want '${want}'`);
  for (const lang of LANGS) {
    const s = wordsFor(lang).url('Nettside');
    if (typeof s !== 'string' || !s.startsWith('Nettside ') || !s.includes('https://') || s.includes('{') || s.includes('undefined')) errors.push(`form url word: ${lang} reads '${s}'`);
    if (lang !== 'en' && s === en.url('Nettside')) errors.push(`form url word: ${lang} reads the English word`);
  }
  if (wordsFor('xx').url('Website') !== want) errors.push('form url word: a language not in the table does not read English');
  if (wordsFor('nn-NO').url('Nettside') !== wordsFor('nb').url('Nettside')) errors.push('form url word: nn-NO does not read Bokmål');
  // The words before it stay as they were.
  const same = [
    [en.required('Email'), 'Email is required.'],
    [en.email('Email'), 'Email must be an email, like name@example.com.'],
    [en.min('Age', 3), 'Age must be 3 or more.'],
    [en.max('Age', 9), 'Age must be 9 or less.'],
    [en.step('Age', 2), 'Age must be a whole step of 2.'],
    [en.invalid('Age'), 'Age is not valid.'],
    [en.weekday, 'Pick a weekday'],
    [wordsFor('nb').email('E-post'), 'E-post må være en e-postadresse, som navn@eksempel.no.'],
    [wordsFor('de').required('Name'), 'Name ist erforderlich.'],
  ];
  for (const [got, w] of same) if (got !== w) errors.push(`form url word: '${got}' changed, want '${w}'`);
};
