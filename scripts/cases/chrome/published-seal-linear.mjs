// scripts/cases/chrome/published-seal-linear.mjs: the sealed published page's document.cookie (published-seal.js)
// reads a cookie with a long run of spaces after expires= in linear time. An expiry in 1970 was found with
// /expires\s*=\s*[^;]*1970/i, where \s* and [^;]* both take those spaces, so every split was tried: 40,000 spaces
// took about 0.7 s, 160,000 about 11 s. A cookie is kept, replaced and dropped as before: max-age=0 or below, or an
// expiry in 1970, drops it; anything else keeps it.
import { sealPage } from '../../../app/src/published-seal.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`published seal linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  const win = { document: {}, parent: { postMessage() {} }, addEventListener() {}, location: { href: 'https://site.test/a' }, history: { replaceState() {} } };
  sealPage(win, { keep: false });
  const doc = win.document;
  const jar = (sets) => {
    for (const k of doc.cookie.split('; ').filter(Boolean)) doc.cookie = `${k.split('=')[0]}=; max-age=0`;
    for (const s of sets) doc.cookie = s;
    return doc.cookie;
  };

  for (const [sets, want] of [
    [['a=1'], 'a=1'],
    [['a=1', 'b=2'], 'a=1; b=2'],
    [['a=1', 'a=2'], 'a=2'],
    [[' a = 1 ; path=/'], 'a=1 '],
    [['a=1', 'a=; max-age=0'], ''],
    [['a=1', 'a=; Max-Age = -5'], ''],
    [['a=1', 'a=2; max-age=10'], 'a=2'],
    [['a=1', 'a=2; max-age=05'], 'a=2'],
    [['a=1', 'a=; expires=Thu, 01 Jan 1970 00:00:00 GMT'], ''],
    [['a=1', 'a=; EXPIRES =   Thu, 01 Jan 1970 00:00:00 GMT; path=/'], ''],
    [['a=1', 'a=; expires=1970'], ''],
    [['a=1', 'a=2; expires=Fri, 01 Jan 2100 00:00:00 GMT'], 'a=2'],
    [['a=1', 'a=2; expires=Fri, 01 Jan 2100; x=1970'], 'a=2'],
    [['a=1', 'a=2; path=/1970'], 'a=2'],
    [['a=1', 'a=2;expires=; 1970'], 'a=2'],
    [['a=1', 'expires=1970'], 'a=1; expires=1970'],
    [['a=1', '=x', ';a=1970'], 'a=1'],
  ]) {
    const got = jar(sets);
    if (got !== want) say(`cookies ${j(sets)} are ${j(got)}, want ${j(want)}`);
  }

  const N = 160000, S = ' '.repeat(N);
  for (const [what, sets, want] of [
    ['160,000 spaces after expires=', ['a=1', `a=2; expires=${S}x`], 'a=2'],
    ['160,000 spaces after expires= and 1970', ['a=1', `a=2; expires=${S}1970`], ''],
    ['160,000 spaces after EXPIRES = and a later 1970', ['a=1', `a=2; EXPIRES =${S}; path=/1970`], 'a=2'],
    ['160,000 spaces after max-age=', ['a=1', `a=2; max-age=${S}x`], 'a=2'],
    ['20,000 empty expires=', ['a=1', `a=2${'; expires='.repeat(N / 8)}`], 'a=2'],
  ]) {
    const t = performance.now();
    const got = jar(sets);
    const ms = performance.now() - t;
    if (got !== want) say(`cookies with ${what} are ${short(got)}, want ${short(want)}`);
    if (ms > 250) say(`cookies with ${what} took ${Math.round(ms)} ms`);
  }
};
