// Run the same script page.html and Export HTML use against a small document fixture.
import { HEADING_LINKS_SCRIPT } from '../../app/src/heading-links.js';

const bind = new Function('document', HEADING_LINKS_SCRIPT);
const idsOf = (nodes) => nodes.map((node) => node.id).join(', ');

function page(rows, hash = '', inEditor = false) {
  const fixture = { nodes: [], scrolledTo: null };
  fixture.draw = (entries) => {
    // linkRight: where the heading's '#' button would end, absolutely placed (its getBoundingClientRect().right).
    fixture.nodes = entries.map(([tag, textContent, id = '', area = 'block', linkRight = 0]) => ({
      tag, textContent, id, area, linkRight, children: [],
      matches: (selector) => selector.split(', ').includes(tag),
      closest: (selector) => area === 'editable' && selector.includes('[contenteditable]'),
      querySelector(selector) { return this.children.find((child) => `.${child.className}` === selector); },
      classList: { contains: () => false, add() {} },
      append(node) { node.parent = this; this.children.push(node); },
      prepend(node) { this.children.unshift(node); },
      scrollIntoView() { fixture.scrolledTo = this; },
    }));
  };
  fixture.draw(rows);
  let redraw, frame;
  const doc = {
    defaultView: {
      frameElement: inEditor ? { id: 'site-frame' } : null,
      location: { hash },
      getComputedStyle: () => ({ getPropertyValue: () => '0px', scrollPaddingTop: '0px' }),
      addEventListener() {},
      MutationObserver: class { constructor(callback) { redraw = callback; } observe() {} },
      requestAnimationFrame: (callback) => { frame = callback; },
    },
    createElement: () => {
      const on = new Set();
      return { setAttribute() {}, addEventListener() {}, style: {},
        classList: { contains: (c) => on.has(c), add: (c) => on.add(c), remove: (c) => on.delete(c) },
        // Moved left of its heading (fe-hlink-in), it ends at the heading's left, 22 in.
        getBoundingClientRect() { return on.has('fe-hlink-in') ? { left: 4, right: 22 } : { left: 0, right: this.parent?.linkRight ?? 0 }; } };
    },
    documentElement: { style: { setProperty() {} }, clientWidth: 390 },
    head: { append() {} },
    body: { append() {} },
    getElementById: (id) => fixture.nodes.find((node) => node.id === id),
    querySelectorAll(selector) {
      if (selector === '[id]') return fixture.nodes.filter((node) => node.id);
      if (selector === '.fe-hlink') return fixture.nodes.flatMap((node) => node.children.filter((child) => child.className === 'fe-hlink'));
      const tags = selector.match(/\bh[1-6]\b/g) || [];
      const blocksOnly = selector.includes('.sqs-block-html');
      return fixture.nodes.filter((node) => tags.includes(node.tag) && (!blocksOnly || node.area !== 'other'));
    },
  };
  bind(doc);
  fixture.redraw = (entries) => { fixture.draw(entries); redraw(); frame(); };
  return fixture;
}

export function checkPublishedHeadings(html) {
  const errors = [];
  const query = (ok, what) => { if (!ok) errors.push(what); };
  const main = html.slice(html.indexOf('<main '), html.indexOf('</main>'));
  const anchor = main.match(/<section [^>]*\sid="([^"]+)"/)?.[1];
  const headings = [...main.matchAll(/<(h[1-6])>([^<]*)<\/\1>/g)]
    .map(([, tag, words]) => [tag, words.replaceAll('&amp;', '&')]);
  const example = page([['section', '', anchor], ...headings], '#our-services-3');
  query(html.includes(HEADING_LINKS_SCRIPT), 'Export HTML installs the heading-link script');
  query(idsOf(example.nodes) === 'our-services, our-services-2, our-services-3, hours-prices',
    'the published section anchor keeps its ID and both Text headings and the Markdown heading get distinct IDs');
  query(example.scrolledTo === example.nodes[2], 'the second Text heading can be opened by its generated ID');

  const single = page([['h2', 'Getting started']], '#getting-started');
  query(idsOf(single.nodes) === 'getting-started', 'a single heading gets an ID from its text');
  query(single.scrolledTo === single.nodes[0], 'an initial heading fragment scrolls to its generated ID');

  const levels = [
    ['h1', 'Shared title'], ['h2', 'Shared title'], ['h3', 'Shared title'],
    ['h4', 'Fourth'], ['h5', 'Fifth'], ['h6', 'Sixth'],
  ];
  const all = page(levels, '#sixth');
  const expected = 'shared-title, shared-title-2, shared-title-3, fourth, fifth, sixth';
  query(idsOf(all.nodes) === expected, 'H1–H6 get IDs in document order, across Text and Markdown blocks');
  query(all.scrolledTo === all.nodes[5], 'an H6 can be the target of an initial heading fragment');
  all.redraw(levels);
  query(idsOf(all.nodes) === expected, 'redrawing the same headings assigns the same IDs');

  const reserved = page([
    ['section', '', 'guide'], ['h3', 'Guide'], ['h4', 'Guide'],
    ['h2', 'An explicit heading', 'guide-2'], ['h5', 'A custom ID', 'Custom.É'],
  ], '#Custom.%C3%89');
  query(idsOf(reserved.nodes) === 'guide, guide-3, guide-4, guide-2, Custom.É',
    'generated IDs skip section anchors and later explicit IDs without changing either');
  query(reserved.scrolledTo === reserved.nodes[4], 'an encoded fragment opens a heading with an explicit ID');

  const edge = page([
    ['h2', '✨  世界 — Café!  ✨'], ['h3', '世界 Cafe\u0301'], ['h4', ''],
    ['h5', '  !! … ?  '], ['h6', '   \t '],
  ], '#%E4%B8%96%E7%95%8C-caf%C3%A9');
  query(idsOf(edge.nodes) === '世界-café, 世界-café-2, section, section-2, section-3',
    'non-ASCII letters survive, equivalent accents agree, and empty or punctuation-only headings get numbered fallbacks');
  query(edge.scrolledTo === edge.nodes[0], 'an encoded non-ASCII fragment opens the generated heading');

  const other = page([['h2', 'Code block heading', '', 'other'], ['h5', 'Editable heading', '', 'editable']]);
  query(other.nodes.every((node) => !node.id), 'code and editable headings are outside the Text and Markdown heading pass');
  // Scout 7 at 390: 'Move and resize' ended at 373 and its '#' at 424, cut off by the window's right edge (390).
  const phone = page([['h2', 'Move and resize', '', 'block', 424], ['h2', 'Short', '', 'block', 200], ['h3', 'Edge', '', 'block', 390]]);
  const flows = phone.nodes.map((node) => !!node.querySelector('.fe-hlink')?.classList.contains('fe-hlink-in'));
  query(flows.join() === 'true,false,false',
    "a heading's '#' that would end past the window's right edge moves left of the heading; one inside the window stays placed");
  query(HEADING_LINKS_SCRIPT.includes('.fe-hlink.fe-hlink-in{right:100%;top:0;') && !/fe-hlink-in\{[^}]*position:static/.test(HEADING_LINKS_SCRIPT),
    "the moved '#' stays absolutely placed (no heading wraps or moves), ending at the heading's left edge");
  const editor = page([['h5', 'Editor only']], '', true);
  query(idsOf(editor.nodes) === '', 'the editor frame receives no published heading IDs');
  return errors;
}
