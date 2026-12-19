// scripts/cases/chrome/md-export-text-linear.mjs: Export Markdown writes a Text table (md-export-text.js) in linear time.
// Rows and cells were found with /<tr\b[^>]*>…/ and /(<t[hd]\b[^>]*>)…/, which read the rest of the table again from
// every later <tr or <td when a tag had no > or a row no end: 40,000 '<tr x' took about 14 s. A cell was sliced whole at
// each closed link and at each mark closed before spaces, so 40,000 links in one cell took about 2 s and 50,000 links
// of spaces about 8 s. The widest row and a code span's longest backtick run were taken with Math.max(...list), which
// overflowed the stack at some 120,000 rows or runs. Every table reads as before, quirks included.
import { codeSpan, tableMarkdown } from '../../../app/src/md-export-text.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`md-export-text linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 60 ? `${s.slice(0, 30)}… (${s.length})` : s);
  const cell = (x) => `<table><tr><td>${x}</td></tr></table>`;

  for (const [html, want] of [
    ['', null], ['<table>', null], ['<table><tr>', null], ['<table><tr><td>', null], ['<table><tr><td>x', null],
    ['<table><tr><td>x</tr>', '| x |\n| --- |'],
    ['<TABLE><TR><TD>a<TD>b</TABLE>', '| a | b |\n| --- | --- |'],
    ['<table><tr x<tr><td>a</table>', '| a |\n| --- |'],
    ['<table><tr><td x<td>b</tr></table>', '| b |\n| --- |'],
    ['<table><tr><td>a<tr', '| a |\n| --- |'],
    ['<table><tr class="r"><th align="center">H<th style="text-align: right">I<tr><td>1<td>2</table>', '| H | I |\n| :---: | ---: |\n| 1 | 2 |'],
    ['<table><tr><td colspan="2">x</table>', null],
    [cell("$& $` $' $1 $$"), "| $& $\\` $' $1 $$ |\n| --- |"],
    [cell('<b>bold </b>x'), '| **bold** x |\n| --- |'],
    [cell('<b>a</b>  </b>z'), '| **a**** z |\n| --- |'],
    [cell('x  <a href="https://h.co">  </a></b>'), '| x [ ](https://h.co)** |\n| --- |'],
    [cell('<a href="https://h.co">a<a href="https://g.co">b</a></a>'), '| [a[b](https://g.co)](https://h.co) |\n| --- |'],
    [cell('<a href="https://h.co">$&</a> <i>$\'</i>'), "| [$&](https://h.co) *$'* |\n| --- |"],
    [cell('<a href="copy:%24%26">Copy:</a>'), '| Copy: `$&` |\n| --- |'],
    [cell('<a href="nope:x">  </a><b>x</b></b>'), '| **x**** |\n| --- |'],
    // A mark closed before the spaces a link starts on moves the link's start into the mark, as it always has.
    [cell('x <a href="https://h.co"></b>y</a>'), '| x*[* y](https://h.co) |\n| --- |'],
    [cell('<code>a`b``c</code> | <br> <p>p</p>'), '| ```a`b``c``` \\| <br> p |\n| --- |'],
    [cell('&lt;br&gt;\\<br>'), '| \\<br>\\\\ |\n| --- |'],
    [cell('<B>Up</B><EM>case</EM>'), '| **Up***case* |\n| --- |'],
    [cell('<b>'), '|  |\n| --- |'],
  ]) {
    const got = tableMarkdown(html);
    if (got !== want) say(`tableMarkdown(${short(html)}) is ${j(got)}, want ${j(want)}`);
  }

  for (const [text, want, inCell] of [
    ['', '', ''], ['a', '`a`', '`a`'], ['`', '`` ` ``', '`` ` ``'], [' `a` ', '``  `a`  ``', '``  `a`  ``'], ['  ', '`  `', '`  `'],
    [' a ', '`  a  `', '`  a  `'], ['a|b', '`a|b`', '`a\\|b`'], ['$&`$`', '`` $&`$` ``', '`` $&`$` ``'], ['x\r\ny', '`x y`', '`x y`'],
  ]) {
    if (codeSpan(text) !== want) say(`codeSpan(${j(text)}) is ${j(codeSpan(text))}, want ${j(want)}`);
    if (codeSpan(text, true) !== inCell) say(`codeSpan(${j(text)}, true) is ${j(codeSpan(text, true))}, want ${j(inCell)}`);
  }

  const N = 40000, links = '<a href="https://h.co">x</a>'.repeat(N);
  for (const [what, read, ok] of [
    ['40,000 <tr with no >', () => tableMarkdown(`<table>${'<tr'.repeat(N)}`), (t) => t === null],
    ['40,000 <tr x and no row end', () => tableMarkdown(`<table>${'<tr x'.repeat(N)}>${'y'.repeat(N)}`), (t) => t === null],
    ['40,000 <td x in one row', () => tableMarkdown(`<table><tr>${'<td x'.repeat(N)}</tr>`), (t) => t === null],
    ['40,000 links in one cell', () => tableMarkdown(cell(links)), (t) => t === `| ${'[x](https://h.co)'.repeat(N)} |\n| --- |`],
    ['40,000 bold words in one cell', () => tableMarkdown(cell('y <b>x </b>'.repeat(N))), (t) => t === `| ${'y **x** '.repeat(N).trimEnd()} |\n| --- |`],
    ['40,000 marks closed over one run of spaces', () => tableMarkdown(cell(`${'<b>'.repeat(N)}x${' '.repeat(N)}${'</b>'.repeat(N)}`)),
      (t) => t === `| ${'**'.repeat(N)}x${'**'.repeat(N)} |\n| --- |`],
    ['40,000 marks closed, each before a space', () => tableMarkdown(cell(`<b>x${'</b> '.repeat(N)}`)), (t) => t === `| **x${'**'.repeat(N)} |\n| --- |`],
    ['40,000 links of spaces before a closed mark', () => tableMarkdown(cell('<a href="nope:">  </a><b>x</b></b>'.repeat(N))),
      (t) => t === `| ${Array(N).fill('**x****').join(' ')} |\n| --- |`],
    ['a code span of 200,000 backtick runs', () => codeSpan('`x'.repeat(200000)), (t) => t === `\`\` ${'`x'.repeat(200000)} \`\``],
    ['120,000 rows', () => tableMarkdown(`<table>${'<tr><td>x'.repeat(120000)}</table>`), (t) => t?.split('\n').length === 120001],
  ]) {
    const t = performance.now();
    let got;
    try { got = read(); } catch (e) { got = e; }
    const ms = performance.now() - t;
    if (got instanceof Error) say(`${what} threw ${got.name}: ${got.message}`);
    else if (!ok(got)) say(`${what} is ${short(String(got))}`);
    if (ms > (what === '120,000 rows' ? 3000 : 500)) say(`${what} took ${Math.round(ms)} ms`);
  }
};
