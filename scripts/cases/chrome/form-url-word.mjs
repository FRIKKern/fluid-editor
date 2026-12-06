// scripts/cases/chrome/form-url-word.mjs: a published form's Website field (type=url) holding 'example.com' says what
// to write, '<name> must be a web address, like https://example.com.', in the page's language, not '<name> is not valid.'
import { wordsFor } from '../../../app/src/form-words.js';
import { bindFormErrors } from '../../../app/src/form-errors.js';

const LANGS = ['en', 'es', 'fr', 'de', 'pt', 'it', 'nl', 'sv', 'nb', 'da', 'fi', 'pl'];

export default ({ errors }) => {
  const en = wordsFor('en');
  if (typeof en.url !== 'function') { errors.push('form url word: wordsFor has no url word'); return; }
  const want = 'Website must be a web address, like https://example.com.';
  if (en.url('Website') !== want) errors.push(`form url word: en reads '${en.url('Website')}', want '${want}'`);

  for (const lang of LANGS) {
    const w = wordsFor(lang), s = typeof w.url === 'function' ? w.url('Website') : '';
    if (!s.includes('Website') || !s.includes('https://') || s.includes('{n}') || s === w.invalid('Website')
      || (lang !== 'en' && s === want)) errors.push(`form url word: ${lang} reads '${s}', want its own web address line`);
  }
  if (wordsFor('nn').url('Nettside') !== wordsFor('nb').url('Nettside')) errors.push('form url word: nn does not read Bokmål');

  // The lines beside it stay as they were.
  const same = [
    [en.required('Name'), 'Name is required.'],
    [en.email('Email'), 'Email must be an email, like name@example.com.'],
    [en.min('Age', 18), 'Age must be 18 or more.'],
    [en.max('Age', 99), 'Age must be 99 or less.'],
    [en.step('Qty', 5), 'Qty must be a whole step of 5.'],
    [en.invalid('Website'), 'Website is not valid.'],
    [en.weekday, 'Pick a weekday'],
    [wordsFor('de').required('Name'), 'Name ist erforderlich.'],
    [wordsFor('fr').email('E-mail'), 'E-mail doit être une adresse e-mail, comme nom@exemple.com.'],
  ];
  for (const [got, w] of same) if (got !== w) errors.push(`form url word: '${got}' changed, want '${w}'`);

  // The published page's script asks for the url word on a type=url field that fails the browser's check.
  const src = String(bindFormErrors);
  const at = src.indexOf("c.validity.typeMismatch && c.type === 'url') return [bad, w.url(name)]");
  if (at < 0 || at > src.indexOf('w.invalid(name)')) errors.push('form url word: a type=url mismatch does not read the url word before the generic line');
};
