// scripts/cases/chrome/find-lookin-linear.mjs: Replace in the Find bar's Look in places (find-lookin.js) swaps many
// matches in one place in linear time. Each match was swapped by slicing the whole text again, last match first, so
// 200,000 matches in one alt text or link address took 3 to 16 s and time grew with the square of the matches.
// The text is now built once from the matches in order; what is written and the count are as before.
import { replaceInPlaces } from '../../../app/src/find-lookin.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`find look in linear: ${what}`);
  const same = (what, got, want) => { if (got !== want) say(`${what}: got ${JSON.stringify(String(got).slice(0, 120))}…, want ${JSON.stringify(String(want).slice(0, 120))}…`); };
  const fast = (what, b, needle, put, places, how, key, want, count) => {
    const t = performance.now();
    const n = replaceInPlaces(b, needle, put, places, how);
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    if (n !== count) say(`${what}: swapped ${n}, want ${count}`);
    same(what, b[key], want);
  };
  const n = 200000;

  fast('200,000 a in alt text', { type: 'image', alt: 'a'.repeat(n) }, 'a', 'bc', ['alt'], {}, 'alt', 'bc'.repeat(n), n);
  fast('200,000 A in a button label, any case', { type: 'button', label: 'xA'.repeat(n) }, 'a', '', ['labels'], {}, 'label', 'x'.repeat(n), n);
  fast('200,000 a. in a link address, Match Case', { type: 'image', href: 'a.A.'.repeat(n / 2) }, 'a.', '-', ['links'], { caseOn: true }, 'href', '-A.'.repeat(n / 2), n / 2);
  fast('200,000 words, Whole Word', { type: 'button', href: 'ab '.repeat(n) }, 'ab', 'Z', ['links'], { wordOn: true }, 'href', 'Z '.repeat(n), n);
  fast('200,000 run-on words, Whole Word', { type: 'button', href: 'ab ab'.repeat(n / 2) }, 'ab', 'Z', ['links'], { wordOn: true }, 'href', `Z ${'abab '.repeat(n / 2 - 1)}Z`, 2);
  fast('200,000 pattern matches with $1', { type: 'image', alt: 'k1;'.repeat(n) }, '(\\d);', '[$1$&$$]', ['alt'], { regexOn: true }, 'alt', 'k[11;$]'.repeat(n), n);
  fast('200,000 a in one href of a Text', { type: 'text', html: `<a href="${'a&amp;'.repeat(n)}">x</a>` }, 'a', 'b', ['links'], {}, 'html', `<a href="${'b&amp;'.repeat(n)}">x</a>`, n);
  fast('a long alt text with no match', { type: 'image', alt: 'b'.repeat(n * 5) }, 'a', 'c', ['alt'], {}, 'alt', 'b'.repeat(n * 5), 0);

  // Short places: what is written and the count, as before.
  for (const [b, needle, put, places, how, key, want, count] of [
    [{ type: 'image', alt: 'Ab ab aB' }, 'ab', 'x', ['alt'], {}, 'alt', 'x x x', 3],
    [{ type: 'image', alt: 'Ab ab aB' }, 'ab', 'x', ['alt'], { caseOn: true }, 'alt', 'Ab x aB', 1],
    [{ type: 'image', alt: 'cab ab abc' }, 'ab', 'x', ['alt'], { wordOn: true }, 'alt', 'cab x abc', 1],
    [{ type: 'image', alt: 'Straße' }, 'SS', 'x', ['alt'], {}, 'alt', 'Straße', 0],
    [{ type: 'image', alt: 'İiİ' }, 'i', '-', ['alt'], {}, 'alt', 'İ-İ', 1],
    [{ type: 'image', alt: '😀a😀a' }, 'a', '🙂', ['alt'], {}, 'alt', '😀🙂😀🙂', 2],
    [{ type: 'image', alt: 'a1 b2' }, '([a-z])(\\d)', '$2$1$3$$', ['alt'], { regexOn: true }, 'alt', '1a$3$ 2b$3$', 2],
    [{ type: 'image', alt: 'aaa' }, 'x*', 'y', ['alt'], { regexOn: true }, 'alt', 'aaa', 0],
    [{ type: 'image', alt: 'ab' }, '(', 'y', ['alt'], { regexOn: true }, 'alt', 'ab', 0],
    [{ type: 'button', label: 'Go go', href: '/go' }, 'go', 'run', ['labels'], {}, 'label', 'run run', 2],
    [{ type: 'button', label: 'Go go' }, 'go', 'run', ['words', 'labels'], {}, 'label', 'Go go', 0],
    [{ type: 'text', html: '<a href="/a?x=1&amp;y=&quot;a&quot;">a</a> <a href=\'/b\'>b</a>' }, 'a', '<"&>', ['links'], {}, 'html', '<a href="/&lt;&quot;&amp;&gt;?x=1&amp;y=&quot;&lt;&quot;&amp;&gt;&quot;">a</a> <a href=\'/b\'>b</a>', 2],
    [{ type: 'image', alt: new String('xax') }, 'a', 'b', ['alt'], {}, 'alt', 'xbx', 1],
    [{ type: 'image', alt: '' }, 'a', 'b', ['alt'], {}, 'alt', '', 0],
    [{ type: 'image', alt: 'abc' }, '', 'b', ['alt'], {}, 'alt', 'abc', 0],
  ]) {
    const n2 = replaceInPlaces(b, needle, put, places, how);
    const what = `${JSON.stringify(needle)} in ${key}`;
    if (n2 !== count) say(`${what}: swapped ${n2}, want ${count}`);
    same(what, b[key], want);
  }
  // A number for an address is left as it is with no match, and throws as before with one.
  const num = { type: 'image', href: 5 };
  if (replaceInPlaces(num, '6', 'x', ['links']) !== 0 || num.href !== 5) say('a number href with no match changed');
  let threw = '';
  try { replaceInPlaces({ type: 'image', href: 5 }, '5', 'x', ['links']); } catch (e) { threw = `${e.constructor.name}`; }
  if (threw !== 'TypeError') say(`a number href with a match: got ${threw || 'no error'}, want TypeError`);
};
