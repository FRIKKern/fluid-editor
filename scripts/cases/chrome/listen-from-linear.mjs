// scripts/cases/chrome/listen-from-linear.mjs: Listen from here (listen-from.js) finds the page's top items in linear
// time. To leave out an item inside another (a quote's paragraphs), each item asked every other item whether it held
// it: a page of 20,000 paragraphs took 200 million contains() calls, and the count grew with the square of the items.
// The items come in page order, so only the last item kept can hold the next one. A small stand-in page (no browser)
// counts the calls, and its sentence list is checked against the old rule on many small drawn pages.
import { bindListenFrom, sentenceAt } from '../../../app/src/listen-from.js';

let calls = 0;
class Text {
  constructor(value, parent) { this.nodeType = 3; this.nodeValue = value; this.parentElement = parent; }
}
class El {
  constructor(tagName, parent = null, cls = '') {
    this.nodeType = 1; this.tagName = tagName; this.parentElement = parent; this.cls = cls; this.kids = [];
    parent?.kids.push(this);
  }
  text(value) { this.kids.push(new Text(value, this)); return this; }
  contains(n) { calls++; for (let p = n; p; p = p.parentElement) if (p === this) return true; return false; }
  closest(sel) {
    // Only the buttons answer for themselves; nothing on the stand-in page is skipped or ignored.
    for (const c of ['.fe-listen-start', '.fe-listen-bar']) if (sel.includes(c) && this.cls === c.slice(1)) return this;
    return null;
  }
  getClientRects() { return [1]; }
  get textContent() { return this.kids.map((k) => (k.nodeType === 3 ? k.nodeValue : k.textContent)).join(''); }
  get isConnected() { return true; }
}
const ITEM = new Set(['H1', 'H2', 'H3', 'P', 'LI', 'BLOCKQUOTE', 'FIGCAPTION']);
const inOrder = (root, out = []) => { for (const k of root.kids) if (k.nodeType === 1) { if (ITEM.has(k.tagName)) out.push(k); inOrder(k, out); } return out; };
const textsIn = (root, out = []) => { for (const k of root.kids) k.nodeType === 3 ? out.push(k) : textsIn(k, out); return out; };

// A stand-in document with #page, the Listen button and the bar's Stop and Next; it gives back how many times Next was
// pressed after a double-click, and the sentence list the binding handed to `at`.
function standIn(page) {
  const listeners = {}, win = { NodeFilter: { SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2 } };
  const body = new El('BODY');
  const start = new El('BUTTON', body, 'fe-listen-start'), stop = new El('BUTTON', body, 'fe-listen-bar'), next = new El('BUTTON', body, 'fe-listen-bar');
  let nexts = 0, list = null, line = null;
  const fire = (type, target) => { for (const fn of listeners[type] || []) fn({ type, target, preventDefault() {} }); };
  start.click = () => fire('click', start);
  stop.click = () => fire('click', stop);
  next.click = () => { nexts++; };
  const doc = {
    defaultView: win, body, activeElement: body,
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
    getElementById: (id) => (id === 'page' ? page : null),
    querySelector: (sel) => (sel === '.fe-listen-start' ? start : sel.endsWith('[data-listen="next"]') ? next : sel.endsWith('[data-listen="stop"]') ? stop : null),
    createTreeWalker: (root, what, filter) => {
      const all = textsIn(root).filter((t) => filter.acceptNode(t) === win.NodeFilter.FILTER_ACCEPT);
      let i = -1;
      return { nextNode: () => all[++i] ?? null };
    },
    createElement: () => (line = { style: {}, setAttribute() {}, isConnected: true, textContent: '' }),
  };
  body.append = () => {};
  page.querySelectorAll = () => inOrder(page);
  bindListenFrom(doc, (l, node, offset) => { list = l; return sentenceAt(l, node, offset); });
  return (target) => { nexts = 0; list = null; fire('dblclick', target); return { nexts, said: line?.textContent, nodes: list && list.map((s) => s.node) }; };
}

export default ({ errors }) => {
  const say = (what) => errors.push(`listen from linear: ${what}`);

  // 20,000 paragraphs side by side, then 5,000 quotes of two paragraphs each: a double-click on the last starts there.
  // n top items of `per` sentences each, `items` items in all.
  for (const [what, build, n, per, items] of [
    ['20,000 paragraphs', (page) => { for (let i = 0; i < 20000; i++) new El('P', page).text(`Line ${i}.`); }, 20000, 1, 20000],
    ['5,000 quotes of two paragraphs', (page) => {
      for (let i = 0; i < 5000; i++) { const q = new El('BLOCKQUOTE', page); new El('P', q).text(`Quote ${i}.`); new El('P', q).text(' Said.'); }
    }, 5000, 2, 15000],
  ]) {
    const page = new El('DIV');
    build(page);
    const dbl = standIn(page), last = page.kids.at(-1);
    calls = 0;
    const t = performance.now();
    const { nexts, said, nodes } = dbl(last);
    const ms = performance.now() - t;
    if (nexts !== (n - 1) * per) say(`${what}: a double-click on the last item pressed Next ${nexts} times, want ${(n - 1) * per}`);
    const want = `Reading from: ${last.textContent.slice(0, 60)}`;
    if (said !== want) say(`${what}: the polite line said ${JSON.stringify(said)}, want ${JSON.stringify(want)}`);
    if (nodes?.length !== n * per) say(`${what}: ${nodes?.length} sentences, want ${n * per}`);
    // Each item asks once while the list is drawn, and each sentence once while the double-clicked one is found.
    const most = items + n * per;
    if (calls > most) say(`${what}: ${calls} contains() calls, want at most ${most}`);
    if (ms > 2000) say(`${what} took ${Math.round(ms)} ms`);
  }

  // Small drawn pages of nested items: the sentence list names the same items in the same order as the old rule, which
  // left out every item that another item held.
  let seed = 11;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  const TAGS = ['P', 'LI', 'BLOCKQUOTE', 'H2', 'DIV', 'SPAN', 'FIGCAPTION'];
  let pages = 0, checked = 0;
  for (let k = 0; k < 3000; k++) {
    const page = new El('DIV'), els = [page];
    for (let i = rnd(14); i >= 0; i--) {
      const e = new El(TAGS[rnd(TAGS.length)], els[rnd(els.length)]);
      if (rnd(4)) e.text(rnd(3) ? `Word ${i}. More ${k}!` : ' ');
      els.push(e);
    }
    const all = inOrder(page);
    const kept = all.filter((e) => !all.some((o) => o !== e && o.contains(e)));
    const dbl = standIn(page);
    pages++;
    for (const target of all) {
      const { nodes } = dbl(target);
      if (!nodes) continue; // an item held by none that says nothing: no place to start, as before
      checked++;
      const want = kept.filter((e) => textsIn(e).some((t) => /\S/.test(t.nodeValue)));
      const named = [...new Set(nodes)];
      if (named.length !== want.length || named.some((node, i) => node !== want[i])) {
        say(`drawn page ${k}: the sentence list names other items than the old rule`);
        break;
      }
    }
  }
  if (checked < 5000) say(`only ${checked} double-clicks on ${pages} drawn pages reached the sentence list`);
};
