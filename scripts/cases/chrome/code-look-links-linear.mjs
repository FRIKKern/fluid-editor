// scripts/cases/chrome/code-look-links-linear.mjs: a Markdown Code block's colours (code-look.js codeLines) find each
// '[' its ']' in one pass of the paragraph. Each '[' used to read on to the paragraph's end for its ']', so a paragraph
// of many '[' with no ']' took time with the square of its length: 40,000 "![" took about 6 s, 40,000 "[a " 4.5 s and
// 40,000 '[' 1.5 s on each keystroke. Links, images, escapes and nesting colour as before.
import { codeLines } from '../../../app/src/code-look.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`code look links: ${what}`);
  const fast = (what, text, check) => {
    const t = performance.now();
    const got = codeLines(text, 'markdown');
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    check(got);
  };
  const oneLine = (what, n) => (got) => { if (got.length !== 1) say(`${what}: ${got.length} lines, want 1`); else if (got[0].length !== n) say(`${what}: ${got[0].length} characters of HTML, want ${n}`); };
  fast('40,000 [', '['.repeat(40000), oneLine('40,000 [', 40000));
  fast('40,000 ![', '!['.repeat(40000), oneLine('40,000 ![', 80000));
  fast('40,000 [a', '[a '.repeat(40000), oneLine('40,000 [a', 120000));
  fast('40,000 \\[[', '\\[['.repeat(40000), (got) => {
    const marks = got.length === 1 ? got[0].split('<span class="c-str2">\\[</span>').length - 1 : -1;
    if (marks !== 40000) say(`40,000 \\[[: ${marks} escapes marked, want 40000`);
  });
  fast('40,000 [ then one link', `${'['.repeat(40000)}a](u)`, (got) => {
    const want = `${'['.repeat(39999)}<span class="c-link c-meta">[</span><span class="c-link">a</span><span class="c-link c-meta">](</span><span class="c-link c-url">u</span><span class="c-link c-meta">)</span>`;
    if (got.join('|') !== want) say('40,000 [ then one link: only the last [ opens the link');
  });
  fast('20,000 links', '[a](u) '.repeat(20000), (got) => {
    const n = got.join('').split('<span class="c-link c-url">u</span>').length - 1;
    if (n !== 20000) say(`20,000 links: ${n} urls marked, want 20000`);
  });

  // Each as codeLines read it before.
  for (const [text, want] of [
    ["[[a](u)","[<span class=\"c-link c-meta\">[</span><span class=\"c-link\">a</span><span class=\"c-link c-meta\">](</span><span class=\"c-link c-url\">u</span><span class=\"c-link c-meta\">)</span>"],
    ["[a [b](c) d](e)","<span class=\"c-link c-meta\">[</span><span class=\"c-link\">a </span><span class=\"c-link c-link c-meta\">[</span><span class=\"c-link c-link\">b</span><span class=\"c-link c-link c-meta\">](</span><span class=\"c-link c-link c-url\">c</span><span class=\"c-link c-link c-meta\">)</span><span class=\"c-link\"> d</span><span class=\"c-link c-meta\">](</span><span class=\"c-link c-url\">e</span><span class=\"c-link c-meta\">)</span>"],
    ["![alt](x.png \"t\")","<span class=\"c-link c-meta\">![</span><span class=\"c-link\">alt</span><span class=\"c-link c-meta\">](</span><span class=\"c-link c-url\">x.png</span><span class=\"c-link\"> </span><span class=\"c-link c-str\">\"t\"</span><span class=\"c-link c-meta\">)</span>"],
    ["\\[a](b)","<span class=\"c-str2\">\\[</span>a](b)"],
    ["\\\\[a](b)","<span class=\"c-str2\">\\\\</span><span class=\"c-link c-meta\">[</span><span class=\"c-link\">a</span><span class=\"c-link c-meta\">](</span><span class=\"c-link c-url\">b</span><span class=\"c-link c-meta\">)</span>"],
    ["[a\\]b](c)","<span class=\"c-link c-meta\">[</span><span class=\"c-link\">a</span><span class=\"c-link c-str2\">\\]</span><span class=\"c-link\">b</span><span class=\"c-link c-meta\">](</span><span class=\"c-link c-url\">c</span><span class=\"c-link c-meta\">)</span>"],
    ["x [a][ref] y","x <span class=\"c-link c-meta\">[</span><span class=\"c-link\">a</span><span class=\"c-link c-meta\">]</span><span class=\"c-link c-url\">[ref]</span> y"],
    ["[ ](u)","[ ](u)"],
    ["[[a]","[<span class=\"c-link c-meta\">[</span><span class=\"c-link\">a</span><span class=\"c-link c-meta\">]</span>"],
    ["!","!"],
    ["![","!["],
    ["a ![b","a ![b"],
    ["[a`]`](u)","<span class=\"c-link c-meta\">[</span><span class=\"c-link\">a`</span><span class=\"c-link c-meta\">]</span>`](u)"],
    ["[a](u) [b","<span class=\"c-link c-meta\">[</span><span class=\"c-link\">a</span><span class=\"c-link c-meta\">](</span><span class=\"c-link c-url\">u</span><span class=\"c-link c-meta\">)</span> [b"],
    ["*[a*](u)","*<span class=\"c-link c-meta\">[</span><span class=\"c-link\">a*</span><span class=\"c-link c-meta\">](</span><span class=\"c-link c-url\">u</span><span class=\"c-link c-meta\">)</span>"],
    ["[a\n\nb](c)","[a||b](c)"],
  ]) {
    const got = codeLines(text, 'markdown').join('|');
    if (got !== want) say(`${JSON.stringify(text)}: ${got}, not ${want}`);
  }
};
