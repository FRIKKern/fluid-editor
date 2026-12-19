// scripts/cases/chrome/count-up-linear.mjs: a Text block's Count Up numbers (count-up.js) are found and read in linear
// time. countTargets took links, code and the like off with /<(a|code|…)\b[^>]*>[\s\S]*?<\/\1>/gi, which read to the end
// from every '<a' with no '>' or no '</a>' after it, and cut tags with split(/<[^>]*>/), which read to the end from every
// '<' with no '>' after it; parseCount's tail (.*)$ takes no line break, so the regex gave back a long number's digits one
// at a time and read the tail again from each. 100,000 '<code ' took about 65 s, 100,000 '<a' about 25 s, 100,000
// digits and a line break about 7 s. Every text reads as before. On the page, bindCountUp asked closest(SKIP) from each
// text, which walked every element above it, so a long line of nested spans each with a number was read over and over;
// here on a small stand-in DOM (no browser) whose steps each take one move.
import { COUNT_UP_SCRIPT, bindCountUp, countTargets, countText, findCounts, parseCount } from '../../../app/src/count-up.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`count up linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 40 ? `${s.slice(0, 16)}… (${s.length})` : s);

  for (const [html, want] of [
    ['', []], ['<p>Founded 2024, 1,500 clients, 12/05</p>', ['1,500']],
    ['<p>98% of <a href="/x">250 shops</a>, code <code>A12</code>, rated 4.9 by $2.4M+</p>', ['98%', '4.9', '$2.4M+']],
    ['<A HREF="x">5</a> 6 <Code>7</CODE> 8', ['6', '8']], ['<a>5</a >9', ['5', '9']], ['<a>5 <b>6</b> 7', ['5', '6', '7']],
    ['<abbr>5</abbr> <ab>6</ab>', ['5', '6']], ['<a 5', ['5']], ['<a 5> 6', ['6']], ['<a 5> 6 </a> 7', ['7']],
    ['1 < 2 and 3', ['1', '2', '3']], ['1 <x 2> 3 <', ['1', '3']], ['4 <<a>> 5', ['4', '5']], ['<script>9</script><style>8</style><textarea>7</textarea> 6', ['6']],
    ['<pre>1</pre><kbd>2</kbd><samp>3</samp><time>4</time><var>5</var> 6', ['6']], ['<a>1</code> 2 </a> 3', ['3']],
    ['<code>1 <a>2</a> 3</code> 4 </a> 5', ['4', '5']], ['$` 5 $& 6 $\' 7 $1 8', ['5', '6', '7', '$1', '8']], ['$5 €6 £7 ¥8', ['$5', '€6', '£7', '¥8']],
  ]) {
    const got = countTargets(html);
    if (j(got) !== j(want)) say(`countTargets(${short(html)}) is ${j(got)}, want ${j(want)}`);
  }

  for (const [text, want] of [
    ['1,500+', { pre: '', n: 1500, dec: 0, sep: ',', post: '+' }], ['$2.4M', { pre: '$', n: 2.4, dec: 1, sep: '', post: 'M' }],
    ['98%', { pre: '', n: 98, dec: 0, sep: '', post: '%' }], ['12 $& $`', { pre: '', n: 12, dec: 0, sep: '', post: ' $& $`' }],
    ['1\n', null], ['1\r', null], ['1 ', null], ['1 x', null], ['\n1', null], ['', null], ['x', null], ['$', null],
    ['1,23', { pre: '', n: 1, dec: 0, sep: '', post: ',23' }], ['1.', { pre: '', n: 1, dec: 0, sep: '', post: '.' }],
  ]) {
    const got = parseCount(text);
    if (j(got) !== j(want)) say(`parseCount(${short(text)}) is ${j(got)}, want ${j(want)}`);
  }
  if (countText(parseCount('$1,500+'), 0.5) !== '$750+') say(`countText of $1,500+ at half is ${j(countText(parseCount('$1,500+'), 0.5))}`);
  if (j(findCounts('a 12 b 2024 c 0 d 3%')) !== j([{ i: 2, text: '12' }, { i: 18, text: '3%' }])) say(`findCounts is ${j(findCounts('a 12 b 2024 c 0 d 3%'))}`);
  try { new Function(COUNT_UP_SCRIPT); } catch { say('the page script no longer parses as source'); }

  const N = 100000, digits = '1'.repeat(N);
  for (const [what, read, want] of [
    ['countTargets of 100,000 <a', () => countTargets(`${'<a'.repeat(N)} 7`).join(), '7'],
    ['countTargets of 100,000 <code with no >', () => countTargets(`${'<code '.repeat(N)}7`).join(), '7'],
    ['countTargets of 100,000 <a> never closed', () => countTargets(`${'<a>'.repeat(N)} 7`).join(), '7'],
    ['countTargets of 100,000 < with no >', () => countTargets(`7 ${'<'.repeat(N)}`).join(), '7'],
    ['countTargets of 100,000 <script>7 with no </script>', () => countTargets('<script>7 '.repeat(N)).length, N],
    ['parseCount of 100,000 digits and a line break', () => parseCount(`${digits}\n`), null],
    ['parseCount of 100,000 digits in groups and a line break', () => parseCount(`1${',111'.repeat(N / 4)}\r`), null],
    ['parseCount of 100,000 digits', () => parseCount(digits)?.dec, 0],
  ]) {
    const t = performance.now();
    const got = read();
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`${what} is ${j(got)}, want ${j(want)}`);
    if (ms > 250) say(`${what} took ${Math.round(ms)} ms`);
  }

  // The page script on a stand-in DOM: the same marks, in the same order, and nothing in a link, code or the like.
  const W = (t, run) => `<span class="fe-count"><span class="fe-count-sr">${t}</span><span class="fe-count-run" aria-hidden="true">${run}</span></span>`;
  const bound = (make, find = findCounts) => {
    const D = fakeDom(), box = D.el('div', 'sqs-html-content'), block = D.el('div', 'fe-block');
    block.dataset.countUp = '1.5';
    block.append(box);
    D.doc.body.append(make(D, box, block) || block);
    const t = performance.now();
    bindCountUp(D.doc, find, parseCount, countText);
    return { ms: performance.now() - t, html: D.html(D.doc.body), seen: D.seen.length, checks: D.checks() };
  };
  const sample = bound((D, box) => {
    const p = D.el('p'), a = D.el('a'), code = D.el('code');
    a.append('250 shops');
    code.append('A 12');
    p.append('Over 1,500 clients, ', a, ', rated 4.9 since 2024');
    box.append(p, code, 'and 98%');
  });
  const sampleWant = `<div class="fe-block"><div class="sqs-html-content"><p>Over ${W('1,500', '0')} clients, <a>250 shops</a>, rated ${W('4.9', '0.0')} since 2024</p><code>A 12</code>and ${W('98%', '0%')}</div></div>`;
  if (sample.html !== sampleWant || sample.seen !== 1) say(`bindCountUp on a sample block is ${j(sample.html)}, ${sample.seen} seen`);
  const inLink = bound((D, box, block) => { box.append('12 and 7'); const a = D.el('a'); a.append(block); return a; });
  if (inLink.html !== '<a><div class="fe-block"><div class="sqs-html-content">12 and 7</div></div></a>' || inLink.seen !== 0) say(`bindCountUp on a block in a link is ${j(inLink.html)}, ${inLink.seen} seen`);

  // A whole number replaces its text node directly. Only mixed text needs a fragment, and each text is read once.
  {
    const reads = [];
    let fragments = 0;
    const mixed = bound((D, box) => {
      const create = D.doc.createDocumentFragment;
      D.doc.createDocumentFragment = () => { fragments++; return create(); };
      box.append('7', ' and ', '8 of 10');
    }, (text) => { reads.push(text); return findCounts(text); });
    const want = `<div class="fe-block"><div class="sqs-html-content">${W('7', '0')} and ${W('8', '0')} of ${W('10', '0')}</div></div>`;
    if (mixed.html !== want || mixed.seen !== 1) say(`whole and mixed counts: ${j(mixed.html)}, ${mixed.seen} seen`);
    if (j(reads) !== j(['7', ' and ', '8 of 10']) || fragments !== 1) say(`whole and mixed counts: read ${j(reads)}, made ${fragments} fragments`);
  }

  // HTML hides empty text nodes. Main's fragment keeps one on either side, even after the animation.
  {
    let dom, p;
    bound((D, box) => { dom = D; p = D.el('p'); p.append('7'); box.append(p); });
    const children = () => {
      const out = [];
      for (let n = p.firstChild; n; n = n.nextSibling) out.push(n.nodeType === 3 ? n.data : n.tagName + '.' + n.className);
      return out;
    };
    if (j(children()) !== j(['', 'span.fe-count', ''])) say(`standalone count children: ${j(children())}`);
    dom.finish();
    if (j(children()) !== j(['', '7', ''])) say(`finished count children: ${j(children())}`);
  }

  const deep = 20000;
  const nested = (depth, code = false) => {
    const what = `bindCountUp on ${depth} nested spans each with a number${code ? ' in code' : ''}`;
    const body = `<div class="fe-block"><div class="sqs-html-content">`;
    const spans = `<span>${code ? '7' : W('7', '0')}`.repeat(depth) + '</span>'.repeat(depth);
    const html = body + (code ? `<code>${spans}</code>` : spans) + '</div></div>';
    return () => {
      const got = bound((D, box) => {
        let at = box;
        if (code) { at = D.el('code'); box.append(at); }
        for (let k = 0; k < depth; k++) { const sp = D.el('span'); sp.append('7'); at.append(sp); at = sp; }
      });
      if (got.html !== html || got.seen !== (code ? 0 : 1)) say(`${what} is ${short(got.html)}, ${got.seen} seen`);
      return got;
    };
  };
  // closest() used to test every ancestor for every text. Count those selector checks independently of GC pauses.
  const small = nested(5000)(), run = nested(deep);
  run(); // warm up once, then bind five fresh trees in the same process
  const times = [];
  for (let k = 0; k < 5; k++) {
    const got = run();
    if (!(small.checks > 0 && got.checks > 0 && got.checks <= 6 * small.checks)) say(`selector checks for 5000 / ${deep} spans: ${small.checks} / ${got.checks}, limit 6x`);
    times.push(got.ms);
  }
  const median = times.sort((a, b) => a - b)[2];
  if (median > 250) say(`bindCountUp on ${deep} nested spans took ${Math.round(median)} ms (median of five: ${times.map(Math.round).join(', ')})`);
  const code = nested(deep, true)();
  if (code.ms > 250) say(`bindCountUp on ${deep} nested spans in code took ${Math.round(code.ms)} ms`);
};

// A stand-in DOM, just what bindCountUp asks of one, each step one move: sibling links, and selectors of tags, a class and
// a data- attribute.
function fakeDom() {
  const sels = new Map(), seen = [], frames = [];
  let intersect, checks = 0;
  const parse = (sel) => sels.get(sel) || sels.set(sel, sel.split(',').map((x) => {
    const m = /^([a-z]*)(?:\.([\w-]+))?(?:\[data-([\w-]+)\])?$/.exec(x.trim());
    return { tag: m[1], cls: m[2], data: m[3] && m[3].replace(/-(\w)/g, (_, c) => c.toUpperCase()) };
  })).get(sel);
  class Node {
    constructor(type) { Object.assign(this, { nodeType: type, parentNode: null, firstChild: null, lastChild: null, nextSibling: null, previousSibling: null }); }
    get parentElement() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
    out() {
      const p = this.parentNode;
      if (!p) return;
      if (this.previousSibling) this.previousSibling.nextSibling = this.nextSibling; else p.firstChild = this.nextSibling;
      if (this.nextSibling) this.nextSibling.previousSibling = this.previousSibling; else p.lastChild = this.previousSibling;
      this.parentNode = this.nextSibling = this.previousSibling = null;
    }
    put(c, ref) {
      if (typeof c === 'string') c = new Text(c);
      if (c.nodeType === 11) { for (let k = c.firstChild; k;) { const next = k.nextSibling; this.put(k, ref); k = next; } return; }
      c.out();
      c.parentNode = this;
      c.nextSibling = ref;
      c.previousSibling = ref ? ref.previousSibling : this.lastChild;
      if (c.previousSibling) c.previousSibling.nextSibling = c; else this.firstChild = c;
      if (ref) ref.previousSibling = c; else this.lastChild = c;
    }
    append(...xs) { for (const x of xs) this.put(x, null); }
    replaceWith(...xs) { const p = this.parentNode, ref = this.nextSibling; this.out(); for (const x of xs) p.put(x, ref); }
    *under() { for (let n = this.firstChild; n;) { yield n; if (n.firstChild) { n = n.firstChild; continue; } while (n !== this && !n.nextSibling) n = n.parentNode; n = n === this ? null : n.nextSibling; } }
  }
  class Text extends Node { constructor(data) { super(3); this.data = data; } }
  class El extends Node {
    constructor(tag, cls = '') { super(1); Object.assign(this, { tagName: tag, className: cls, dataset: {}, attrs: '' }); }
    set textContent(v) { while (this.firstChild) this.firstChild.out(); this.append(String(v)); }
    setAttribute(k, v) { this.attrs += ` ${k}="${v}"`; }
    matches(sel) { checks++; return parse(sel).some((s) => (!s.tag || s.tag === this.tagName) && (!s.cls || this.className.split(' ').includes(s.cls)) && (!s.data || this.dataset[s.data] !== undefined)); }
    closest(sel) { for (let e = this; e?.nodeType === 1; e = e.parentNode) if (e.matches(sel)) return e; return null; }
    querySelectorAll(sel) { return [...this.under()].filter((n) => n.nodeType === 1 && n.matches(sel)); }
    querySelector(sel) { for (const n of this.under()) if (n.nodeType === 1 && n.matches(sel)) return n; return null; }
  }
  const root = new El('html'), head = new El('head'), body = new El('body');
  root.append(head, body);
  const view = {
    IntersectionObserver: class { constructor(fn) { intersect = fn; } observe(x) { seen.push(x); } unobserve() {} },
    matchMedia: () => ({ matches: false }), requestAnimationFrame(fn) { frames.push(fn); },
  };
  const finish = () => {
    intersect(seen.map((target) => ({ target, isIntersecting: true })));
    frames.shift()(0);
    frames.shift()(1500);
  };
  const doc = {
    head, body, defaultView: view, createElement: (t) => new El(t), createDocumentFragment: () => new Node(11),
    querySelectorAll: (sel) => root.querySelectorAll(sel),
    createTreeWalker: (at, show) => { const it = at.under(); return { nextNode() { for (let r = it.next(); !r.done; r = it.next()) if (show === 4 && r.value.nodeType === 3) return r.value; return null; } }; },
  };
  // The tree as text, one pass and no recursion (a deep tree would overflow the stack).
  const html = (node) => {
    let out = '';
    for (let n = node.firstChild; n;) {
      if (n.nodeType === 3) out += n.data;
      else {
        out += `<${n.tagName}${n.className ? ` class="${n.className}"` : ''}${n.attrs}>`;
        if (n.firstChild) { n = n.firstChild; continue; }
        out += `</${n.tagName}>`;
      }
      while (n !== node && !n.nextSibling) { n = n.parentNode; if (n !== node) out += `</${n.tagName}>`; }
      n = n === node ? null : n.nextSibling;
    }
    return out;
  };
  return { doc, html, seen, finish, checks: () => checks, el: (tag, cls) => new El(tag, cls) };
}
