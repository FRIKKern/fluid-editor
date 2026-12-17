// scripts/cases/chrome/page-check-words-linear.mjs: Check Page's Words rows (page-check-words.js) read a long text in
// one pass. Its plain words tried every '<' with no '>' after it, every '<br' or '<p' with no '>' after it and every
// '<script' or '<style' with no closing tag after it to the end of the text, and a line's closing stops were looked for
// from every '.' in a run of them, so time grew with the square of the text: 80,000 of any of them took 3 to 42 s and
// froze Check Page. Words, lines, placeholders and repeated words read as before.
import { placeholderIn, repeatedWords, wordIssues } from '../../../app/src/page-check-words.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`page check words linear: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const rows = (html) => wordIssues({ sections: [{ id: 's1', name: 'Words', blocks: [{ id: 't1', type: 'text', html }] }] }, () => '').map((r) => r.what);
  const fast = (what, read, text, want) => {
    const t = performance.now();
    const got = read(text);
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`page check words linear: ${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const N = 80000;
  fast(`${N} '.' after a starter heading`, placeholderIn, `Your heading here${'.'.repeat(N)}`, 'Your heading here');
  fast(`${N} '.' inside a line`, placeholderIn, `a${'.'.repeat(N)}x`, null);
  fast(`${N} '<' after a starter heading`, placeholderIn, `<p>Your heading here</p>${'<'.repeat(N)}`, 'Your heading here');
  fast(`${N} '<br' with no '>'`, placeholderIn, '<br'.repeat(N), null);
  fast(`${N} '<p' with no '>'`, placeholderIn, '<p'.repeat(N), null);
  fast(`${N} '<script' with no closing tag, then a starter heading`, placeholderIn, `${'<script'.repeat(N)}<p>Your heading here`, 'Your heading here');
  fast(`${N} '<style' with only a '</script>' after`, placeholderIn, `${'<style'.repeat(N)}</script>`, null);
  fast(`${N} '<br' in a Text's rows`, rows, `<p>we bake the the bread</p>${'<br'.repeat(N)}`, ['Repeated word: the the']);
  fast(`${N} '<script' in a Text's rows`, rows, `<p>Write something</p>${'<script'.repeat(N)}`, ['Placeholder words: Write something']);
  fast(`${N / 4} 'the ' typed twice in a row`, (t) => repeatedWords(t).length, 'the '.repeat(N / 4), N / 4 - 1);

  same('a closed <script> or <style> (any case) drops its words', rows('<SCRIPT>Lorem ipsum</script><style>the the</STYLE><p>Order now</p>'), []);
  same('an unclosed <script> keeps its words', rows('<script>we bake the the bread'), ['Repeated word: the the']);
  same('a <style> is not closed by </script>', rows('<style>Lorem</script>'), ['Placeholder words: Lorem ipsum']);
  same('<br> and </p> end a line, so a starter heading stands alone', rows('Your heading here<br/>See more</p>'), ['Placeholder words: Your heading here']);
  same('a starter heading inside a longer line is not one', placeholderIn('See your heading here below'), null);
  same('closing stops come off a line, a stop inside it stays', [placeholderIn('Your heading here?!.,:;'), placeholderIn('Your heading. here')], ['Your heading here', null]);
  same('a lone < and a tag with no > keep the words after them', placeholderIn('a < b <br Your title here'), 'Your title here');
  same('repeated words as typed, names and numbers left out', repeatedWords('the the, Bora Bora, 10 10 and had had'), ['the the']);
  same('empty text', [placeholderIn(''), repeatedWords(''), rows('')], [null, [], []]);
};
