import { formFieldHtml } from '../../../app/src/form-fields.js';
import { FORM_ERRORS_SCRIPT } from '../../../app/src/form-errors.js';
import { websiteHostValid } from '../../../app/src/form-website.js';
import { medianRunTimes } from '../../lib/case-timing.mjs';

export default ({ query, report = () => {} }) => {
  const website = formFieldHtml({ kind: 'website', label: 'Website(required)' }, (html) => html);
  const websiteInput = /<input\b[^>]*>/.exec(website)?.[0] || '';
  query(/ autocomplete="url" required>/.test(websiteInput), 'the required Website keeps its autocomplete purpose and required constraint');
  const urlPattern = / pattern="([^"]+)"/.exec(websiteInput)?.[1].replaceAll('&lt;', '<');
  query(!!urlPattern, 'the Website input has a pattern');
  const urlConstraints = ['v', 'u'].map((flag) => new RegExp(`^(?:${urlPattern})$`, flag));
  let websiteError, websiteSubmit;
  const websiteControl = {
    dataset: websiteInput.includes(' data-fe-website ') ? { feWebsite: '' } : {},
    willValidate: true, type: 'text', closest: () => websiteItem, getAttribute: () => null, setAttribute() {}, focus() {},
  };
  const websiteItem = {
    querySelectorAll: (selector) => selector === 'input, select, textarea' ? [websiteControl] : [],
    querySelector: (selector) => selector === ':scope > .form-error' ? websiteError : null,
    append: (error) => { websiteError = error; },
  };
  const websiteForm = {
    matches: () => true, classList: { contains: () => false }, querySelectorAll: () => [websiteControl],
  };
  websiteControl.form = websiteForm;
  const websiteWin = { addEventListener() {}, setTimeout() {}, MutationObserver: class { observe() {} } };
  new Function('document', FORM_ERRORS_SCRIPT)({
    defaultView: websiteWin, documentElement: { lang: 'en' }, querySelectorAll: () => [],
    createElement: () => ({ remove() { websiteError = null; } }),
    addEventListener: (type, listener) => { if (type === 'submit') websiteSubmit = listener; },
  });
  const websiteAccepts = (value, pattern, required = true) => {
    const valueMissing = required && !value;
    websiteControl.value = value;
    websiteControl.validity = { valueMissing, valid: !valueMissing && (!value || pattern.test(value)) };
    let stopped = false;
    websiteSubmit({ target: websiteForm, preventDefault() { stopped = true; }, stopImmediatePropagation() {} });
    return !stopped;
  };
  for (const value of [
    'two words', 'example', 'https://', 'https://two words', 'ftp://example.com',
    'https://[:::]', 'https://[1::2::3]', 'https://[1:2:3:4:5:6:7:8::]', 'https://[::ffff:256.1.1.1]',
    'https://256.1.1.1', '256.1.1.1/path', 'https://a.co:65536', 'https://a.co:000000', 'a.co:0',
    'https://a.⒛', 'https://a.🄀', 'https://a.1\u034F',
    'https://a.⒈x1', 'https://a.⒈.com', 'https://a.🄀.com', 'https://１.2.3.4',
    'https://·l.cat', 'https://l·.cat', 'https://a·b.cat', 'https://l·l⒈.cat',
    'https://a。１', 'https://a．1｡', 'a｡１/path', 'https://a.０ｘｆ', 'https://a.０ˣ𝓯', 'https://256。1．1｡1',
    'https://127.1', 'https://127.00.0.1', 'https://0x7f.0.0.1',
  ]) {
    query(urlConstraints.every((pattern) => !websiteAccepts(value, pattern)), `Website rejects ${JSON.stringify(value)}`);
  }
  for (const value of [
    'http://example.com', 'HTTPS://www.example.test:8080/path?q=1#part', 'www.example.test', 'example.test/path',
    'http://localhost:1', 'https://255.0.12.1:65535/path?q=1#part', '127.0.0.1:00080/',
    'https://[::1]', 'http://[2001:db8::]:65535/#part', 'https://[1:2:3:4:5:6:7:8]',
    'https://[::ffff:192.0.2.128]:443?query', 'https://[1:2:3:4:5:6:192.0.2.128]',
    'https://münchen.de', 'münchen。de', 'https://例え｡テスト', 'https://a.１a', 'https://a.Ⅰ',
    'https://a.①.com', 'https://a.１.com', 'https://a.🄁', 'https://a.Ⅰ.com/🄀',
    'https://a.0xcorp', 'https://a.０ˣ𝓯𝓵𝓸𝔀', 'https://255。0．12｡1:65535', 'نامه‌ای.ir/path',
  ]) {
    query(urlConstraints.every((pattern) => websiteAccepts(value, pattern)), `Website accepts ${JSON.stringify(value)}`);
  }
  for (const value of [
    'https://1.2.3.4', 'https://a.123', 'https://a.⒈', 'https://a.①', 'https://a.１', 'https://a.⁹', 'https://a.₇',
    'https://a.𝟡', 'https://a.🯷', 'https://a.㊿', 'https://a.𜳰x1', 'https://a.𜳱.com', 'https://a.𜳹',
    'https://a.१२', 'https://a.١', 'https://a.۱۲', 'https://a.0x१२', 'https://l·l.cat', 'https://ｌ·Ｌ.cat', 'https://l·l·l.cat',
    'https://نامه‌ای.ir', 'https://a.اa', 'https://a.ا١1', 'https://a.١۲', 'https://a.１２', 'https://a.a\u200Cb',
    'https://a.xn--a-ymc',
  ]) {
    for (const pattern of urlConstraints) {
      query(websiteAccepts(value, pattern) === URL.canParse(value), `Website (${pattern.flags}) agrees with URL.canParse for ${JSON.stringify(value)}`);
    }
  }
  query(urlConstraints.every((pattern) => !websiteAccepts('', pattern)), 'a blank required Website blocks submit');
  query(urlConstraints.every((pattern) => websiteAccepts('', pattern, false)), 'a blank optional Website can submit');

  for (const [unicode, ascii, accepted] of [
    ['https://example-\u00ad.com', 'https://example-.com', false],
    ['https://\u00ad-example.com', 'https://-example.com', false],
    ['https://example－.com', 'https://example-.com', false],
    ['https://a·b.cat', 'https://xn--ab-0ea.cat', false],
    ['https://l\u00ad·\u00adl.cat', 'https://xn--ll-0ea.cat', true],
    ['https://ｌ·Ｌ.cat', 'https://xn--ll-0ea.cat', true],
    ['https://l·lé.cat', 'https://xn--ll-0ea5r.cat', true],
    ['https://l·ĺ.cat', 'https://xn--l-gda70b.cat', false],
    [`https://${'é'.repeat(57)}.cat`, `https://xn--9c${'a'.repeat(57)}.cat`, true],
    [`https://${'é'.repeat(58)}.cat`, `https://xn--9c${'a'.repeat(58)}.cat`, false],
  ]) {
    query(new URL(unicode).hostname === new URL(ascii).hostname, `Website fixture ${JSON.stringify(unicode)} has the same canonical host as ${ascii}`);
    for (const pattern of urlConstraints) {
      query([unicode, ascii].every((value) => websiteAccepts(value, pattern) === accepted),
        `Website (${pattern.flags}) applies the same submit rule to ${JSON.stringify(unicode)} and ${ascii}`);
    }
  }

  const sizes = [1000, 2000, 4000, 8000];
  for (const [suffix, accepted] of [['!', false], ['.cat', true]]) {
    const inputs = sizes.map((size) => 'https://l' + '\u00ad'.repeat(size) + suffix);
    for (const pattern of urlConstraints) {
      query(inputs.every((value) => websiteAccepts(value, pattern) === accepted),
        `Website (${pattern.flags}) ${accepted ? 'accepts' : 'rejects'} the long ignorable sequence ending in ${suffix}`);
      const medians = medianRunTimes((value) => pattern.test(value) && websiteHostValid(value), inputs, 32);
      const timings = sizes.map((size, i) => `${size} characters in ${medians[i].toFixed(3)} ms`).join(', ');
      report(`Website (${pattern.flags}, ending in ${suffix}): ${timings}`);
      query(medians[3] < medians[0] * 16, `Website (${pattern.flags}) scales linearly for ${suffix} (${timings})`);
    }
  }
};
