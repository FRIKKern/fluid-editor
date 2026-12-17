// scripts/cases/chrome/md-count-angles.mjs: the Markdown word count (md-count.js: the Code Editor's status line, Page stats and
// the reading time) takes out only what is an HTML tag, an autolink or a comment. A lone < or > the page shows as text, as in
// x < 5 and y > 3 or i < n in a code block, keeps the words between them. Tags, autolinks and comments still count as none,
// a quoted > inside a tag included; a generic type glued to a word (Vector<T>) is no tag. Long unclosed runs stay linear.
import { mdWordCount, countText } from '../../../app/src/md-count.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`md count angles: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  same('a comparison in a sentence', mdWordCount('If x < 5 and y > 3 we stop.'), 8);
  same('a comparison in a code block', mdWordCount('```\nfor (i = 0; i < n; i++) if (x > y) go();\n```'), 10);
  same('numbers either side', mdWordCount('3 < 4 > 2'), 3);
  same('a heart', mdWordCount('Heart <3 you > all'), 4);
  same('arrows', mdWordCount('Home -> About <- Back'), 3);
  same('the status line', countText('If x < 5 and y > 3 we stop.'), '8 words, 1 min read');
  // Still none: tags, autolinks, comments and a doctype.
  same('a tag pair', mdWordCount('Use a <b>bold</b> word'), 4);
  same('a tag with attributes', mdWordCount('<span class="x" title="y z">one</span> two'), 2);
  same('a self-closing tag', mdWordCount('<br/> two <hr />'), 1);
  same('an autolink', mdWordCount('<https://x.com/a?b=1> link'), 1);
  same('an email autolink', mdWordCount('<a@b.co> mail'), 1);
  same('a comment', mdWordCount('<!-- c d --> one'), 1);
  same('a doctype', mdWordCount('<!DOCTYPE html> one'), 1);
  same('the existing cases', [mdWordCount('well-known <b>tag</b>'), mdWordCount('# Hello world\n\n- one [two](http://x.y/z) **three**')].join(' '), '2 5');
  same('a quoted > in a tag', mdWordCount('<a title="x > y">hi</a>'), 1);
  same("a single-quoted > in a tag", mdWordCount("<a title='x > y'>hi</a> there"), 2);
  same('a generic type', mdWordCount('Vector<T>'), 2);
  same('generic types in a sentence', mdWordCount('A Map<K, V> or a Promise<void> here'), 9);
  same('a tag glued to a word', mdWordCount('line<br>next and a<b>b</b>'), 5);
  // Long unclosed runs on one line are read once: each took seconds when every start read to the end of the line.
  for (const [what, long, want] of [['open angles', 'a <b '.repeat(40000), 80000], ['unclosed comments', '<!--'.repeat(40000), 0], ['unclosed links', '[a]('.repeat(40000), 40000]]) {
    const t = Date.now();
    same(`many ${what}`, mdWordCount(long), want);
    if (Date.now() - t > 500) errors.push(`md count angles: many ${what} took ${Date.now() - t} ms`);
  }
};
