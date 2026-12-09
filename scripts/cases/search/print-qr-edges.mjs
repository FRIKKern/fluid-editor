import { PRINT_QR_SCRIPT, printAddress, qrMatrix, qrSvg } from '../../../app/src/print-qr.js';
import { pageQrHtml } from '../../../app/src/print-site-qr.js';
import { QR_SHOW_SCRIPT } from '../../../app/src/qr-show.js';

export default async ({ query }) => {
  const m = qrMatrix('https://example.test/');
  query(qrSvg(m, '2" & 5').includes('width="2&quot; &amp; 5" height="2&quot; &amp; 5"'),
    'Print QR: SVG dimensions are escaped as attributes');
  query(qrMatrix('é'.repeat(106))?.length === 57 && qrMatrix('é'.repeat(107)) === null,
    'Print QR: the upper limit is measured in UTF-8 bytes');
  query(printAddress('https://example.test/site.html#/food%25', '', 'food%') === 'https://example.test/site.html#/food%25',
    'Print QR: a literal percent in a page route stays encoded');
  let site = '';
  try { site = pageQrHtml('https://example.test', 'café\ud800.html'); } catch {}
  query(site.includes('https://example.test/caf%C3%A9%EF%BF%BD.html'), 'Print Site QR: the URL uses the same Unicode replacement as the file bytes');
  const longFile = `${'a'.repeat(220)}.html`;
  const longSite = pageQrHtml('https://example.test', longFile);
  query(longSite.includes(`<p>https://example.test/${longFile}</p>`) && !longSite.includes('<svg'),
    'Print Site QR: an address too long to encode prints by itself');

  const activePage = { dataset: { page: 'café' }, getAttribute: () => 'mailto:menu@example.test' };
  const listeners = new Map();
  const win = { location: { href: 'https://example.test/site.html#/caf%C3%A9' },
    addEventListener: (name, fn) => listeners.set(name, fn),
    navigator: { clipboard: { writeText: async () => { throw new Error('denied'); } } },
    clearTimeout() {}, setTimeout() {} };
  let copied = '';
  const el = (tag) => ({
    tag, style: {}, children: [], isConnected: true,
    setAttribute() {},
    addEventListener(name, fn) { this[name] = fn; },
    append(...children) { for (const c of children) { c.parent = this; this.children.push(c); } },
    focus() { doc.activeElement = this; },
    select() { this.focus(); },
    remove() { this.parent.children = this.parent.children.filter((c) => c !== this); this.isConnected = false; },
    firstElementChild: { style: {} },
  });
  const doc = {
    defaultView: win, body: el('body'), head: el('head'), createElement: el,
    querySelector: (selector) => selector.startsWith('main') ? activePage
      : selector.startsWith('link') ? { getAttribute: () => 'https://example.test/sub/menu.html' } : null,
    execCommand: () => { copied = doc.activeElement.value; return true; },
  };
  new Function('document', PRINT_QR_SCRIPT)(doc);
  new Function('document', QR_SHOW_SCRIPT)(doc);
  listeners.get('keydown')({ key: 'q', preventDefault() {} });
  const [printed, overlay] = doc.body.children;
  const copy = overlay.children[0].children.find((c) => c.textContent === 'Copy link');
  const address = 'https://example.test/sub/caf%C3%A9.html';
  query(printed.children[0].textContent.endsWith(address) && overlay.children[0].children.some((c) => c.textContent === address),
    'Print and screen QR: a bad page canonical falls back to the head canonical for the shown route');
  copy.focus();
  copy.click();
  await new Promise(setImmediate);
  query(copied === address && copy.textContent === 'Copied' && doc.activeElement === copy && doc.body.children.length === 2,
    'Screen QR: clipboard denial tries the fallback, clears the textarea, and restores focus');
};
