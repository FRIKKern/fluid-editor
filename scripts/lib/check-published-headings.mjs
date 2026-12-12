// Run the same script page.html and Export HTML use against a small document fixture.
import { HEADING_LINKS_SCRIPT } from '../../app/src/heading-links.js';

const bind = new Function('document', HEADING_LINKS_SCRIPT);
const idsOf = (nodes) => nodes.map((node) => node.id).join(', ');

function page(rows, hash = '', inEditor = false) {
  const fixture = { nodes: [], scrolledTo: null, watched: [] };
  fixture.draw = (entries) => {
    // linkRight: where the heading's '#' button would end, absolutely placed (its getBoundingClientRect().right); inLeft:
    // where it would start hung left of the heading (fe-hlink-in), 4 unless given.
    fixture.nodes = entries.map(([tag, textContent, id = '', area = 'block', linkRight = 0, inLeft = 4]) => ({
      tag, textContent, id, area, linkRight, inLeft, children: [],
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
      MutationObserver: class { constructor(callback) { redraw = callback; } observe(target, options) { fixture.watched.push([target === doc.head ? 'head' : target === doc.body ? 'body' : '?', !!options?.childList]); } },
      requestAnimationFrame: (callback) => { frame = callback; },
    },
    createElement: () => {
      const on = new Set();
      return { setAttribute() {}, addEventListener() {}, style: {},
        classList: { contains: (c) => on.has(c), add: (...c) => c.forEach((x) => on.add(x)), remove: (...c) => c.forEach((x) => on.delete(x)) },
        // Moved left of its heading (fe-hlink-in), it starts at inLeft (4: 22 in, room enough); flowing after the words
        // (fe-hlink-wrap), it drops under the last one, inside the window.
        getBoundingClientRect() {
          if (on.has('fe-hlink-in')) { const left = this.parent?.inLeft ?? 4; return { left, right: left + 18 }; }
          return on.has('fe-hlink-wrap') ? { left: 16, right: 40 } : { left: 0, right: this.parent?.linkRight ?? 0 };
        } };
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
  // Scout 10 at 390 with 200 % text: About's '#' ended at 425 and had no room left of its heading either (it would start
  // at -30), so it hung back past the edge; with text spacing every page scrolled sideways (438 in 390).
  const big = page([['h2', 'Our story so far', '', 'block', 425, -30], ['h2', 'Near', '', 'block', 425, -3], ['h3', 'Fits', '', 'block', 380]]);
  const placed = big.nodes.map((node) => { const b = node.querySelector('.fe-hlink'); return [b?.classList.contains('fe-hlink-in'), b?.classList.contains('fe-hlink-wrap'), b?.getBoundingClientRect().right]; });
  query(JSON.stringify(placed.map(([i, w]) => [!!i, !!w])) === '[[false,true],[true,false],[false,false]]' && placed.every(([, , r]) => r <= 390),
    `200 % text at 390: a '#' with no room on either side of its heading flows after its words (fe-hlink-wrap), not past the window; one a few px short still hangs left; none ends past 390: ${JSON.stringify(placed)}`);
  query(/\.fe-hlink\.fe-hlink-wrap\{position:static;display:inline-block[;}]/.test(HEADING_LINKS_SCRIPT),
    "the flowing '#' is an inline box after the heading's last word (position static, inline-block), so it wraps under it inside the window");
  // Scout 10's text spacing comes as a <style> added to the head after the page drew: each '#' is placed again then.
  query(big.watched.some(([t, c]) => t === 'head' && c) && big.watched.some(([t, c]) => t === 'body' && c),
    `a style added to the head later (WCAG 1.4.12 text spacing) places each '#' again, as a redraw of the body does: watched ${JSON.stringify(big.watched)}`);
  // Scout 9 at 390: each '#' was 16 to 22 wide and rested at .4 on a touch screen, 2.3:1 on the starter purple.
  const rule = (sel) => HEADING_LINKS_SCRIPT.match(new RegExp(`(?:^|[}'])${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{([^}]*)\\}`))?.[1] || '';
  const base = rule('.fe-hlink');
  query(/(^|;)min-width:24px(;|$)/.test(base) && /(^|;)min-height:24px(;|$)/.test(base) && /(^|;)box-sizing:border-box(;|$)/.test(base) && /(^|;)position:absolute(;|$)/.test(base),
    "every heading's '#' is 24 by 24 or more, padding in, and still absolutely placed (WCAG 2.5.8)");
  const restOp = Number(HEADING_LINKS_SCRIPT.match(/@media \(hover:none\)\{\.fe-hlink\{opacity:([\d.]+)\}\}/)?.[1]);
  const focusOp = Number(rule('.fe-hlink-h:hover .fe-hlink,.fe-hlink:focus,.fe-hlink:focus-visible,.fe-hlink:hover').match(/opacity:([\d.]+)/)?.[1]);
  const lum = (c) => c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (ink, bg, op) => { const a = lum(ink.map((v, i) => v * op + bg[i] * (1 - op))), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  // Black on the starter purple, the two palettes nearest 4.5:1 a heading may have (black on grey, white on grey), and a
  // dark theme's heading at 3.4:1 (scout 9's walk on the starter's dark section).
  const palettes = [[[0, 0, 0], [181, 100, 247]], [[0, 0, 0], [118, 118, 118]], [[255, 255, 255], [118, 118, 118]], [[255, 255, 255], [138, 138, 138]]];
  query(restOp > 0 && palettes.every(([ink, bg]) => ratio(ink, bg, restOp) >= 3),
    `a heading's '#' at rest on a touch screen keeps 3:1 against its background (WCAG 1.4.11): at ${restOp}, ${palettes.map(([ink, bg]) => ratio(ink, bg, restOp).toFixed(2)).join(', ')}`);
  query(focusOp > 0 && palettes.every(([ink, bg]) => ratio(ink, bg, focusOp) >= 3),
    `a focused heading's '#' keeps 3:1 against its background (WCAG 1.4.11): at ${focusOp}, ${palettes.map(([ink, bg]) => ratio(ink, bg, focusOp).toFixed(2)).join(', ')}`);
  const editor = page([['h5', 'Editor only']], '', true);
  query(idsOf(editor.nodes) === '', 'the editor frame receives no published heading IDs');
  return errors;
}
