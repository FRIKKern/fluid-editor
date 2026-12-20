// U6: a static reading view must still say what the reader's interactive pictures say.
import { emailHtml, emailPackage, terminalText } from '../../../app/src/preview-outputs.js';
import { markdownHtml } from '../../../app/src/markdown.js';
import { htmlAttribute } from '../../../app/src/html-attributes.js';

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const page = (...blocks) => ({ sections: [{ blocks }] });
const picture = (options) => ({ type: 'image', src: png, ...options });
const text = (html) => ({ type: 'text', html });
const md = (source) => ({ type: 'markdown', text: source });
const images = (html) => [...html.matchAll(/<img\b[^>]*>/g)].map(([tag]) => [htmlAttribute(tag, 'src'), htmlAttribute(tag, 'alt')]);
const words = (model) => terminalText(model).split('\n').slice(1, -1).map((l) => l.slice(2, -2).trim()).join(' ');

export default ({ errors }) => {
  const check = (ok, why) => { if (!ok) errors.push('Reading views: ' + why); };
  checkLinks(check);
  const hotspots = [
    { title: 'Ferry dock', text: 'Boats leave hourly', href: 'https://example.org/dock' },
    { title: 'Cafe', text: 'Opens at seven' }, { href: 'https://example.org/pier' },
  ];
  const compare = { compare: true, compareSrc: 'cid:after', compareAlt: 'After the storm' };
  const model = page(picture({ hotspots, alt: 'Harbour map' }),
    picture({ ...compare, alt: 'Before the storm', beforeLabel: 'June', afterLabel: 'July' }));
  const local = new Map([['cid:after', png], ['cid:part1', png], ['blob:local', png]]);
  const email = emailHtml(model, local), terminal = words(model);
  for (const view of [email, terminal]) {
    check(/Harbour map.*1\. .*Ferry dock.*Boats leave hourly.*Learn more.*2\. .*Cafe.*Opens at seven.*3\. .*Learn more/s.test(view)
      && view.split('Ferry dock').length === 2, 'numbered hotspot cards, including a link without a title, appear once');
    check(/June.*Before the storm.*July.*After the storm/s.test(view), 'each Compare picture gets its label');
    check(view.includes('https://example.org/pier'), 'link-only hotspot keeps its address');
  }
  check(/href="https:\/\/example.org\/dock"[^>]*>Learn more<\/a>/.test(email)
    && terminal.includes('Learn more (https://example.org/dock)'), 'hotspot action names its destination');
  const pack = emailPackage(model, local);
  check(images(email)[2]?.[0] === png && images(pack.html)[2]?.[0] === 'cid:after'
    && pack.attachments.some((a) => a.cid === 'after'), 'Compare uses the same mail parts as the main image');
  for (const output of [emailHtml, words]) {
    const hidden = output(page(...[{ lightbox: true }, { href: '/port' }, { empty: true }].map((opt) =>
      picture({ hotspots, ...compare, ...opt }))));
    check(!/Ferry dock|After the storm|Learn more/.test(hidden), 'respect the reader exclusions for interactive layers');
    const labels = output(page(picture({ ...compare, alt: 'Old' }), picture({ ...compare, beforeLabel: '', afterLabel: '' })));
    check(labels.split('Before').length === 2 && labels.split('After the storm').length === 3, 'default and hidden Compare labels');
  }

  const source = '![Chart](cid:part1)\n\n![Blob](blob:local)\n\n![Data](' + png + ')';
  const charts = page(md(source)), mail = emailPackage(charts, local);
  check(images(emailHtml(charts, local)).map(([src, alt]) => src === png && alt).join() === 'Chart,Blob,Data'
    && images(mail.html)[0]?.[0] === 'cid:part1' && mail.attachments.length === 2, 'local Markdown images use mail packaging');
  check(words(charts).includes('[Image: Chart] [Image: Blob] [Image: Data]'), 'Markdown image stand-ins');
  check(!/cid:|blob:/.test(markdownHtml(source)) && !/href=/.test(emailHtml(page(md('[link](cid:part1)')))),
    'only preview image sources opt into local addresses');

  const unnamed = page(picture({ filename: 'dock.png', href: 'https://example.org/dock' }),
    picture({ src: '/missing', alt: '  ', href: 'https://example.org/gone' }));
  const links = emailHtml(unnamed);
  check(/<a [^>]*><img [^>]*alt="dock.png"[^>]*>.*https:\/\/example.org\/dock<\/a>/.test(links)
    && /<a [^>]*>Image.*https:\/\/example.org\/gone<\/a>/.test(links), 'links have names and visible destinations even without bytes');
  check(words(unnamed).includes('[Image: dock.png] (https://example.org/dock)')
    && words(unnamed).includes('[Image: Image] (https://example.org/gone)'), 'terminal names altless links');

  const entities = 'Caf&eacute; &mdash; &copy; &NotEqualTilde; &amp;copy;';
  const accents = page(text('<p>' + entities + '</p>'), md(entities));
  check(emailHtml(accents).split('Café — © ≂̸ &amp;copy;').length === 3 && words(accents).split('Café — © ≂̸ &copy;').length === 3,
    'HTML5 references, including two-code-point names, are decoded exactly once in text and Markdown');
  const paths = page(text('<a href="/services">Services</a>'), md('[Contact](contact)'), { type: 'button', label: 'About', href: '/about' });
  const absolute = emailHtml({ ...paths, source: 'https://example.org/port/index.html' });
  check(['services', 'port/contact', 'about'].every((path) => absolute.includes('href="https://example.org/' + path + '"')),
    'email links resolve against the document URL');
  check(!emailHtml(paths).includes('<a') && /Services.*Contact.*About/.test(emailHtml(paths)), 'without a base retain only link text');
  const small = emailHtml(page(text('<h5>Five</h5><h6>Six</h6><code>hello\x00\x1b&#27;</code><pre>code</pre>')));
  check(!/[\x00\x1b]/.test(small), 'strip literal and encoded controls');
  for (const tag of ['h5', 'h6', 'code', 'pre']) {
    check(new RegExp('<' + tag + ' [^>]*font-size:1[6-9]px').test(small), 'email ' + tag + ' is at least 16px');
  }
};

function checkLinks(check) {
  const href = 'https://example.org/contact-form';
  const action = (block, label) => {
    const model = page(block), html = emailHtml(model);
    const links = [...html.matchAll(/(<a [^>]*>)(.*?)<\/a>/gs)];
    check(links.length === 1 && htmlAttribute(links[0][1], 'href') === href && links[0][2] === label,
      block.type + ' has exactly one link around ' + label);
    const expected = label === href ? href : label + ' (' + href + ')';
    check(words(model) === expected, block.type + ' prints its destination once for ' + label);
  };
  for (const label of ['post@example.org', 'www.example.org', 'Visit www.example.org today', 'https://example.org/buy']) {
    action({ type: 'button', label, href }, label);
    action(md('[' + label + '](' + href + ')'), label);
  }
  for (const media of [{ type: 'embed', embedUrl: href }, { type: 'video', videoUrl: href }, { type: 'video', video: { src: href } }]) {
    action(media, href);
    action({ ...media, description: 'post@example.org' }, 'post@example.org');
  }
  action({ type: 'button', label: href, href }, href);
  const inline = page(text('See <a href="' + href + '"><b>https://example.org</b>/contact-form</a> today'));
  check(words(inline) === 'See ' + href + ' today', 'only compare the words inside the link to its destination');
  const quoted = 'mailto:post@example.org" onmouseover="alert(2)';
  const tag = emailHtml(page({ type: 'button', label: 'Send', href: quoted })).match(/<a [^>]*>/)?.[0];
  check(tag && htmlAttribute(tag, 'href') === new URL(quoted).href && htmlAttribute(tag, 'onmouseover') === null,
    'a quote in a mail address stays inside the escaped href attribute');
  const markup = '<img src=x onerror=alert(1)>', escaped = '&lt;img src=x onerror=alert(1)&gt;';
  const absent = emailHtml(page({ type: 'image', src: 'https://example.org/a.png', alt: markup },
    text('<p><img src="https://example.org/b.png" alt="' + escaped + '"></p>')));
  check(absent.split(escaped).length === 3 && !/<img\b/i.test(absent), 'alt words of a picture without bytes stay escaped');
  const beside = 'mailto:a@example.org"><img/src=x/onerror=alert(2)>';
  const unnamed = emailHtml(page({ type: 'image', src: 'https://example.org/a.png', alt: '', href: beside }));
  check(unnamed.includes('&quot;&gt;&lt;img/src=x/onerror=alert(2)&gt;</a>') && !/<img\b/i.test(unnamed),
    'the address printed beside an unnamed picture stays escaped');
  const labels = page(
    { type: 'accordion', items: [{ title: 'Where', description: 'www.harbour.org' }] },
    { type: 'shape', standin: 'quote', quote: 'writer@example.org', source: '' },
    { type: 'form', fields: [{ label: 'www.booking.org' }] });
  for (const view of [emailHtml(labels), words(labels)]) {
    check(/www\.harbour\.org.*writer@example\.org.*www\.booking\.org/s.test(view) && !/<a |mailto:|https?:/.test(view),
      'addresses in accordion, quote and form words stay plain');
  }
  const literal = page({ type: 'button', label: '<b>A & B</b> **literal**', href: 'javascript:alert(1)' });
  check(emailHtml(literal).includes('&lt;b&gt;A &amp; B&lt;/b&gt; **literal**') && !emailHtml(literal).includes('<a ')
    && words(literal) === '<b>A & B</b> **literal**', 'button words stay literal even when the address is refused');
  const plain = page(md('Visit www.example.org today'));
  check(emailHtml(plain).includes('href="http://www.example.org/"'), 'bare Markdown addresses still autolink');
  // The editor allows these actions. A mail client cannot perform them.
  const coupon = page({ type: 'button', label: 'post@example.org', href: 'copy:SUMMER' });
  check(!emailHtml(coupon).includes('<a ') && words(coupon) === 'post@example.org: SUMMER',
    'a copy action keeps its value without turning its label into a mail link');
  const actions = emailHtml(page(text('<a href="copy:SUMMER">Coupon</a> <a href="event:meet">Meet</a>')));
  check(!actions.includes('<a ') && actions.includes('Coupon Meet'), 'email excludes editor-only schemes after URL resolution');
}
