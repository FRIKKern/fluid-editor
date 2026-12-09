import { formFieldHtml } from '../../../app/src/form-fields.js';
import { FORM_ERRORS_SCRIPT } from '../../../app/src/form-errors.js';
import { websiteHostValid } from '../../../app/src/form-website.js';
import { medianRunTimes, unitBaseline } from '../../lib/case-timing.mjs';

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
    'https://a.①.com', 'https://a.１.com', 'https://a.Ⅰ.com/🄀',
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

  const hostname = (value) => new URL(value.includes('://') ? value : 'https://' + value).hostname;
  for (const [unicode, ascii, accepted] of [
    ['https://example-\u00ad.com', 'https://example-.com', false],
    ['https://\u00ad-example.com', 'https://-example.com', false],
    ['https://example－.com', 'https://example-.com', false],
    ['https://a·b.cat', 'https://xn--ab-0ea.cat', false],
    ['https://a\u0387b.cat', 'https://xn--ab-0ea.cat', false],
    ['https://l\u0387l.cat', 'https://xn--ll-0ea.cat', true],
    ['https://l\u00ad·\u00adl.cat', 'https://xn--ll-0ea.cat', true],
    ['https://ｌ·Ｌ.cat', 'https://xn--ll-0ea.cat', true],
    ['https://l·lé.cat', 'https://xn--ll-0ea5r.cat', true],
    ['https://l·ĺ.cat', 'https://xn--l-gda70b.cat', false],
    ['カ・ナ.jp', 'xn--lck2c6g.jp', true],
    ['ｶ･ﾅ.jp', 'xn--lck2c6g.jp', true],
    ['・カ.jp', 'xn--lckxi.jp', true],
    ['ひら・がな.jp', 'xn--v8j0cwa6gy0a.jp', true],
    ['漢・字.jp', 'xn--vek488jjom.jp', true],
    ['a・b.jp', 'xn--ab-3n4a.jp', false],
    ['ー・.jp', 'xn--vekb.jp', false],
    ['͵α.gr', 'xn--wva4j.gr', true],
    ['a͵b.gr', 'xn--ab-63b.gr', false],
    ['א׳.il', 'xn--4db4e.il', true],
    ['א״ב.il', 'xn--4dbc8h.il', true],
    ['a׳.il', 'xn--a-0jc.il', false],
    ['a״.il', 'xn--a-2jc.il', false],
    ['۽ب.test', 'xn--ngb93b.test', true],
    ['۾ب.test', 'xn--ngb14b.test', true],
    ['༌བ.test', 'xn--nbd4m.test', true],
    ['a＿b.test', 'a_b.test', false],
    ['aé＿b.test', 'xn--a_b-bma.test', false],
    ['a☃.test', 'xn--a-1xp.test', false],
    ['a⑴.test', 'a(1).test', false],
    ['a.🄁', 'a.0,', false],
    ['aé⑴.test', 'xn--a(1)-bpa.test', false],
    ['a🙂.test', 'xn--a-bz3s.test', false],
    ['a–b.test', 'xn--ab-41t.test', false],
    ['ⒶⒷⒸ.test', 'abc.test', true],
    ['℡.test', 'tel.test', true],
    ['münchen.de', 'xn--mnchen-3ya.de', true],
    ['a𐐀b.test', 'xn--ab-w16n.test', true],
    [`https://${'é'.repeat(57)}.cat`, `https://xn--9c${'a'.repeat(57)}.cat`, true],
    [`https://${'é'.repeat(58)}.cat`, `https://xn--9c${'a'.repeat(58)}.cat`, false],
    [`https://${'e\u0301'.repeat(57)}.cat`, `https://xn--9c${'a'.repeat(57)}.cat`, true],
    [`https://${'e\u0301'.repeat(58)}.cat`, `https://xn--9c${'a'.repeat(58)}.cat`, false],
    [`https://${'ａ'.repeat(63)}.cat`, `https://${'a'.repeat(63)}.cat`, true],
    [`https://${'ａ'.repeat(64)}.cat`, `https://${'a'.repeat(64)}.cat`, false],
  ]) {
    query(hostname(unicode) === hostname(ascii), `Website fixture ${JSON.stringify(unicode)} has the same canonical host as ${ascii}`);
    query([unicode, ascii].every((value) => websiteHostValid(value) === accepted),
      `Website hostname check applies the same rule to ${JSON.stringify(unicode)} and ${ascii}`);
    for (const pattern of urlConstraints) {
      query([unicode, ascii].every((value) => websiteAccepts(value, pattern) === accepted),
        `Website (${pattern.flags}) applies the same submit rule to ${JSON.stringify(unicode)} and ${ascii}`);
    }
  }

  for (const lastLength of [61, 62]) {
    const labels = [63, 63, 63, lastLength].map((length) => 'a'.repeat(length));
    const ascii = labels.join('.');
    const unicode = ['é'.repeat(57), ...labels.slice(1)].join('。');
    const punycode = hostname(unicode);
    query(punycode.length === ascii.length, 'Website DNS length fixtures have the same canonical length');
    const accepted = ascii.length === 253;
    for (const value of [ascii, ascii + '.', punycode, punycode + '.', unicode, unicode + '｡']) {
      query(websiteHostValid(value) === accepted && urlConstraints.every((pattern) => websiteAccepts(value, pattern) === accepted),
        `Website ${accepted ? 'accepts' : 'rejects'} ${JSON.stringify(value)} at ${ascii.length} ASCII characters before the root dot`);
    }
  }

  const sizes = [1000, 2000, 4000, 8000];
  let urlCalls = 0;
  const countUrl = class extends URL { constructor(value) { urlCalls++; super(value); } };
  const boundedHostValid = new Function('URL', `return (${websiteHostValid});`)(countUrl);
  for (const [name, label, accepted] of [
    ['overlong ASCII', (n) => 'a'.repeat(n), false],
    ['overlong fullwidth', (n) => 'ａ'.repeat(n), false],
    ['overlong Punycode', (n) => 'xn--9c' + 'a'.repeat(n), false],
    ['reordered combining marks', (n) => 'a' + '\u0315'.repeat(n / 2) + '\u0300'.repeat(n / 2), false],
    ['ano teleia with ignored characters', (n) => 'l\u0387' + '\u00AD'.repeat(n) + 'l', true],
  ]) {
    const inputs = sizes.map((n) => `https://${label(n)}.cat`);
    for (const [i, n] of sizes.entries()) {
      urlCalls = 0;
      query(boundedHostValid(inputs[i]) === accepted && urlCalls === Number(accepted),
        `Website handles ${name} at ${n} with ${Number(accepted)} URL calls`);
      query(urlConstraints.every((pattern) => websiteAccepts(inputs[i], pattern) === accepted),
        `Website applies the same published submit rule to ${name} at ${n}`);
    }
    const { cpu: medians, baselines } = medianRunTimes(websiteHostValid, inputs);
    const timings = sizes.map((size, i) => `${size} characters in ${medians[i].toFixed(3)} ms`).join(', ');
    report(`Website (${name}): ${timings}`);
    query(medians[3] < unitBaseline(baselines, sizes) * 16 + 0.1, `Website scales linearly for ${name} (${timings})`);
  }

  for (const [suffix, accepted] of [['!', false], ['.cat', true]]) {
    const inputs = sizes.map((size) => 'https://l' + '\u00ad'.repeat(size) + suffix);
    for (const pattern of urlConstraints) {
      query(inputs.every((value) => websiteAccepts(value, pattern) === accepted),
        `Website (${pattern.flags}) ${accepted ? 'accepts' : 'rejects'} the long ignorable sequence ending in ${suffix}`);
      const { cpu: medians, baselines } = medianRunTimes((value) => pattern.test(value) && websiteHostValid(value), inputs);
      const timings = sizes.map((size, i) => `${size} characters in ${medians[i].toFixed(3)} ms`).join(', ');
      report(`Website (${pattern.flags}, ending in ${suffix}): ${timings}`);
      query(medians[3] < unitBaseline(baselines, sizes) * 16 + 0.1, `Website (${pattern.flags}) scales linearly for ${suffix} (${timings})`);
    }
  }
};
