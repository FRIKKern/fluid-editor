// scripts/cases/chrome/faq-words-tag-runs.mjs: an FAQ accordion's plain words (faq-schema.js) read a long run of '<'
// in linear time. Tags were cut with /<[^>]*>/g, which V8 scans to the end again from every '<' that has no '>' after
// it: an answer of 50,000 '<' took about 2 s, 100,000 about 10 s. Tags are now cut in one walk; every text reads as
// before: a tag is a '<' to the first '>' after it, and a '<' with no '>' after it stays.
import { faqSchema, plainWords } from '../../../app/src/faq-schema.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`faq words tag runs: ${what}`);

  for (const [html, want] of [
    ['<b>Open</b> daily', 'Open daily'],
    ['a<b', 'a<b'],
    ['a<<b>c', 'a c'],
    ['a<x>b<y', 'a b<y'],
    ['<>x<>', 'x'],
    ['a>b<c>d', 'a>b d'],
    ['<p>9 &amp; 5</p><p>&lt;b&gt; &#65;&#x42; &bogus;</p>', '9 & 5 <b> AB &bogus;'],
    ['<a href="x>y">link</a>', 'y">link'],
    [' \n<br>\t', ''],
    [null, ''],
  ]) {
    const got = plainWords(html);
    if (got !== want) say(`${JSON.stringify(html)} reads ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
  }

  const one = faqSchema([{ type: 'accordion', faq: true, items: [{ title: '<b>Hours?</b>', description: '9 < 5 <i>and</i> more' }] }]);
  const wantOne = { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: 'Hours?', acceptedAnswer: { '@type': 'Answer', text: '9 and more' } }] };
  if (JSON.stringify(one) !== JSON.stringify(wantOne)) say(`an FAQ item reads ${JSON.stringify(one)}`);

  // 100,000 '<' with no '>' after them, split by letters, and closed by one '>' at the end: one linear pass each.
  const run = '<'.repeat(100000);
  for (const [what, html, want] of [
    ['a run of', run, run],
    ['a run split by letters of', 'a<'.repeat(100000), 'a<'.repeat(100000)],
    ['a run closed at the end of', `x${run}>`, 'x'],
  ]) {
    const t = performance.now(), got = plainWords(html), ms = performance.now() - t;
    if (got !== want) say(`${what} 100,000 '<' reads ${got.length} chars starting ${JSON.stringify(got.slice(0, 20))}`);
    if (ms > 250) say(`${what} 100,000 '<' took ${ms.toFixed(0)} ms (over 250)`);
  }
  const t = performance.now();
  const page = faqSchema([{ type: 'accordion', faq: true, items: [{ title: 'Q', description: run }] }]);
  if (page?.mainEntity?.[0]?.acceptedAnswer?.text !== run) say('an answer of 100,000 \'<\' does not read as itself');
  if (performance.now() - t > 250) say(`faqSchema with 100,000 '<' took ${(performance.now() - t).toFixed(0)} ms (over 250)`);
};
