import { postHtmlSlot, POST_HTML_RUN_JS } from '../../../app/src/form-post-html.js';
import { exportHtml } from '../../../app/src/render.js';
import { rewriteExportPageLinks } from '../../../app/src/export-page-links.js';
import { folderFiles } from '../../../app/src/export-folders.js';
import { siteFiles } from '../../../app/src/export-site.js';
import { formFieldHtml } from '../../../app/src/form-fields.js';
import { FORM_COPY_SCRIPT } from '../../../app/src/form-copy.js';
import { formSendAttrs, formSendHtml, sendTargetOf } from '../../../app/src/form-send-to.js';
import { FORM_NUMBER_SCRIPT } from '../../../app/src/form-number-format.js';
import { writeNumberBound } from '../../../app/src/form-number.js';
import { dateError, dateLimits, writeDateBound } from '../../../app/src/form-date-range.js';
import { fieldsFromText } from '../../../app/src/form-paste-fields.js';
import { bindFormLimit, limitAttr, limitCountHtml } from '../../../app/src/form-limit.js';
import { bindFormErrors } from '../../../app/src/form-errors.js';
import { bindFormSteps } from '../../../app/src/form-steps.js';
import { wordsFor } from '../../../app/src/form-words.js';

export default async ({ query }) => {
  const same = (got, want, what) => query(JSON.stringify(got) === JSON.stringify(want), `${what} (got ${JSON.stringify(got)})`);

  const source = '</template><p title="A & B">Thanks</p></TeXtArEa><textarea>Note</textarea>';
  const slot = postHtmlSlot(source);
  const text = /^<div class="form-submission-html"><template[^>]*><textarea>\n([\s\S]*)<\/textarea><\/template><\/div>$/.exec(slot)?.[1];
  query(!!text && !/<\/textarea/i.test(text), 'post-submit HTML stays within its inert text container');
  same(text?.replace(/&lt;/g, '<').replace(/&amp;/g, '&'), source, 'post-submit source survives HTML encoding');
  query(postHtmlSlot(source, true).includes('data-fe-raw="&lt;/template&gt;'), 'the editor still holds escaped HTML for cleaning');

  const template = {
    hasAttribute: () => true,
    content: { firstElementChild: { textContent: source }, cloneNode: () => ({ querySelectorAll: () => [] }) },
  };
  const parsed = { content: { querySelectorAll: () => [] } };
  const slotNode = { querySelector: () => template, childNodes: [template], append: () => {} };
  new Function('w', 'document', POST_HTML_RUN_JS)({ querySelector: () => slotNode }, { createElement: () => parsed });
  same(parsed.innerHTML, source, 'post-submit HTML is parsed from its original source when sent');

  const href = '/contact?topic=help&amp;via=form#hours';
  const link = `<a href="${href}">Contact</a>`;
  const singleLink = "<a href = './contact#hours'>Hours</a>";
  const bareLink = '<a HREF=/contact?from=form#hours>Contact hours</a>';
  const slashClose = '<textarea>Note</textarea/><a href="/contact">Contact</a>';
  const quotedClose = `<textarea></textareax>${link}</TeXtArEa data-note='> ${link}'><a href=/contact#after>After</a>`;
  const confirmation = `</template>${link}${singleLink}${bareLink}<textarea>${link}</textarea>${slashClose}${quotedClose}`;
  const area = { area: [1, 2, 3, 8] };
  const formPage = { title: 'Form', sections: [{ id: 'form', rows: { desktop: 8, mobile: 8 }, blocks: [
    { id: 'test-form', type: 'form', layout: { desktop: area, mobile: area }, post: { html: confirmation } },
  ] }] };
  const confirmationSource = (html) => /<template data-fe-post-source><textarea>\n([\s\S]*?)<\/textarea><\/template>/
    .exec(html)?.[1].replace(/&lt;/g, '<').replace(/&amp;/g, '&');
  const linkedConfirmation = (path) => confirmation.replace(href, `${path}?topic=help&amp;via=form#hours`)
    .replace('./contact#hours', `${path}#hours`).replace('/contact?from=form#hours', `${path}?from=form#hours`)
    .replace('href="/contact"', `href="${path}"`).replace('href=/contact#after', `href=${path}#after`);
  const files = new Map([['contact', 'Contact-2.html']]);
  const exported = exportHtml(formPage, '', '', {}, { files });
  same(confirmationSource(exported), linkedConfirmation('Contact-2.html'),
    'Export HTML rewrites confirmation links after slash and attributed textarea closing tags');
  const pages = [{ title: 'Home', sections: [] }, formPage, { title: 'Contact', sections: [] }];
  const folders = folderFiles(siteFiles(pages, '', ['home', 'form', 'contact']));
  same(confirmationSource(folders.find((f) => f.name === 'form/index.html')?.text), linkedConfirmation('../contact/'),
    'Folders site export rewrites quoted and unquoted confirmation links without changing textarea text');
  const converted = folderFiles([{ name: 'Home.html' }, { name: 'Form.html', text: exported }, { name: 'Contact-2.html' }]);
  same(confirmationSource(converted.find((f) => f.name === 'Form/index.html')?.text), linkedConfirmation('../Contact-2/'),
    'Folders export rewrites confirmation links that already use flat filenames');

  const contactLink = '<a href="/contact">Contact</a>';
  const commentedLink = `<!-- ${contactLink} -->`;
  const contactFiles = new Map([['contact', 'Contact.html']]);
  const formBlock = formPage.sections[0].blocks[0];
  for (const comment of ['<!-->', '<!--->', '<!--x--!>']) {
    formBlock.post.html = `${comment}${contactLink}${commentedLink}`;
    same(confirmationSource(exportHtml(formPage, '', '', {}, { files: contactFiles })),
      `${comment}${contactLink.replace('/contact', 'Contact.html')}${commentedLink}`,
      `Export HTML rewrites the confirmation link after ${comment} and preserves the commented link`);
  }
  same(rewriteExportPageLinks(`<!-- ${contactLink} --!>${contactLink}`, contactFiles),
    `<!-- ${contactLink} --!>${contactLink.replace('/contact', 'Contact.html')}`,
    'Export HTML preserves links inside bang-closed comments');

  const inertAnchor = "<a href='/contact'>";
  const linkedContact = contactLink.replace('/contact', 'Contact.html');
  for (const prefix of ['<?x', '<!x', '</?x']) {
    const bogusComment = `${prefix} ${inertAnchor}`;
    same(rewriteExportPageLinks(bogusComment + contactLink, contactFiles), bogusComment + linkedContact,
      `export preserves the bogus comment at ${prefix} and rewrites the following link`);
  }
  const doubleEscapedScript = `<script>const a = "<!--<script></script>${inertAnchor}";</script>`;
  for (const [name, script] of [
    ['inner script end tag', doubleEscapedScript],
    ['double escape with a mixed-case name and slash delimiter', `<script><!--<ScRiPt/></sCrIpT/>${inertAnchor}</script>`],
    ['dash-dash exit from double-escaped data', `<script><!--<script>--></script>`],
    ['dash-dash exit after the escape opener', `<script><!--><script></script>`],
    ['escape opener with an extra dash', `<script><!---><script></script>`],
    ['nonmatching script name', `<script><!--<scripture></script>`],
    ['quoted attribute on the outer end tag', `<script><!--<script></script></script data-note='> ${contactLink}'>`],
  ]) {
    same(rewriteExportPageLinks(script + contactLink, contactFiles), script + linkedContact,
      `export keeps script markup intact and rewrites the following link after ${name}`);
  }
  formBlock.post.html = doubleEscapedScript + `<?x ${inertAnchor}` + contactLink;
  same(confirmationSource(exportHtml(formPage, '', '', {}, { files: contactFiles })),
    doubleEscapedScript + `<?x ${inertAnchor}` + linkedContact,
    'export preserves script and bogus-comment links in the decoded confirmation source');

  for (const [name, prefix, trailingLink = true] of [
    ...['style', 'title', 'script'].map((tag) => [`self-closing SVG ${tag}`, `<svg><${tag}/></svg>`]),
    ...['style', 'title', 'textarea', 'iframe', 'xmp', 'script', 'noembed', 'noframes', 'noscript', 'plaintext'].map((tag) =>
      [`SVG ${tag} contents`, `<svg><${tag}>{link}</${tag}></svg>`]),
    ['SVG CDATA', '<svg><![CDATA[{inert}]]></svg>'],
    ['CDATA after a greater-than sign in plain SVG', '<svg><g><![CDATA[> {inert}]]></g></svg>'],
    ['foreignObject style', '<svg><foreignObject><style>{inert}</style></foreignObject></svg>'],
    ...['noembed', 'noframes', 'noscript'].map((tag) => [`foreignObject ${tag} contents`,
      `<svg><foreignObject><${tag}>{inert}</${tag}></foreignObject></svg>`]),
    ['foreignObject plaintext to EOF',
      '<svg><foreignObject>{link}<plaintext>{inert}</plaintext>{inert}</foreignObject></svg>', false],
    ['foreignObject HTML end tags', '<svg><foreignObject><div></svg></div></foreignObject><style/>{link}</svg>'],
    ['foreignObject script data', '<svg><foreignObject><script><!--<script></script>{inert}</script></foreignObject></svg>'],
    ['foreignObject CDATA', '<svg><foreignObject><![CDATA[{inert}]]></foreignObject></svg>'],
    ...['foreignObject', 'desc', 'title'].map((tag) => [`bogus CDATA comment in SVG ${tag}`,
      `<svg><${tag}><![CDATA[> {link}]]></${tag}></svg>`]),
    ...['foreignObject', 'desc', 'title'].map((tag) => [`${tag} end tag under an HTML child`,
      `<svg><${tag}><span></${tag}><style>{inert}</style></span></${tag}><style>{link}</style></svg>`]),
    ['foreign end tag crosses a foreign integration point', '<svg><g><title></g><style>{link}</style></svg>'],
    ['generic HTML end tag stops at a special element',
      '<svg><foreignObject><x-wrap><div></x-wrap></foreignObject><style>{inert}</style></div></x-wrap></foreignObject></svg>'],
    ['generic HTML end tag can close across non-special foreign elements',
      '<svg><foreignObject><x-wrap><svg><g></x-wrap></foreignObject><style>{link}</style></svg>'],
    ['scoped HTML end tag closes across a special element in scope',
      '<svg><foreignObject><div><section></div></foreignObject><style>{link}</style></svg>'],
    ['table end tag closes implied table children in scope',
      '<svg><foreignObject><table><tbody><tr><td>Cell</table></foreignObject><style>{link}</style></svg>'],
    ['template end tag closes an open HTML child',
      '<svg><foreignObject><template><div></template></foreignObject><style>{link}</style></svg>'],
    ['select end tag closes past ignored HTML start tags',
      '<svg><foreignObject><select><div>Option</select></foreignObject><style>{link}</style></svg>'],
    ['form end tag leaves its HTML child open',
      '<svg><foreignObject><form><div></form></foreignObject><style>{inert}</style></div></foreignObject></svg>'],
    ...['basefont', 'bgsound', 'frame'].map((tag) => [`foreignObject with HTML ${tag}`,
      `<svg><foreignObject><${tag}></foreignObject><style>{link}</style></svg>`]),
    ['unquoted slash in SVG attribute', '<svg><foreignObject data-note=x/><style>{inert}</style></foreignObject></svg>'],
    ['quoted SVG attribute followed by slash', '<svg><foreignObject data-note="x"/><style>{link}</style></svg>'],
    ['self-closing SVG root followed by HTML style', '<svg/><style>{inert}</style>'],
    ['HTML breakout from SVG', '<svg><g><div><style>{inert}</style></div></g></svg>'],
    ...['desc', 'title'].map((tag) => [`SVG ${tag} integration`, `<svg><${tag}><style>{inert}</style></${tag}></svg>`]),
    ...['mi', 'mo', 'mn', 'ms', 'mtext'].map((tag) =>
      [`MathML ${tag} integration`, `<math><${tag}><style/>{inert}</style></${tag}></math>`]),
    ['bogus CDATA comment in MathML mtext', '<math><mtext><![CDATA[> {link}]]></mtext></math>'],
    ['CDATA in MathML mglyph', '<math><mtext><mglyph><![CDATA[> {inert}]]></mglyph></mtext></math>'],
    ['MathML integration point end tag under an HTML child',
      '<math><mi><span></mi><style>{inert}</style></span></mi><style>{link}</style></math>'],
    ['non-HTML annotation-xml bounds a generic end tag',
      '<svg><foreignObject><x-wrap><math><annotation-xml></x-wrap><style>{link}</style></math></x-wrap></foreignObject></svg>'],
    ['MathML mglyph inside mtext', '<math><mtext><mglyph><style>{link}</style></mglyph></mtext></math>'],
    ...['TEXT/HTML', 'application/xhtml+xml', 'text&#47;html', 'TEXT&#X2f;HTML', 'text&sol;html', 'application/xhtml&plus;xml',
      'tex&#116&#0000047;html'].map((encoding) => [`MathML annotation-xml with ${encoding}`,
      `<math><annotation-xml encoding="${encoding}"><style>{inert}</style></annotation-xml></math>`]),
    ['bogus CDATA comment in HTML-encoded MathML annotation-xml',
      '<math><annotation-xml encoding=text&#47;html><![CDATA[> {link}]]></annotation-xml></math>'],
    ...['application/xml', 'text&SOL;html', 'text&solhtml', 'text&amp;#47;html', 'text&#x110000;html'].map((encoding) =>
      [`non-HTML MathML encoding ${encoding}`, `<math><annotation-xml encoding="${encoding}"><style>{link}</style></annotation-xml></math>`]),
    ['only the first encoding attribute counts',
      '<math><annotation-xml encoding="application/xml" ENCODING="text&sol;html"><style>{link}</style></annotation-xml></math>'],
    ['SVG in MathML annotation-xml', '<math><annotation-xml><svg><title><style>{inert}</style></title></svg></annotation-xml></math>'],
  ]) {
    const markup = (original, rewritten) => prefix.replaceAll('{inert}', original)
      .replaceAll('{link}', rewritten) + (trailingLink ? rewritten : '');
    const html = markup(contactLink, contactLink);
    same(rewriteExportPageLinks(html, contactFiles), markup(contactLink, linkedContact),
      `Export HTML rewrites active links around ${name}`);
    const [home] = folderFiles([{ name: 'home.html', text: html }, { name: 'contact.html' }]);
    same(home.text, markup(contactLink, contactLink.replace('/contact', 'contact/')),
      `Folders export rewrites active links around ${name}`);
  }

  const padded = `<div${' '.repeat(8000)}>${bareLink}</div>`;
  query(rewriteExportPageLinks(padded, files) === padded.replace('/contact', 'Contact-2.html'),
    'export preserves long tag whitespace and rewrites the following link');
  const scanTimes = Array.from({ length: 5 }, () => {
    const start = performance.now();
    for (let i = 0; i < 10; i++) rewriteExportPageLinks(padded, files);
    return (performance.now() - start) / 10;
  }).sort((a, b) => a - b);
  query(scanTimes[2] < 2, `export scans 8000 trailing spaces in under 2 ms (median ${scanTimes[2].toFixed(3)} ms)`);

  const website = formFieldHtml({ kind: 'website', label: 'Website(required)' }, (html) => html);
  const websiteInput = /<input\b[^>]*>/.exec(website)?.[0] || '';
  query(/ autocomplete="url" required>/.test(websiteInput), 'the required Website keeps its autocomplete purpose and required constraint');
  const urlPattern = / pattern="([^"]+)"/.exec(websiteInput)?.[1].replaceAll('&lt;', '<');
  query(!!urlPattern, 'the Website input has a pattern');
  const urlConstraints = urlPattern && ['v', 'u'].map((flag) => new RegExp(`^(?:${urlPattern})$`, flag));
  for (const value of [
    'two words', 'example', 'https://', 'https://two words', 'ftp://example.com',
    'https://[:::]', 'https://[1::2::3]', 'https://[1:2:3:4:5:6:7:8::]', 'https://[::ffff:256.1.1.1]',
    'https://256.1.1.1', '256.1.1.1/path', 'https://a.co:65536', 'https://a.co:000000', 'a.co:0',
    'https://a.⒛', 'https://a.🄀', 'https://a.1\u034F',
    'https://a.⒈x1', 'https://a.⒈.com', 'https://a.🄀.com', 'https://１.2.3.4',
    'https://·l.cat', 'https://l·.cat', 'https://a·b.cat', 'https://l·l⒈.cat',
    'https://a。１', 'https://a．1｡', 'a｡１/path', 'https://a.０ｘｆ', 'https://a.０ˣ𝓯', 'https://256。1．1｡1',
  ]) {
    query(urlConstraints?.every((pattern) => !pattern.test(value)), `Website rejects ${JSON.stringify(value)}`);
  }
  for (const value of [
    'http://example.com', 'HTTPS://www.example.test:8080/path?q=1#part', 'www.example.test', 'example.test/path',
    'http://localhost:1', 'https://255.0.12.1:65535/path?q=1#part', '127.0.0.1:00080/',
    'https://[::1]', 'http://[2001:db8::]:65535/#part', 'https://[1:2:3:4:5:6:7:8]',
    'https://[::ffff:192.0.2.128]:443?query', 'https://[1:2:3:4:5:6:192.0.2.128]',
    'https://münchen.de', 'münchen。de', 'https://例え｡テスト', 'https://a.１a', 'https://a.Ⅰ',
    'https://a.①.com', 'https://a.１.com', 'https://a.🄁', 'https://a.Ⅰ.com/🄀',
    'https://a.0xcorp', 'https://a.０ˣ𝓯𝓵𝓸𝔀', 'https://255。0．12｡1:65535',
  ]) {
    query(urlConstraints?.every((pattern) => pattern.test(value)), `Website accepts ${JSON.stringify(value)}`);
  }
  for (const value of [
    'https://1.2.3.4', 'https://a.123', 'https://a.⒈', 'https://a.①', 'https://a.１', 'https://a.⁹', 'https://a.₇',
    'https://a.𝟡', 'https://a.🯷', 'https://a.㊿', 'https://a.𜳰x1', 'https://a.𜳱.com', 'https://a.𜳹',
    'https://a.१२', 'https://a.١', 'https://a.۱۲', 'https://a.0x१२', 'https://l·l.cat', 'https://ｌ·Ｌ.cat', 'https://l·l·l.cat',
  ]) {
    for (const pattern of urlConstraints) {
      query(pattern.test(value) === URL.canParse(value), `Website (${pattern.flags}) agrees with URL.canParse for ${JSON.stringify(value)}`);
    }
  }

  query(!!sendTargetOf({ sendTo: 'service', sendAddress: 'https://user@example.test/submit' })?.error, 'service addresses with credentials are refused before send');
  same(formSendAttrs({ sendTo: 'service', sendAddress: 'https://example.test/submit?a="quoted"&b=2' }),
    ' data-send="service" data-send-to="https://example.test/submit?a=%22quoted%22&amp;b=2"', 'service URLs are escaped for their attribute');
  const requests = [];
  const sendHtml = formSendHtml({ sendTo: 'service', sendAddress: 'https://example.test/submit?a=1&b=2' });
  const win = {};
  const frame = {};
  new Function('window', 'top', 'self', 'performance', 'fetch', 'setTimeout', /<script>([\s\S]*)<\/script>/.exec(sendHtml)[1])(
    win, frame, frame, { now: () => 3000 }, (to, init) => { requests.push([to, init]); return Promise.resolve({ ok: true }); }, (done) => done(),
  );
  const item = (label, value) => {
    const row = {
      hidden: false, disabled: false,
      closest: (selector) => row.hidden && selector.includes('.followup-question-container[hidden]')
        || row.disabled && selector.includes('fieldset.followup-fields[disabled]') ? {} : null,
      matches: () => false,
      querySelector: (selector) => selector.startsWith(':scope')
        ? { cloneNode: () => ({ querySelectorAll: () => [], textContent: label }) } : null,
      querySelectorAll: (selector) => selector === 'input:checked' ? [] : [{ value, closest: () => null }],
    };
    return row;
  };
  const followup = item('Previous answer', 'Stale');
  const disabled = item('Disabled answer', 'Stale too');
  const items = [item('Name', 'Ada'), item('Active answer', 'Here'), followup, disabled];
  const form = {
    dataset: { send: 'service', sendTo: 'https://example.test/submit?a=1&b=2' },
    querySelector: () => null,
    querySelectorAll: () => items,
    matches: (selector) => selector === 'form.fe-form',
  };
  followup.hidden = true;
  disabled.disabled = true;
  await new Promise((resolve, reject) => win.__feFormSend(form, resolve, reject));
  same(requests.map(([to, { method, body }]) => [to, method, [...body]]),
    [['https://example.test/submit?a=1&b=2', 'POST', [['Name', 'Ada'], ['Active answer', 'Here']]]], 'service sends only visible answers in FormData');

  let onSent, copyLine, copyBlob;
  const post = { querySelector: () => null, append: (line) => { copyLine = line; } };
  form.parentNode = { querySelector: () => post };
  const copyDoc = {
    defaultView: { Blob, URL: { createObjectURL: (blob) => { copyBlob = blob; return 'blob:copy'; } }, setTimeout() {} },
    addEventListener: (type, fn) => { if (type === 'fe-form-sent') onSent = fn; },
    createElement: () => ({
      children: [], style: {}, append(child) { this.children.push(child); },
      addEventListener(type, fn) { this[type] = fn; }, click() {}, remove() {},
    }),
    body: { append() {} },
  };
  new Function('document', FORM_COPY_SCRIPT)(copyDoc);
  onSent({ target: form });
  copyLine.children.find((child) => child.className === 'form-copy-download').click();
  same((await copyBlob.text()).split('\n').slice(3, -1), ['Name: Ada', 'Active answer: Here'],
    'the downloaded copy omits filled follow-ups after their option is hidden or disabled');

  const formEvents = {}, pageEvents = {};
  const numberField = { value: '1,234', min: '-10', max: '10', dataset: {}, matches: () => true, setCustomValidity() {} };
  const doc = {
    activeElement: numberField, documentElement: { lang: 'de' },
    defaultView: { addEventListener: (type, fn) => { pageEvents[type] = fn; } },
    addEventListener: (type, fn) => { formEvents[type] = fn; },
  };
  new Function('document', 'setTimeout', FORM_NUMBER_SCRIPT)(doc, (fn) => fn());
  formEvents.focusin({ target: numberField });
  same(numberField.value, '1.234', 'focus shows the number in plain notation');
  formEvents.focusout({ target: numberField });
  same([numberField.value, numberField.dataset.feNum], ['1,234', ''], 'blur preserves an untouched German decimal');
  const submit = { target: { querySelectorAll: () => [numberField] } };
  formEvents.focusin({ target: numberField });
  numberField.selectionStart = 4;
  numberField.selectionEnd = 5;
  formEvents.beforeinput?.({ target: numberField });
  numberField.value = '1.235';
  formEvents.input({ target: numberField });
  formEvents.focusout({ target: numberField });
  same([numberField.value, numberField.dataset.feNum], ['1,235', ''], 'editing the last digit keeps the German decimal within bounds');
  pageEvents.submit(submit);
  same([numberField.value, numberField.dataset.feNum], ['1.235', ''], 'German decimal edits are submitted in plain notation');

  numberField.value = '-1,234';
  formEvents.input({ target: numberField });
  pageEvents.submit(submit);
  pageEvents['fe-form-sent'](submit);
  same([numberField.value, numberField.dataset.feNum], ['-1.234', ''], 'submit and its copy preserve a negative German decimal within bounds');
  numberField.selectionStart = 0;
  numberField.selectionEnd = numberField.value.length;
  formEvents.beforeinput?.({ target: numberField });
  numberField.value = '-2.345';
  formEvents.input({ target: numberField });
  same(numberField.dataset.feNum, 'min', 'a freshly typed German thousands separator still applies the negative minimum');

  formEvents.focusout({ target: numberField });
  numberField.value = '1,234';
  formEvents.focusin({ target: numberField });
  const editNumber = (value, inputType) => {
    const event = { target: numberField, inputType };
    formEvents.beforeinput?.(event);
    numberField.value = value;
    formEvents.input(event);
  };
  numberField.selectionStart = 0;
  numberField.selectionEnd = numberField.value.length;
  editNumber('2.345', 'insertFromPaste');
  same(numberField.dataset.feNum, 'max', 'a full replacement with a German thousands separator exceeds the maximum');
  editNumber('1.234', 'historyUndo');
  same(numberField.dataset.feNum, '', 'Undo restores the German decimal within bounds');
  pageEvents.submit(submit);
  same(numberField.value, '1.234', 'Undo restores the German decimal sent on submit');
  editNumber('2.345', 'historyRedo');
  same(numberField.dataset.feNum, 'max', 'Redo restores the German thousands value after submit normalized the decimal');
  editNumber('1.234', 'historyUndo');
  pageEvents['fe-form-sent'](submit);
  same([numberField.value, numberField.dataset.feNum], ['1.234', ''], 'Undo also restores the decimal for the submitted copy');
  const numericBound = { min: '-5' };
  same([writeNumberBound(numericBound, 'min', `-${'9'.repeat(310)}`), numericBound.min], [false, '-5'], 'an overflowing number bound is refused');

  const date = { earliest: '2024-02-29' };
  same([writeDateBound(date, 'latest', '2024-02-28', '2024-02-28'), date.latest], [false, undefined], 'a latest date before the earliest is refused');
  same([writeDateBound(date, 'latest', '2024-02-29', '2024-02-28'), dateError('2024-02-29', date, '2024-02-28')], [true, null], 'the leap day at both bounds is allowed');
  same(dateLimits({ earliest: '2023-02-29', latest: '0000-01-01' }, '2024-02-28'), {}, 'impossible dates in saved bounds are ignored');
  let relative;
  try { relative = dateLimits({ earliest: { days: Infinity }, latest: { days: 1 } }, '2024-02-28'); } catch (e) { relative = e.name; }
  same(relative, { max: '2024-02-29' }, 'an invalid saved offset does not suppress the valid leap-day bound');
  same(dateLimits({ earliest: 'today', latest: { days: 1 } }, '9999-12-31'), { min: '9999-12-31' }, 'an offset beyond the supported year range does not emit a broken bound');
  same(dateError('2023-02-29', { earliest: '2024-01-01' }, '2024-02-28'), null, 'an impossible date is not reported as an early date');

  same(fieldsFromText('Name*\rEmail\r\nSize: Small, Large\u2028Delivery [One of-a-kind | Standard]').fields, [
    { tile: 'Text', label: 'Name', required: true },
    { tile: 'Email', label: 'Email', required: false },
    { tile: 'Dropdown', label: 'Size', required: false, options: ['Small', 'Large'] },
    { tile: 'Dropdown', label: 'Delivery', required: false, options: ['One of-a-kind', 'Standard'] },
  ], 'pasted lines split at each line ending and keep punctuated option text');

  same(['-1', '2.5', '5001', 'Infinity', true].map((limit) => [limitAttr({ limit }), limitCountHtml({ limit })]),
    [['', ''], ['', ''], ['', ''], ['', ''], ['', '']], 'invalid saved character limits emit neither maxlength nor a counter');
  let countInput;
  bindFormLimit({ defaultView: {}, addEventListener: (type, fn) => { if (type === 'input') countInput = fn; } });
  const count = { dataset: { limit: '2' } };
  const field = { value: 'A😀B', matches: () => true, closest: () => ({ querySelector: () => count }) };
  countInput({ target: field });
  same([field.value, count.textContent], ['A', '1 / 2'], 'truncation leaves a whole Unicode character and an accurate count');

  const words = wordsFor('en');
  same(words.min('Price {v}', '3'), 'Price {v} must be 3 or more.', 'text from the field label is not read as a message placeholder');
  let fallback;
  try { fallback = wordsFor('constructor').required('Name'); } catch (e) { fallback = e.name; }
  same(fallback, 'Name is required.', 'an unknown page language falls back to English');
  same(wordsFor('pt_BR').day('2024-02-29'), wordsFor('pt-BR').day('2024-02-29'), 'underscore locales use the same localized date as BCP 47 tags');

  const attrs = { 'aria-invalid': 'true', 'aria-describedby': 'existing-note' };
  const existing = { dataset: {}, removeAttribute: (key) => { delete attrs[key]; } };
  const validControl = { form: { matches: () => true, classList: { contains: () => false } }, willValidate: true, validity: { valid: true }, closest: () => errorItem };
  const detached = { form: null, willValidate: true, validity: { valid: false } };
  const errorItem = { querySelector: () => null, querySelectorAll: (sel) => {
    if (sel === 'input, select, textarea') return [validControl, detached];
    return sel === '[aria-invalid]' && attrs['aria-invalid'] ? [existing] : [];
  } };
  const errorWin = { MutationObserver: class { observe() {} } };
  bindFormErrors({ defaultView: errorWin, documentElement: { lang: 'en' }, querySelectorAll: () => [], addEventListener() {} }, wordsFor);
  errorWin.__feCheckFields({ querySelectorAll: () => [validControl] });
  same(attrs, { 'aria-invalid': 'true', 'aria-describedby': 'existing-note' }, 'validation leaves ARIA from another source intact');

  const element = (...classes) => ({ classList: { contains: (c) => classes.includes(c), add() {} } });
  const input = element('form-item'), end = element('form-break'), trap = element('form-gotcha'), error = element('form-send-error'), script = element();
  const button = { ...element('form-button-wrapper'), querySelector: () => null };
  const inserted = [];
  const stepForm = {
    children: [input, end, trap, error, script, button], dataset: {}, classList: { add: () => { stepForm.stepped = true; } },
    insertBefore: (el) => inserted.push(el),
    querySelectorAll: () => inserted.filter((el) => el.className.split(' ').includes('form-step')),
    querySelector: (selector) => selector.endsWith('.form-break') ? end : selector.endsWith('.form-button-wrapper') ? button : {},
  };
  bindFormSteps({
    defaultView: { addEventListener() {}, MutationObserver: class { observe() {} } },
    querySelectorAll: () => [stepForm], addEventListener() {},
    createElement: () => ({ ...element(), append() {}, setAttribute() {} }),
  });
  query(!stepForm.stepped && end.hidden, 'a trailing Page Break with service metadata does not create an empty step');
};
