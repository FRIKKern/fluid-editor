// scripts/cases/chrome/link-suggest-linear.mjs: the link editor's 'This page' group (sectionAnchors in link-suggest.js)
// reads a section's first words in linear time. It cut tags with .replace(/<[^>]*>/g, ' '), which V8 tries at every '<'
// and, with no '>' after it, runs on to the text's end: 80,000 '<' in a block took about 3.5 s, and time grew with the
// square of the run. Tags are now cut by a walk that stops when no '>' is left; the words read as before.
import { sectionAnchors } from '../../../app/src/link-suggest.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`link suggest linear: ${what}`);
  const note = (sections) => sectionAnchors(sections).map((a) => a.note);
  const fast = (what, sections, want) => {
    const t = performance.now();
    const got = note(sections);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (JSON.stringify(got) !== JSON.stringify(want)) say(`${what}: got ${JSON.stringify(got).slice(0, 200)}, want ${JSON.stringify(want).slice(0, 200)}`);
  };
  const N = 120000, run = '<'.repeat(N);

  // Long runs of '<' with no '>' after them: one pass each.
  fast('120,000 "<"', [{ anchor: 'a', blocks: [{ html: run }] }], [run]);
  fast('tags, then 120,000 "<"', [{ anchor: 'a', blocks: [{ html: `one <b>two</b> ${run} three` }] }], [`one two ${run} three`]);
  fast('120,000 "<" in a label', [{ anchor: 'a', blocks: [{ label: `x${run} y` }] }], [`x${run} y`]);
  fast('120,000 "<" then a ">"', [{ anchor: 'a', blocks: [{ html: `${run}> tail` }] }], ['tail']);
  fast('four blocks of 30,000 "<"', [{ anchor: 'a', blocks: [1, 2, 3, 4].map((n) => ({ html: `w${n}${run.slice(90000)}` })) }],
    [`w1${run.slice(90000)} w2${run.slice(90000)} w3${run.slice(90000)} w4${run.slice(90000)}`]);
  fast('120,000 "<" with "$&" after', [{ anchor: 'a', blocks: [{ html: `$& <i>$1</i>${run}` }] }], [`$& $1 ${run}`]);

  // Short texts: each tag and only tags become a space, the entities go, the first five words show.
  for (const [html, want] of [
    ['', ''],
    ['<p>Our <b>best</b> work</p>', 'Our best work'],
    ['a<<b>c', 'a c'],
    ['a<b>c>d', 'a c>d'],
    ['<>x<', 'x<'],
    ['one&nbsp;two&amp;three', 'one twothree'],
    ['1 2 3 4 5 6', '1 2 3 4 5…'],
    ['<a href="x>y">z</a>', 'y">z'],
  ]) {
    const got = note([{ anchor: 'a', blocks: [{ html }] }])[0];
    if (got !== want) say(`${JSON.stringify(html)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }

  // Not a string: it throws, or its own replace is asked with the regex, as before.
  for (const html of [5, true, ['<a>b'], {}]) {
    let threw = null;
    try { note([{ anchor: 'a', blocks: [{ html }] }]); } catch (e) { threw = e; }
    if (!(threw instanceof TypeError)) say(`${JSON.stringify(html)} as html: ${threw ? threw.constructor.name : 'no error'}, want a TypeError`);
  }
  let asked = null;
  const own = note([{ anchor: 'a', blocks: [{ html: { replace: (re, by) => { asked = `${re instanceof RegExp} ${re.source} ${re.flags} ${JSON.stringify(by)}`; return 'p<q>r'; } } }] }])[0];
  if (asked !== 'true <[^>]*> g " "' || own !== 'p<q>r') say(`own replace: asked ${asked}, gave ${JSON.stringify(own)}`);

  // Every text of up to 7 characters from '<', '>', a letter and a space cuts as /<[^>]*>/g did.
  const parts = ['<', '>', 'a', ' '];
  let texts = [''];
  for (let len = 1; len <= 7; len++) {
    texts = texts.flatMap((t) => parts.map((p) => t + p));
    for (const t of texts) {
      const all = t.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean);
      const want = all.slice(0, 5).join(' ') + (all.length > 5 ? '…' : '');
      const got = note([{ anchor: 'a', blocks: [{ html: t }] }])[0];
      if (got !== want) { say(`${JSON.stringify(t)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); return; }
    }
  }
};
