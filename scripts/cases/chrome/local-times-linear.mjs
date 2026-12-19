// scripts/cases/chrome/local-times-linear.mjs: findTimes (local-times.js) reads a text with many dates and times in linear
// time. Each date was compared with every date kept before it, and each time tried every date for the one written right
// before it, so 40,000 dates took about 3 s and 15,000 dates followed by 15,000 times about 4 s, growing with the square of
// the count. A kind's dates now walk the earlier kinds' once, a time's date is looked up by where it ends, and a date inside
// a time is found in one walk with the times in order; the hits read as before. On the published page (bindLocalTimes) each
// text node climbed to the top of the page twice (closest) to learn whether it sat in a text block and outside a link or
// code, so 3,000 nested elements cost about 9 million selector tests; one walk from the root now passes both answers down.
// The page here is a small stand-in DOM: elements, text nodes and the few calls bindLocalTimes makes, with every selector
// test counted.
import { bindLocalTimes, findTimes } from '../../../app/src/local-times.js';

// Selectors as bindLocalTimes writes them: comma lists of a tag, .class, #id or [attribute].
const sel = new Map();
const parse = (list) => sel.get(list) ?? sel.set(list, list.split(',').map((x) => x.trim()).map((x) => (x[0] === '.' ? ['c', x.slice(1)] : x[0] === '#' ? ['i', x.slice(1)] : x[0] === '[' ? ['a', x.slice(1, -1)] : ['t', x]))).get(list);
class Text {
  constructor(v) { this.nodeType = 3; this.nodeValue = v; this.parentNode = null; }
  get parentElement() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n.isRoot === true; }
  splitText(at) { const t = new Text(this.nodeValue.slice(at)); this.nodeValue = this.nodeValue.slice(0, at); const c = this.parentNode.childNodes; c.splice(c.indexOf(this) + 1, 0, t); t.parentNode = this.parentNode; return t; }
  cloneNode() { return new Text(this.nodeValue); }
  replaceWith(n) { const c = this.parentNode.childNodes; c[c.indexOf(this)] = n; n.parentNode = this.parentNode; this.parentNode = null; }
}
class El {
  constructor(tag, page, attrs = {}) { this.nodeType = 1; this.tagName = tag.toUpperCase(); this.page = page; this.childNodes = []; this.parentNode = null; this.attrs = { ...attrs }; }
  get className() { return this.attrs.class ?? ''; }
  set className(v) { this.attrs.class = v; }
  set tabIndex(v) { this.attrs.tabindex = String(v); }
  set textContent(v) { this.childNodes = [new Text(v)]; this.childNodes[0].parentNode = this; }
  get parentElement() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n.isRoot === true; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  append(...ns) { for (const n of ns) { n.parentNode = this; this.childNodes.push(n); } return this; }
  matches(list) {
    this.page.tests++;
    return parse(list).some(([k, v]) => (k === 'c' ? this.className.split(' ').includes(v) : k === 'i' ? this.attrs.id === v : k === 'a' ? v in this.attrs : this.tagName === v.toUpperCase()));
  }
  closest(list) { for (let n = this; n?.nodeType === 1; n = n.parentNode) if (n.matches(list)) return n; return null; }
}
const page = () => {
  const p = { tests: 0, frames: [], observed: null };
  const el = (tag, attrs, ...kids) => new El(tag, p, attrs).append(...kids.map((k) => (typeof k === 'string' ? new Text(k) : k)));
  const html = el('html', { lang: 'en' }), head = el('head'), body = el('body');
  html.append(head, body);
  html.isRoot = true;
  p.doc = {
    defaultView: { MutationObserver: class { constructor(f) { p.observed = f; } observe() {} takeRecords() { return []; } }, requestAnimationFrame: (f) => p.frames.push(f) },
    documentElement: html, head, body,
    createElement: (tag) => el(tag),
    addEventListener() {},
    // Document order from root, the kinds asked for by whatToShow (1 elements, 4 text): what bindLocalTimes walks.
    createTreeWalker(root, show) {
      const next = (n) => {
        if (n.nodeType === 1 && n.childNodes.length) return n.childNodes[0];
        for (; n !== root; n = n.parentNode) { const c = n.parentNode.childNodes, i = c.indexOf(n); if (i + 1 < c.length) return c[i + 1]; }
        return null;
      };
      let at = root;
      return { nextNode: () => { do at = next(at); while (at && !(show & (at.nodeType === 1 ? 1 : 4))); return at; } };
    },
  };
  p.el = el;
  return p;
};
const htmlOf = (root) => {
  let out = '';
  const stack = [root];
  while (stack.length) {
    const n = stack.pop();
    if (typeof n === 'string') { out += n; continue; }
    if (n.nodeType === 3) { out += n.nodeValue; continue; }
    const tag = n.tagName.toLowerCase();
    out += `<${tag}${Object.entries(n.attrs).map(([k, v]) => ` ${k}="${v}"`).join('')}>`;
    stack.push(`</${tag}>`, ...[...n.childNodes].reverse());
  }
  return out;
};
const NOTES = { findTimes, toLocal: () => 'LOCAL', relDay: () => 'DAY', localTimeKeys() {} };
const WRAPPED = '<span class="fe-local-time" tabindex="0">2026-12-24<span class="fe-lt-tip" aria-hidden="true">DAY</span><span class="fe-lt-sr"> (DAY)</span></span>';

export default ({ errors }) => {
  const say = (what) => errors.push(`local times linear: ${what}`);
  const fast = (what, text, check) => {
    const t = performance.now();
    const got = findTimes(text);
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    const bad = check(got);
    if (bad) say(`${what}: ${bad}`);
  };
  const every = (got, n, want) => {
    if (got.length !== n) return `got ${got.length} hits, want ${n}`;
    const i = got.findIndex((h, k) => JSON.stringify(h) !== JSON.stringify(want(k)));
    return i < 0 ? '' : `hit ${i} is ${JSON.stringify(got[i])}, want ${JSON.stringify(want(i))}`;
  };

  fast('40,000 ISO dates', '2026-12-24 '.repeat(40000), (got) => every(got, 40000, (k) => ({ start: k * 11, end: k * 11 + 10, text: '2026-12-24', date: '2026-12-24' })));
  fast('20,000 written dates over ISO ones', '24 December 2026 2026-12-24 '.repeat(20000), (got) => every(got, 40000, (k) => (k % 2
    ? { start: (k >> 1) * 28 + 17, end: (k >> 1) * 28 + 27, text: '2026-12-24', date: '2026-12-24' }
    : { start: (k >> 1) * 28, end: (k >> 1) * 28 + 16, text: '24 December 2026', date: '2026-12-24' })));
  const lead = 'Dec 24, 2026 x '.repeat(15000);
  fast('15,000 dates, then 15,000 times', lead + '18:00 CET '.repeat(15000), (got) => every(got, 30000, (k) => (k < 15000
    ? { start: k * 15, end: k * 15 + 12, text: 'Dec 24, 2026', date: '2026-12-24' }
    : { start: lead.length + (k - 15000) * 10, end: lead.length + (k - 15000) * 10 + 9, text: '18:00 CET', h: 18, m: 0, zone: 'CET' })));
  fast('30,000 dates with their times', '2026-12-24 at 18:00 CET; '.repeat(30000), (got) => every(got, 30000, (k) => ({ start: k * 25, end: k * 25 + 23, text: '2026-12-24 at 18:00 CET', h: 18, m: 0, zone: 'CET', date: '2026-12-24' })));

  // 3,000 elements nested in a text block, each with a date: one walk, about two selector tests an element.
  const deep = (depth) => {
    const p = page(), block = p.el('div', { class: 'sqs-block-html' });
    let at = block;
    for (let i = 0; i < depth; i++) { const d = p.el('div', {}, 'On 2026-12-24 x'); at.append(d); at = d; }
    at.append(p.el('code', {}, '2026-12-24'), p.el('a', { href: '#' }, p.el('b', {}, '2026-12-24')), p.el('p', { contenteditable: '' }, '2026-12-24'));
    p.doc.body.append(block, p.el('div', {}, 'Outside 2026-12-24'), p.el('div', { class: 'sqs-block-quote' }, p.el('span', { class: 'fe-local-time' }, '2026-12-24'), 'none'));
    return p;
  };
  {
    const depth = 3000, p = deep(depth), t = performance.now();
    bindLocalTimes(p.doc, NOTES);
    const ms = performance.now() - t;
    if (ms > 800) say(`${depth} nested elements took ${Math.round(ms)} ms`);
    if (p.tests > 3 * depth + 100) say(`${depth} nested elements took ${p.tests} selector tests, want at most ${3 * depth + 100}`);
    const want = `<body><div class="sqs-block-html">${`<div>On ${WRAPPED} x`.repeat(depth)}<code>2026-12-24</code><a href="#"><b>2026-12-24</b></a><p contenteditable="">2026-12-24</p>${'</div>'.repeat(depth)}</div><div>Outside 2026-12-24</div><div class="sqs-block-quote"><span class="fe-local-time">2026-12-24</span>none</div></body>`;
    const got = htmlOf(p.doc.body);
    if (got !== want) say(`${depth} nested elements: got ${got.slice(0, 300)}…, want ${want.slice(0, 300)}…`);
  }
  // Blocks drawn again later: an added element is read in a block when it or one above it is one, never inside NO, and
  // an added text node alone by the same rule.
  {
    const p = page(), quote = p.el('div', { class: 'sqs-block-quote' }), link = p.el('a', { href: '#' }), loose = p.el('div');
    p.doc.body.append(quote, link, loose);
    bindLocalTimes(p.doc, NOTES);
    const add = [p.el('p', {}, 'On 2026-12-24.'), p.el('p', {}, p.el('i', {}, '2026-12-24')), p.el('div', { class: 'sqs-block-markdown' }, p.el('em', {}, '2026-12-24')), new Text('Then 2026-12-24'), new Text('And 2026-12-24')];
    quote.append(add[0], add[3]);
    link.append(add[1]);
    loose.append(add[2]);
    p.el('div', { class: 'sqs-block-html' }).append(p.el('p', {}, add[4]));
    p.observed([{ addedNodes: add }]);
    for (const f of p.frames.splice(0)) f();
    const want = `<body><div class="sqs-block-quote"><p>On ${WRAPPED}.</p>Then ${WRAPPED}</div><a href="#"><p><i>2026-12-24</i></p></a><div><div class="sqs-block-markdown"><em>${WRAPPED}</em></div></div></body>`;
    const got = htmlOf(p.doc.body);
    if (got !== want) say(`added nodes: got ${got}, want ${want}`);
  }

  // Short texts read as before: a date joins only the time right after it, once; a date inside a time or before a T goes.
  for (const [text, want] of [
    ['2026-12-24 18:00 CET', [{ start: 0, end: 20, text: '2026-12-24 18:00 CET', h: 18, m: 0, zone: 'CET', date: '2026-12-24' }]],
    ['Dec 24, 2026, at 6pm EST and 7pm EST', [{ start: 0, end: 24, text: 'Dec 24, 2026, at 6pm EST', h: 18, m: 0, zone: 'EST', date: '2026-12-24' }, { start: 29, end: 36, text: '7pm EST', h: 19, m: 0, zone: 'EST' }]],
    ['24 December 2026 kl. 10:00 Europe/Oslo', [{ start: 0, end: 38, text: '24 December 2026 kl. 10:00 Europe/Oslo', h: 10, m: 0, zone: 'Europe/Oslo', date: '2026-12-24' }]],
    ['2026-12-24T18:00 UTC', [{ start: 0, end: 20, text: '2026-12-24T18:00 UTC', h: 18, m: 0, zone: 'UTC', date: '2026-12-24' }]],
    ['2026-12-24T18:00Z', []],
    ['2026-12-24 x 18:00 CET', [{ start: 0, end: 10, text: '2026-12-24', date: '2026-12-24' }, { start: 13, end: 22, text: '18:00 CET', h: 18, m: 0, zone: 'CET' }]],
    ['31 Feb 2026 18:00 CET, 1 May 2027', [{ start: 12, end: 21, text: '18:00 CET', h: 18, m: 0, zone: 'CET' }, { start: 23, end: 33, text: '1 May 2027', date: '2027-05-01' }]],
    ['18 CET 6 pm est', []],
    ['', []],
  ]) {
    const got = JSON.stringify(findTimes(text));
    if (got !== JSON.stringify(want)) say(`${JSON.stringify(text)}: got ${got}, want ${JSON.stringify(want)}`);
  }
};
