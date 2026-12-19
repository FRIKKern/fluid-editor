// scripts/cases/chrome/missing-route-linear.mjs: the single file's Page Not Found reads the #/address typed
// (missing-route.js) in linear time. wordsOf cut the address's ?query or #part with /[?#].*$/, which V8 retried at every ?
// and # before a line break: 60,000 # then a line break took about 2.8 s, and time grew with the square of the length.
// The part is now cut by one walk back from the end; the words read as before.
import { routeName, wordsOf } from '../../../app/src/missing-route.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`missing route linear: ${what}`);
  const fast = (what, fn, arg, want) => {
    const t = performance.now();
    const got = fn(arg);
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${JSON.stringify(got).slice(0, 80)}, want ${JSON.stringify(want).slice(0, 80)}`);
  };
  const N = 80000;
  const as = Array(N / 2).fill('a').join(' ');

  // Many ? and # before a line break: one pass each.
  fast('80,000 # then a line break', wordsOf, `${'#'.repeat(N)}\n`, '');
  fast('80,000 ? then a line break and a word', wordsOf, `${'?'.repeat(N)}\nabout`, 'about');
  fast('80,000 ?# then two line breaks', wordsOf, `${'?#'.repeat(N / 2)}\n\n`, '');
  fast('a# 40,000 times then a return', wordsOf, `${'a#'.repeat(N / 2)}\r`, as);
  fast('80,000 # then a line separator and a word', wordsOf, `${'#'.repeat(N)} x`, 'x');
  fast('#/ then 80,000 ? then a line break and a word', routeName, `#/${'?'.repeat(N)}\nabout`, 'about');
  fast('a word, a line break, then 80,000 #', wordsOf, `x\n${'#'.repeat(N)}`, 'x');

  // Short addresses: only the ? or # part after the last line break goes.
  for (const [fn, arg, want] of [
    [wordsOf, '/opening-hours', 'opening hours'],
    [wordsOf, '/about?ref=mail#top', 'about'],
    [wordsOf, '/a?b\n#c?d', 'a b'],
    [wordsOf, '/a?b\nc?d', 'a b c'],
    [wordsOf, '/a#b\rc', 'a b c'],
    [wordsOf, '/a#b c#d', 'a b c'],
    [wordsOf, '/Contact.HTML?x', 'contact'],
    [wordsOf, '/page.htm#x', 'page'],
    [wordsOf, '/caf%C3%A9%3Fx', 'café'],
    [wordsOf, '/%zz?x', 'zz'],
    [wordsOf, '/12', ''],
    [wordsOf, '', ''],
    [wordsOf, null, ''],
    [wordsOf, undefined, ''],
    [wordsOf, new String('/a?b'), 'a'],
    [routeName, '#/abuot', 'abuot'],
    [routeName, '#/abuot?x#y', 'abuot'],
    [routeName, '#page', ''],
  ]) {
    const got = fn(arg);
    if (got !== want) say(`${fn.name}(${JSON.stringify(String(arg))}): got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }

  // The single file writes wordsOf in as its own text, so it must still run alone.
  const alone = new Function(`${wordsOf}\nreturn wordsOf;`)();
  if (alone('/a?b\n#c?d') !== 'a b') say(`wordsOf written alone reads ${JSON.stringify(alone('/a?b\n#c?d'))}`);
};
