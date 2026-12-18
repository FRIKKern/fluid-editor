// scripts/cases/chrome/count-up-linear.mjs: a Text block's Count Up numbers (count-up.js) are found and read in linear
// time. countTargets took links, code and the like off with /<(a|code|…)\b[^>]*>[\s\S]*?<\/\1>/gi, which read to the end
// from every '<a' with no '>' or no '</a>' after it, and cut tags with split(/<[^>]*>/), which read to the end from every
// '<' with no '>' after it; parseCount's tail (.*)$ takes no line break, so the regex gave back a long number's digits one
// at a time and read the tail again from each. 100,000 '<code ' took about 65 s, 100,000 '<a' about 25 s, 100,000
// digits and a line break about 7 s. Every text reads as before.
import { COUNT_UP_SCRIPT, countTargets, countText, findCounts, parseCount } from '../../../app/src/count-up.js';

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
};
