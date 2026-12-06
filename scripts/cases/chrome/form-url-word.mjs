// scripts/cases/chrome/form-url-word.mjs: a published form's Website field (type=url) that holds 'example.com' says what
// it wants, 'Website must be a web address, like https://example.com.', in every language of the table (form-words.js),
// not the bare 'is not valid'; the email, required and number lines stay as they were.
import { wordsFor } from '../../../app/src/form-words.js';
import { bindFormErrors } from '../../../app/src/form-errors.js';

const LANGS = ['en', 'es', 'fr', 'de', 'pt', 'it', 'nl', 'sv', 'nb', 'da', 'fi', 'pl'];

export default ({ errors }) => {
  const en = wordsFor('en');
  if (typeof en.url !== 'function') { errors.push('form url word: wordsFor has no url word'); return; }
  const want = 'Website must be a web address, like https://example.com.';
  if (en.url('Website') !== want) errors.push(`form url word: en reads '${en.url('Website')}', want '${want}'`);
  for (const l of LANGS) {
    const s = wordsFor(l).url?.('Website');
    if (typeof s !== 'string' || !s.startsWith('Website ') || !s.includes('https://') || s.includes('{'))
      errors.push(`form url word: ${l} reads '${s}', want the field's name and a https:// example`);
    else if (l !== 'en' && s === want) errors.push(`form url word: ${l} reads the English word`);
  }
  if (wordsFor('nn').url('Nettside') !== wordsFor('nb').url('Nettside')) errors.push('form url word: nn does not read Bokmål');
  // The lines next to it are unchanged.
  const same = [
    [en.required('Name'), 'Name is required.'],
    [en.email('Email'), 'Email must be an email, like name@example.com.'],
    [en.min('Age', 3), 'Age must be 3 or more.'], [en.max('Age', 9), 'Age must be 9 or less.'],
    [en.step('Age', 2), 'Age must be a whole step of 2.'], [en.invalid('Website'), 'Website is not valid.'],
    [en.weekday, 'Pick a weekday'], [wordsFor('de').required('Name'), 'Name ist erforderlich.'],
  ];
  for (const [got, w] of same) if (got !== w) errors.push(`form url word: '${got}' changed, want '${w}'`);

  // The line under the field: a Website holding 'example.com' fails the browser's url check (typeMismatch).
  const lineFor = (type, validity, lang = 'en') => {
    const win = { MutationObserver: class { observe() {} } };
    const doc = {
      defaultView: win, documentElement: { lang }, querySelectorAll: () => [], addEventListener: () => {},
      createElement: () => ({ className: '', id: '', textContent: '' }),
    };
    bindFormErrors(doc, wordsFor);
    const form = { classList: { contains: () => false }, matches: () => true };
    const title = { cloneNode: () => ({ querySelectorAll: () => [], textContent: 'Website' }) };
    let line = null;
    const item = {
      querySelector: (sel) => (sel === ':scope > .form-error' ? line : sel.includes('label.title') ? title : null),
      querySelectorAll: (sel) => (sel === '[aria-invalid]' ? [] : [c]), append: (el) => { line = el; },
    };
    const c = {
      type, form, willValidate: true, dataset: {}, closest: () => item, getAttribute: () => null, setAttribute: () => {},
      validity: { valid: false, ...validity },
    };
    win.__feCheckFields({ querySelectorAll: () => [c] });
    return line?.textContent;
  };
  const got = lineFor('url', { typeMismatch: true });
  if (got !== want) errors.push(`form url word: a Website holding 'example.com' reads '${got}', want '${want}'`);
  const de = lineFor('url', { typeMismatch: true }, 'de');
  if (de !== wordsFor('de').url('Website')) errors.push(`form url word: on a German page it reads '${de}'`);
  const mail = lineFor('email', { typeMismatch: true });
  if (mail !== 'Website must be an email, like name@example.com.') errors.push(`form url word: an email field now reads '${mail}'`);
  const empty = lineFor('url', { valueMissing: true });
  if (empty !== 'Website is required.') errors.push(`form url word: an empty required Website reads '${empty}'`);
};
