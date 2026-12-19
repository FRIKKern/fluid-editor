// scripts/cases/chrome/markdown-unsafe-links-linear.mjs: unwrapUnsafeLinks (markdown.js) reads stored rich text in one
// pass. Its LINK_TAG pattern let a < sit inside an <a tag, so each <a with no > after it read on to the end of the
// text: a long run of unclosed <a took time with its square (40,000 of them: about 4 s). Every short mix of tags, quotes
// and addresses comes out as the old pattern made it.
import { richSafe, safeUrl, unwrapUnsafeLinks } from '../../../app/src/markdown.js';

const ATTRS = /([^\s=/"'<>`]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g; // markdown.js's ATTRS
const LINK_TAG = /<a(?=[\s/>])((?:"[^"]*"|'[^']*'|[^"'>])*)>|<\/a\s*>/gi; // markdown.js's LINK_TAG on main
function OLD(html) {
  const open = [];
  return String(html ?? '').replace(LINK_TAG, (m, attrs) => {
    if (attrs === undefined) return open.pop() ? '' : m;
    const bad = [...attrs.matchAll(ATTRS)].some(([, k, raw]) => k.toLowerCase() === 'href' && raw !== undefined && !safeUrl(raw.replace(/^["']|["']$/g, '')));
    open.push(bad);
    return bad ? '' : m;
  });
}

export default ({ errors }) => {
  const fail = (m) => errors.push(`markdown unsafe links linear: ${m}`);
  const same = (what, got, want) => { if (got !== want) fail(`${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const timed = (what, run) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > 900) fail(`${what} took ${Math.round(ms)} ms`);
    return got;
  };

  const many = '<a '.repeat(40000);
  same('40,000 unclosed <a', timed('40,000 unclosed <a', () => unwrapUnsafeLinks(many)), many);
  const manyBad = `${'<a href="javascript:x" '.repeat(8000)}>w</a>`;
  same('8,000 <a in one tag with an unsafe href', timed('8,000 <a in one tag', () => unwrapUnsafeLinks(manyBad)), 'w');
  const unclosedQuote = `<a "${'<a '.repeat(40000)}`;
  same('40,000 <a after an open quote', timed('40,000 <a after an open quote', () => unwrapUnsafeLinks(unclosedQuote)), unclosedQuote);
  same('richSafe on 40,000 unclosed <a', timed('richSafe on 40,000 unclosed <a', () => richSafe(many).length > 0), true);

  // Every mix of up to 5 of these pieces comes out as the old pattern made it.
  const pieces = ['<a ', '<A/', '<a>', '<a', '</a>', '</A \n>', '</a', '<', '>', '"', "'", 'x', ' href=javascript:x', ' href="/p"', " HREF='data:x'"];
  let mixes = 0;
  for (let len = 0; len <= 5; len++) {
    for (let x = 0; x < pieces.length ** len; x++) {
      let s = '';
      for (let y = x, i = 0; i < len; i++, y = Math.floor(y / pieces.length)) s += pieces[y % pieces.length];
      const want = OLD(s), got = unwrapUnsafeLinks(s);
      if (got !== want) { same(`mix ${JSON.stringify(s)}`, got, want); if (errors.length > 20) return; }
      mixes++;
    }
  }
  same('mixes compared', mixes, 813616);

  same('a safe link stays', unwrapUnsafeLinks('<p><a href="/x" target="_blank">x</a></p>'), '<p><a href="/x" target="_blank">x</a></p>');
  same('an unsafe link gives way to its words', unwrapUnsafeLinks('<p>a <a href="javascript:alert(1)"><b>x</b></a> b</p>'), '<p>a <b>x</b> b</p>');
  same('a quoted > inside a tag', unwrapUnsafeLinks('<a title="1 > 0" href=\'javascript:x\'>w</a>'), 'w');
  same('nested links close in order', unwrapUnsafeLinks('<a href="data:x">1<a href="/">2</a>3</a>'), '1<a href="/">2</a>3');
  same('a lone </a> stays', unwrapUnsafeLinks('x</a>y'), 'x</a>y');
  for (const value of [undefined, null, 7, Symbol('x'), { toString: () => '<a href="javascript:x">k</a>' }]) same(`unwrapUnsafeLinks(${String(value)})`, unwrapUnsafeLinks(value), OLD(value));
  for (const [what, value] of [['a throwing toString', { toString() { throw new RangeError('no'); } }]]) {
    let want, got;
    try { OLD(value); } catch (e) { want = `${e.constructor.name}: ${e.message}`; }
    try { unwrapUnsafeLinks(value); } catch (e) { got = `${e.constructor.name}: ${e.message}`; }
    if (!want) fail(`${what}: the old reader did not throw`);
    same(`${what} throws as before`, got, want);
  }
};
