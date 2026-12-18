// scripts/cases/chrome/page-listen-linear.mjs: Listen (page-listen.js) finds the page's top items in linear time. To
// leave out an item inside another (a quote's paragraphs), each item asked every other item whether it held it: a page
// of 20,000 paragraphs took 400 million contains() calls before the first word was read, and the count grew with the
// square of the items. The items come in page order, so only the last item kept can hold the next one. A small
// stand-in page (no browser) counts the calls and hears every sentence read, and on many small drawn pages what is read
// is checked against the old rule.
import { listenPage } from '../../../app/src/page-listen.js';

let calls = 0;
class Text {
  constructor(value, parent = null) { this.nodeType = 3; this.nodeValue = value; this.parentNode = parent; }
  get parentElement() { return this.parentNode; }
  get textContent() { return this.nodeValue; }
  splitText(k) {
    const rest = new Text(this.nodeValue.slice(k), this.parentNode);
    this.nodeValue = this.nodeValue.slice(0, k);
    const kids = this.parentNode.kids;
    kids.splice(kids.indexOf(this) + 1, 0, rest);
    return rest;
  }
}
class El {
  constructor(tagName, parent = null) {
    this.nodeType = 1; this.tagName = tagName; this.parentNode = parent; this.kids = []; this.hidden = false;
    this.className = ''; this.listeners = {};
    this.classList = { add() {}, remove() {} };
    parent?.kids.push(this);
  }
  get parentElement() { return this.parentNode; }
  text(value) { this.kids.push(new Text(value, this)); return this; }
  contains(n) { calls++; for (let p = n; p; p = p.parentNode) if (p === this) return true; return false; }
  closest() { return null; } // nothing on the stand-in page is skipped
  getClientRects() { return [1]; }
  get textContent() { return this.kids.map((k) => k.textContent).join(''); }
  get isConnected() { return true; }
  replaceChild(n, old) { this.kids[this.kids.indexOf(old)] = n; n.parentNode = this; old.parentNode = null; }
  appendChild(n) { this.kids.push(n); n.parentNode = this; }
  normalize() {
    const out = [];
    for (const k of this.kids) {
      if (k.nodeType === 3) {
        if (!k.nodeValue) continue;
        if (out.at(-1)?.nodeType === 3) { out.at(-1).nodeValue += k.nodeValue; continue; }
      } else k.normalize();
      out.push(k);
    }
    this.kids = out;
  }
  setAttribute() {}
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  prepend() {}
  append() {}
  remove() {}
  focus() {}
  scrollIntoView() {}
  querySelector() { return { textContent: '', setAttribute() {}, focus() {} }; } // the bar's Pause button
}
const ITEM = new Set(['H1', 'H2', 'H3', 'P', 'LI', 'BLOCKQUOTE', 'FIGCAPTION']);
const inOrder = (root, out = []) => { for (const k of root.kids) if (k.nodeType === 1) { if (ITEM.has(k.tagName)) out.push(k); inOrder(k, out); } return out; };
const textsIn = (root, out = []) => { for (const k of root.kids) k.nodeType === 3 ? out.push(k) : textsIn(k, out); return out; };

// A stand-in document with #page and a speech engine that hears every sentence through to the end. A press on Listen
// gives back the sentences read, in turn.
function press(page) {
  page.querySelectorAll = () => inOrder(page);
  let said = [], queue = [], start = null;
  const win = {
    Intl,
    NodeFilter: { SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2 },
    speechSynthesis: { cancel() {}, pause() {}, resume() {}, getVoices: () => [], speak: (u) => { said.push(u.text); queue.push(u); } },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  };
  const doc = {
    defaultView: win, documentElement: { lang: 'en' }, head: { insertAdjacentHTML() {} }, body: new El('BODY'),
    querySelectorAll: () => [],
    querySelector: (sel) => (sel === '#page .page-section .content' ? new El('DIV') : null),
    getElementById: (id) => (id === 'page' ? page : null),
    createElement: (tag) => { const e = new El(tag.toUpperCase()); if (tag === 'button') start = e; return e; },
    createTextNode: (value) => new Text(value),
    createTreeWalker: (root, what, filter) => {
      const all = textsIn(root).filter((t) => filter.acceptNode(t) === win.NodeFilter.FILTER_ACCEPT);
      let i = -1;
      return { nextNode: () => all[++i] ?? null };
    },
  };
  listenPage(doc);
  return () => {
    said = []; queue = [];
    for (const fn of start.listeners.click || []) fn({ type: 'click', target: start });
    while (queue.length) queue.shift().onend(); // each sentence ends and the next one is read
    return said;
  };
}

export default ({ errors }) => {
  const say = (what) => errors.push(`page listen linear: ${what}`);

  // 20,000 paragraphs side by side, then 5,000 quotes of two paragraphs each: every sentence is read once, in order.
  for (const [what, build, want] of [
    ['20,000 paragraphs', (page) => { for (let i = 0; i < 20000; i++) new El('P', page).text(`Line ${i}.`); }, (i) => [`Line ${i}.`], 20000],
    ['5,000 quotes of two paragraphs', (page) => {
      for (let i = 0; i < 5000; i++) { const q = new El('BLOCKQUOTE', page); new El('P', q).text(`Quote ${i}.`); new El('P', q).text(' Said.'); }
    }, (i) => [`Quote ${i}.`, 'Said.'], 5000],
  ].map(([w, b, s, n]) => [w, b, Array.from({ length: n }, (_, i) => s(i)).flat()])) {
    const page = new El('DIV');
    build(page);
    const listen = press(page), items = inOrder(page).length;
    calls = 0;
    const t = performance.now();
    const said = listen();
    const ms = performance.now() - t;
    if (said.length !== want.length || said.some((s, i) => s !== want[i])) say(`${what}: read ${said.length} sentences, not the ${want.length} of the page in order`);
    // Each item asks once while the list is drawn, and the bar once when the last sentence ends and Listen stops.
    if (calls > items + 1) say(`${what}: ${calls} contains() calls, want at most ${items + 1}`);
    if (ms > 2000) say(`${what} took ${Math.round(ms)} ms`);
  }

  // Small drawn pages of nested items: Listen reads the same sentences in the same order as the old rule, which left out
  // every item that another item held.
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  const TAGS = ['P', 'LI', 'BLOCKQUOTE', 'H2', 'DIV', 'SPAN', 'FIGCAPTION'];
  let read = 0;
  for (let k = 0; k < 3000; k++) {
    const page = new El('DIV'), els = [page];
    for (let i = rnd(14); i >= 0; i--) {
      const e = new El(TAGS[rnd(TAGS.length)], els[rnd(els.length)]);
      if (rnd(4)) e.text(rnd(3) ? `Word ${i}. More ${k}!` : ' ');
      els.push(e);
    }
    const all = inOrder(page);
    const kept = all.filter((e) => !all.some((o) => o !== e && o.contains(e)));
    const want = kept.flatMap((e) => [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(e.textContent)].map((s) => s.segment.replace(/\s+/g, ' ').trim()).filter(Boolean));
    const said = press(page)();
    if (said.length !== want.length || said.some((s, i) => s !== want[i])) { say(`drawn page ${k}: read ${JSON.stringify(said)}, the old rule reads ${JSON.stringify(want)}`); break; }
    read += said.length;
  }
  if (read < 5000) say(`only ${read} sentences read on the drawn pages`);
};
