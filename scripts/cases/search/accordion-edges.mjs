import { itemLink, bindItemLinks } from '../../../app/src/accordion-link.js';
import { ACCORDION_ALL_SCRIPT } from '../../../app/src/accordion-all.js';

export default ({ query }) => {
  const page = 'https://site.example/faq?from=menu';
  query(itemLink(`${page}#old`, '') === page && itemLink(page, null) === page, 'an empty or missing accordion ID adds no fragment');
  const id = 'answer#2:%[]&"é';
  const link = itemLink(`${page}#old\nfragment`, id);
  query(link === `${page}#${encodeURIComponent(id)}`, 'an accordion link replaces the whole old fragment and encodes the literal ID');

  const appended = [], target = { id }, title = '<FAQ "item">';
  const row = {
    querySelector: (s) => s.includes('click-target') ? target : s.includes('fe-item-link') ? appended[0] : { textContent: title },
    append: (btn) => appended.push(btn),
    classList: { add() {}, remove() {} },
  };
  const doc = {
    defaultView: { top: {}, __feTop: true, location: { href: 'about:srcdoc#button-faq-1' } },
    body: { append() {} }, head: { append() {} }, addEventListener() {},
    querySelectorAll: () => [row],
    createElement: () => ({
      remove: () => appended.pop(),
      getAttribute(k) { return this[k]; },
      setAttribute(k, v) { this[k] = v; },
    }),
  };
  bindItemLinks(doc, itemLink);
  query(appended.length === 0, 'the Export Preview srcdoc frame has no accordion copy button');
  doc.defaultView.location.href = page;
  bindItemLinks(doc, itemLink);
  query(appended[0]?.['aria-label'] === `Copy link to ${title}`, 'a sealed published accordion gets a copy button with the literal title as its label');
  doc.defaultView.top = doc.defaultView;
  bindItemLinks(doc, itemLink);
  target.id = '';
  bindItemLinks(doc, itemLink);
  query(appended.length === 0, 'an accordion losing its ID also loses its copy button');

  const listeners = {}, siblings = [], items = Array.from({ length: 3 }, () => ({
    matches: (s) => s === '.accordion-item',
    hasAttribute: () => false,
  }));
  items.push({ matches: () => false, hasAttribute: () => false });
  const list = {
    children: items, ownerDocument: null,
    get previousElementSibling() { return siblings.at(-1); },
    before: (btn) => siblings.push(btn),
  };
  const win = { location: { href: page }, MutationObserver: class { observe() {} } };
  const accordion = {
    defaultView: win, body: {}, documentElement: {},
    querySelectorAll: (s) => s === 'ul.accordion-items-container' ? [list] : [],
    createElement: () => ({ style: {} }),
    addEventListener: (type, handler, capture) => { listeners[`${type}:${!!capture}`] = handler; },
  };
  win.top = win;
  win.__itemLinks = true;
  list.ownerDocument = accordion;
  new Function('document', ACCORDION_ALL_SCRIPT)(accordion);
  query(siblings.length === 0, 'a non-item child does not give a three-item accordion an Expand all button');
  const stray = { closest: () => null };
  let handled = true;
  try { listeners['click:true']({ target: { closest: () => stray } }); } catch { handled = false; }
  query(handled, 'the accordion handler ignores a title outside an accordion item');
};
