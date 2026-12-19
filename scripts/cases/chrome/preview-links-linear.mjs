// scripts/cases/chrome/preview-links-linear.mjs: a link in Preview to the page being edited (preview-links.js sortLink)
// reads its #hash in linear time. The hash was read with /#(.*)$/, which V8 retried at every # of a run that a line break
// ends (the dot stops there, so $ fails), so a link of 40,000 # then a line break took about 0.8 s and 80,000 about 3 s.
// The id is as before: what follows the first # after the last line break (\n, \r, U+2028, U+2029), else ''.
import { sortLink } from '../../../app/src/preview-links.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`preview links linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  const ORIGIN = 'https://editor.test';
  // The old reading, for the small cases.
  const was = (h) => {
    const m = /^\/([a-z0-9-]*)\/?(?=[?#]|$)/i.exec(h);
    const hash = /#(.*)$/.exec(h.slice(m[0].length));
    return { kind: 'section', id: hash ? decodeURIComponent(hash[1]) : '' };
  };

  for (const [href, id] of [
    ['/home', ''],
    ['/home#team', 'team'],
    ['/#team', 'team'],
    ['/home/#team', 'team'],
    ['/home?x=1#a#b', 'a#b'],
    ['/home#a%20b', 'a b'],
    ['/home#', ''],
    ['/home##', '#'],
    ['/home#a\nb', ''],
    ['/home#a\n#b', 'b'],
    ['/home#a\r#b#c', 'b#c'],
    ['/home#a\u2028b#c', 'c'],
    ['/home#a\u2029#', ''],
    ['/home?q\n#x\ny', ''],
    ['/home?q\n\n#x', 'x'],
    ['/home#a\u0085b', 'a\u0085b'],
  ]) {
    const got = sortLink(href, 'home', ORIGIN), want = { kind: 'section', id };
    if (j(got) !== j(want)) say(`sortLink of ${short(href)} is ${j(got)}, want ${j(want)}`);
    if (j(got) !== j(was(href))) say(`sortLink of ${short(href)} is ${j(got)}, the old reading gave ${j(was(href))}`);
  }
  let threw = false;
  try { sortLink('/home#%E0%A4%A', 'home', ORIGIN); } catch (e) { threw = e instanceof URIError; }
  if (!threw) say('sortLink of a malformed %-escape in the hash no longer throws URIError');
  const other = sortLink('/about#team', 'home', ORIGIN);
  if (j(other) !== j({ kind: 'page', name: 'about', title: 'About' })) say(`sortLink of /about#team from home is ${j(other)}`);

  const N = 80000;
  for (const [what, href, id] of [
    ['80,000 # then a line break', `/home#${'#'.repeat(N)}\nx`, ''],
    ['80,000 # then a carriage return and a hash', `/home${'#'.repeat(N)}\r#end`, 'end'],
    ['80,000 # then U+2028', `/${'#'.repeat(N)}\u2028x`, ''],
    ['40,000 #a then a line break and #z', `/home${'#a'.repeat(N / 2)}\n#z`, 'z'],
    ['80,000 # with no line break', `/home${'#'.repeat(N)}`, '#'.repeat(N - 1)],
  ]) {
    const t = performance.now();
    const got = sortLink(href, 'home', ORIGIN);
    const ms = performance.now() - t;
    if (got?.kind !== 'section' || got.id !== id) say(`sortLink of ${what} is ${short(j(got))}, want the id ${short(id)}`);
    if (ms > 250) say(`sortLink of ${what} took ${Math.round(ms)} ms`);
  }
};
