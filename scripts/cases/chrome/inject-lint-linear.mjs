// scripts/cases/chrome/inject-lint-linear.mjs: Code Injection's checks (inject-lint.js htmlProblems) read a box in linear
// time. Each tag's line was counted from the start of the box, each closing tag read every tag still open to find its
// opener, and each <script> or <style> copied the rest of the box to look for its end, so 20,000 tags on their own lines,
// 15,000 open <div> with 15,000 stray </span>, or 20,000 small scripts took 5 to 10 s, and time grew with the square of
// the box. Lines are now counted on from the last tag, each open name keeps its places in the open list, and a raw tag's
// end is found from where it stands. Every box reads as before.
import { htmlProblems, problemsHtml } from '../../../app/src/inject-lint.js';

const N = 20000;
const DEEP = 15000;

export default ({ errors }) => {
  const same = (what, got, want) => {
    const g = JSON.stringify(got), w = JSON.stringify(want);
    if (g !== w) errors.push(`inject lint linear: ${what}: got ${g.slice(0, 300)}, want ${w.slice(0, 300)}`);
  };
  const fast = (what, text, where, want) => {
    const t = performance.now();
    const got = htmlProblems(text, where);
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`inject lint linear: ${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };

  fast('20,000 tags on their own lines, then an open <div>', `${'<b>x</b>\n'.repeat(N)}<div>`, 'footer',
    [{ line: N + 1, words: '<div> is never closed' }]);
  fast('20,000 tags on their own lines in the head', `${'<i>x</i>\n'.repeat(N)}<meta charset="utf-8">`, 'head',
    Array.from({ length: N }, (_, k) => ({ line: k + 1, words: '<i> does not belong in the head' })));
  fast('15,000 open <div> with 15,000 stray </span>', `${'<div>\n'.repeat(DEEP)}${'</span>'.repeat(DEEP)}`, 'footer', [
    ...Array.from({ length: DEEP }, (_, k) => ({ line: k + 1, words: '<div> is never closed' })),
    ...Array.from({ length: DEEP }, () => ({ line: DEEP + 1, words: '</span> closes nothing' })),
  ]);
  fast('15,000 open <div> with 15,000 void </br>', `${'<div>'.repeat(DEEP)}${'</br>'.repeat(DEEP)}`, 'footer',
    Array.from({ length: DEEP }, () => ({ line: 1, words: '<div> is never closed' })));
  fast('20,000 <li> closed by one </ul>', `<ul>\n${'<li>a\n'.repeat(N)}</ul><p>`, 'footer', []);
  fast('20,000 small scripts, the last one open', `${'<script>x<1</script>\n'.repeat(N)}<script>`, 'footer',
    [{ line: N + 1, words: '<script> has no </script>' }]);
  fast('20,000 mixed-case styles', '<STYLE>a{}</style >'.repeat(N), 'head', []);

  // What each box says, as on main.
  same('an unclosed <div> on line 1', htmlProblems('<div>\n<p>hi</p>'), [{ line: 1, words: '<div> is never closed' }]);
  same('a stray </span>', htmlProblems('</span>'), [{ line: 1, words: '</span> closes nothing' }]);
  same('a script without its end', htmlProblems('<script>\nx<1'), [{ line: 1, words: '<script> has no </script>' }]);
  same('a script closed in mixed case with spaces', htmlProblems('<Script>if (a</b) x()</SCRIPT\n>\n<div>'), [{ line: 3, words: '<div> is never closed' }]);
  same('a style closed, then one open', htmlProblems('<style>a{}</style><style>b{}', 'head'), [{ line: 1, words: '<style> has no </style>' }]);
  same('meta and br in the head', htmlProblems('<meta charset="utf-8"><br>', 'head'), []);
  same('a <div> in the head', htmlProblems('<div></div>', 'head'), [{ line: 1, words: '<div> does not belong in the head' }]);
  same('a quote never closed on its line', htmlProblems('<p>\n<a href="x>hi</a>'), [{ line: 2, words: 'a quote in an attribute is never closed' }]);
  same('closing an outer tag names the inner ones', htmlProblems('<div>\n<span>\n<p>\n</div>'), [{ line: 2, words: '<span> is never closed' }]);
  same('the inner tag of a name closes first', htmlProblems('<b>\n<i>\n<b>\n</b>\n</i>'), [{ line: 1, words: '<b> is never closed' }]);
  same('closing tags in mixed case', htmlProblems('<DIV><Span></sPAN></div>'), []);
  same('a < with no >', htmlProblems('<div x\n\n'), [{ line: 1, words: '<div> is never closed' }]);
  same('unclosed comment and declarations', htmlProblems('<!-- <div>\n<!x <?y'), []);
  same('$ marks in words and values', htmlProblems('<a title="$`$&$\'$$">$`</a>\n<b>$&'), [{ line: 2, words: '<b> is never closed' }]);
  same('empty and missing text', [htmlProblems(''), htmlProblems(null), htmlProblems(undefined)], [[], [], []]);
  same('the list escapes the words and keeps $ marks', problemsHtml([{ line: 3, words: '<a$`$&$\'> "x" & y' }]),
    '<ul class="ci-problems"><li><button type="button" class="ci-problem" data-ci-line="3">Line 3: &lt;a$`$&amp;$\'&gt; &quot;x&quot; &amp; y</button></li></ul>');
  same('an empty list', problemsHtml([]), '');
};
