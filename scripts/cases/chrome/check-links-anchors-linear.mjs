// scripts/cases/chrome/check-links-anchors-linear.mjs: Check Page (page-check.js pageIssues) reads a big page's '#' links in
// linear time. Each Button, linked Image or Text link to a '#name' searched the whole list of the page's anchors
// (check-links.js anchorsOf: every section Anchor Link, every block id twice, every id="" in a block's words), so time grew
// with links times anchors: 20,000 Buttons took about 0.8 s, 40,000 about 2.5 s, 60,000 about 5.6 s. pageLinkIssues now
// reads the anchors once into a table; every link gives main's row or main's error, and with Array.prototype.includes
// swapped, before or after the file loads, main's includes is asked the same times with the same names.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { pageIssues } from '../../../app/src/page-check.js';
import { words } from '../../../app/src/section-layouts.js';
import { parseMail } from '../../../app/src/link-kinds.js';
import { HTML_PARTS, htmlAttribute } from '../../../app/src/html-attributes.js';

const LINKS = new URL('../../../app/src/check-links.js', import.meta.url).href;

// check-links.js anchorsOf and linkIssues as main has them: what pageLinkIssues must give.
const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
function oldAnchorsOf(model) {
  const out = new Set();
  for (const s of model?.sections || []) {
    if (s.anchor) out.add(String(s.anchor));
    for (const b of (s.blocks || []).flatMap((x) => [x, ...(x.children || [])])) {
      if (b.id) { out.add(String(b.id)); out.add(`block-${b.id}`); }
      for (const [, tag] of String(b.html ?? '').concat(' ', b.textHtml ?? '').matchAll(HTML_PARTS)) {
        const id = tag && /^<[a-z]/i.test(tag) && htmlAttribute(tag, 'id');
        if (id) out.add(id);
      }
    }
  }
  return [...out];
}
function oldLinkIssues(href, { anchors = [], pages = [] } = {}) {
  const h = String(href ?? '').trim();
  if (!h) return null;
  if (h.startsWith('#')) {
    const id = decode(h.slice(1));
    return !id || anchors.includes(id) ? null : `Link to #${id}, which is not on this page`;
  }
  if (/^mailto:/i.test(h)) {
    const to = parseMail(h.split('#', 1)[0]).to.trim();
    if (!to) return 'Email link with no address';
    return to.split(',').every((a) => /^[^@\s]+@[^@\s]+$/.test(a.trim())) ? null : 'Email link that is not an address';
  }
  const phone = /^(?:tel|sms):([^;?#]*)/i.exec(h);
  if (phone) return (decode(phone[1]).match(/\d/g) || []).length < 3 ? 'Phone link with no number' : null;
  const m = /^\/([a-z0-9-]*)\/?(?=[?#]|$)/i.exec(h);
  if (!m) return null;
  const name = m[1].toLowerCase();
  return !name || pages.some((p) => String(p).toLowerCase() === name) ? null : `Link to /${m[1]}, which is not a page of this site`;
}
// main's pageIssues made links = { anchors: anchorsOf(model), pages } once and asked linkIssues(href, links) per link.
const oldChecker = (model, pages) => { const links = { anchors: oldAnchorsOf(model), pages }; return (href) => oldLinkIssues(href, links); };
const outcome = (fn) => { try { return { ok: fn() }; } catch (e) { return { throws: `${e?.constructor?.name}: ${e?.message}` }; } };

export default async ({ errors }) => {
  const say = (what) => errors.push(`check links anchors linear: ${what}`);
  const { pageLinkIssues } = await import(LINKS);
  if (typeof pageLinkIssues !== 'function') say('check-links.js has no pageLinkIssues');

  // 60,000 Buttons in one section, each to a '#' name: the even ones to a block on the page, the odd ones to none. Every
  // Button sits on one phone place, so the phone rows (page-check-phone.js) stop at the first block each time.
  const N = 60000;
  const blocks = Array.from({ length: N }, (_, i) => ({ id: `b${i}`, type: 'button', label: 'Go', href: i % 2 ? `#gone-${i}` : `#block-b${N - 2 - i}`,
    layout: { desktop: { area: [1 + i, 1, 2 + i, 3] }, mobile: { area: [1, 1, 3, 3] } } }));
  const model = { sections: [{ id: 's0', name: 'Big', rows: { desktop: N + 1, mobile: 8 }, blocks }] };
  const t = performance.now();
  const rows = pageIssues(model, words, { pages: [], sizeOf: () => 10, phoneWidth: 375 });
  const ms = performance.now() - t;
  if (ms > 1500) say(`60,000 Buttons to '#' names took ${Math.round(ms)} ms`);
  const got = rows.filter((r) => r.what.startsWith('Link to #')).map((r) => `${r.bid} ${r.what}`);
  const want = blocks.filter((b, i) => i % 2).map((b) => `${b.id} Link to #${b.href.slice(1)}, which is not on this page`);
  if (!isDeepStrictEqual(got, want)) say(`60,000 Buttons: ${got.length} link rows, want ${want.length}; first ${got[0]}, want ${want[0]}`);
  if (typeof pageLinkIssues !== 'function') return;

  // Drawn pages: Anchor Links, block ids and id="" in words, named as Object.prototype's keys, as numbers, with spaces,
  // entities and percent signs; sections that are null or whose anchor is a getter that logs; '#' links to all of them,
  // percent-encoded or broken, and mailto:, tel:, site and outside links; hrefs and page names that are objects whose
  // toString logs or throws; pages that are null, missing or one-pass. Every outcome, row or error, and every logged read
  // must be main's.
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 15) % n; };
  const NAMES = ['a', 'b-2', '__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf', '0', '1', '01', 'length', 'a b', 'é', '€', 'A', '&q', 'x%41'];
  const HREFS = ['#', '# ', '#%', '#%41', '#x%2541', '#%E2%82%AC', '#%C3%A9', '#block-0', '#block-1', '#block-', ' #a ', '#a b', '#a%20b',
    'mailto:', 'mailto:a@b.no', 'mailto:nope', 'tel:12', 'sms:+47 123', '/about', '/About/', '/zz', '/', '/shop?x', 'https://e.com/#a', '',
    null, undefined, 0, 5, 'obj', 'boom'];
  let log = [];
  const TELLS = { toString() { log.push(`toString ${this.s}`); if (this.s === 'boom') throw new TypeError('no string'); return this.s; } };
  const told = (s) => Object.assign(Object.create(TELLS), { s });
  let found = 0, missing = 0, thrown = 0, reads = 0;
  for (let k = 0; k < 3000; k++) {
    const draw = seed;
    const run = (make) => {
      seed = draw;
      log = [];
      const name = () => NAMES[rnd(NAMES.length)];
      const block = (i, deep) => {
        const r = rnd(6), id = r === 0 ? '' : r === 1 ? i : r === 2 ? 0 : name();
        const html = rnd(3) ? '' : [`<h2 id="${name()}">T</h2>`, `<p id='${name()}'>`, '<a id=bare>x</a>', '<div id="&amp;q">', '<!-- <b id="no"> -->', `<span class=x id="${name()}%41">`][rnd(6)];
        const b = { id, type: 'text', html, ...(rnd(4) ? {} : { textHtml: `<h3 id="${name()}">` }) };
        if (!deep && rnd(4) === 0) b.children = Array.from({ length: rnd(3) }, (_, j) => block(j, true));
        return b;
      };
      const section = (i) => {
        if (rnd(40) === 0) return null; // anchorsOf throws on it
        const anchor = [undefined, '', name(), 7, told(name())][rnd(5)];
        const s = { id: `s${i}`, blocks: Array.from({ length: rnd(6) }, (_, j) => block(j, false)) };
        if (rnd(5) === 0) Object.defineProperty(s, 'anchor', { get() { log.push(`anchor ${i}`); return anchor; }, enumerable: true });
        else s.anchor = anchor;
        return s;
      };
      const m = rnd(30) === 0 ? null : { sections: Array.from({ length: rnd(5) }, (_, i) => section(i)) };
      const pk = rnd(8);
      const pages = pk === 0 ? null : pk === 1 ? undefined : pk === 2 ? [told('about'), told('boom')]
        : Array.from({ length: rnd(4) }, () => ['about', 'Shop', 'ZZ', 3, told('zz')][rnd(5)]);
      const hrefs = Array.from({ length: 1 + rnd(12) }, () => {
        const h = HREFS[rnd(HREFS.length)];
        if (h === 'obj') return told(`#${name()}`);
        if (h === 'boom') return told('boom');
        return rnd(3) === 0 ? `#${name()}` : rnd(4) === 0 ? `#block-${name()}` : h;
      });
      const made = outcome(() => make(m, pages));
      const out = made.throws ? [] : hrefs.map((h) => outcome(() => made.ok(h)));
      // Which links are '#' names (a string '#' and more, spaces aside): only those count as found or missing.
      const named = hrefs.map((h) => typeof h === 'string' && h.trim().length > 1 && h.trim()[0] === '#');
      return { made: made.throws ?? 'ok', out, log, named };
    };
    const want = run(oldChecker), got = run(pageLinkIssues);
    want.out.forEach((o, i) => {
      if (o.throws) thrown++;
      else if (want.named[i] && o.ok === null) found++;
      else if (want.named[i] && o.ok?.startsWith('Link to #')) missing++;
    });
    if (want.made !== 'ok') thrown++;
    if (want.log.length) reads++;
    if (!isDeepStrictEqual(got, want)) { say(`drawn page ${k}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); return; }
  }
  if (found < 2000 || missing < 5000 || thrown < 200 || reads < 300) say(`the drawn pages met too few cases: ${found} fine, ${missing} missing, ${thrown} that throw, ${reads} with reads`);

  // Array.prototype.includes, Set and the prototypes changed, before or after check-links.js loads, each in its own Node
  // so the change stays there; check-links.js's own imports load first, so a change made before load meets only it.
  // Both lists are made first, as pageIssues made its list before any link; then the change is made again before each
  // run, so one that puts itself back is met by both. Rows, errors and every logged read
  // (includes asked, Set adds, getters) must be main's.
  const DEFAULT = { model: { sections: [{ id: 's', anchor: 'top', blocks: [{ id: 'b1', html: '<h2 id="h">x</h2>' }, { id: 0 }] }] },
    hrefs: ['#top', '#h', '#block-b1', '#gone', '#', '#%E2', '/about', '#b1', '#0', '#late'] };
  const child = (before, install, { model, hrefs } = DEFAULT) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
    const { isDeepStrictEqual } = await import('node:util');
    const log = [], real = Array.prototype.includes;
    for (const dep of ['page-list.js', 'link-kinds.js', 'html-attributes.js']) await import(new URL(dep, ${JSON.stringify(LINKS)}).href);
    ${before}
    const { pageLinkIssues, anchorsOf, linkIssues } = await import(${JSON.stringify(LINKS)});
    const model = ${JSON.stringify(model)}, hrefs = ${JSON.stringify(hrefs)}, pages = ['about'];
    const install = () => { ${install} };
    const run = (f) => hrefs.map((h) => { try { return { ok: f(h) }; } catch (e) { return { throws: e?.constructor?.name + ': ' + e?.message }; } });
    log.length = 0;
    const fast = pageLinkIssues(model, pages), gotMade = log.splice(0);
    const links = { anchors: anchorsOf(model), pages }, wantMade = log.splice(0);
    install();
    const got = run(fast), gotLog = log.splice(0);
    install();
    const want = run((h) => linkIssues(h, links)), wantLog = log.splice(0);
    console.log(JSON.stringify({ same: isDeepStrictEqual([gotMade, got, gotLog], [wantMade, want, wantLog]), got: [gotMade, got, gotLog], want: [wantMade, want, wantLog] }));
  `], { encoding: 'utf8' }));
  const SWAP = 'Array.prototype.includes = function includes(x) { log.push("includes " + x); return x === "gone" ? true : real.call(this, x); };';
  // [before load, after load, asks main's includes or Set, page]
  const cases = {
    'includes swapped after load': ['', SWAP, true],
    'includes swapped before load': [SWAP, '', true],
    'includes that throws': ['', 'Array.prototype.includes = function includes(x) { log.push("throw " + x); throw new RangeError("no " + x); };', true],
    'includes as a getter': ['', 'Object.defineProperty(Array.prototype, "includes", { get() { log.push("get"); return real; }, configurable: true });', true],
    'includes taken off': ['', 'delete Array.prototype.includes; Object.prototype.includes = function (x) { log.push("object " + x); return true; };', true],
    // A swapped includes that adds 'late' to the list it is asked of and puts the engine's own back: '#late' is then on it.
    'includes that adds to the list and puts itself back': ['', 'Array.prototype.includes = function includes(x) { log.push("late " + x); this.push("late"); Array.prototype.includes = real; return real.call(this, x); };', true],
    // String.prototype.includes reads as 'function includes() { [native code] }' too; on a list it searches its joined text.
    'String.prototype.includes as the arrays\' includes': ['Array.prototype.includes = String.prototype.includes;', '', false,
      { model: { sections: [{ id: 's', anchor: 'foobar', blocks: [] }] }, hrefs: ['#foo', '#foobar', '#x', '#ob', '#s'] }],
    'the typed arrays\' includes as the arrays\' includes': ['Array.prototype.includes = Object.getPrototypeOf(Uint8Array.prototype).includes;', '', false],
    'a Set that logs its adds, before load': ['globalThis.Set = class extends Set { add(v) { log.push("add " + v); return super.add(v); } };', '', true],
    // A built-in this file reads at load gone or throwing: the file still loads, and asks the list.
    'Object.hasOwn taken off, before load': ['delete Object.hasOwn;', '', false],
    'Reflect.apply that throws, before load': ['Reflect.apply = () => { throw new Error("no apply"); };', '', false],
    'a numbered key on Array.prototype': ['', 'Array.prototype[0] = "gone";', false],
    'a numbered key on Object.prototype': ['', 'Object.prototype[3] = "gone";', false],
    'nothing changed': ['', '', false],
  };
  for (const [what, [before, install, asks, page]] of Object.entries(cases)) {
    const r = child(before, install, page);
    if (!r.same) say(`${what}: got ${JSON.stringify(r.got)}, want ${JSON.stringify(r.want)}`);
    if (asks && !r.want[0].length && !r.want[2].length) say(`${what}: main logged no read`);
  }
};
