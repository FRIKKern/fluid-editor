// scripts/cases/chrome/email-guard-linear.mjs: the published page's email guard (email-guard.js) reads a long page in
// linear time. Tags were split off with /(<[^>]*>)/, which scanned to the end of the text from every < with no > after
// it, and the parts kept as typed were found with /<(pre|code|…)\b[\s\S]*?<\/\1\s*>/gi, which scanned to the end from
// every <pre (or <code, <script…) never closed. A Code block's container counted its divs with /<(\/?)div\b[^>]*>/gi,
// which scanned to the end from every <div with no > after it. 100,000 < took about 8 s, 25,000 unclosed <pre about 3 s,
// a container and 25,000 <div about 3 s. Every page is guarded as before: an address in the text, a mailto: link, pre
// and code kept, an unclosed one not kept, a Code block's container kept to the </div> that closes it, or to the end.
import { guardEmails } from '../../../app/src/email-guard.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`email guard linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);

  // a@b.co as the page writes it with scripts off, and its mailto: link's reversed address.
  const AB = '<span data-fe-mail-text="33-2r-1a-2q-1s-2p">&#97;<span> [at] </span>&#98;<span> [dot] </span>&#99;&#111;</span>';
  const HREF = 'href="#" data-fe-mail="33-2r-1a-2q-1s-2p-1m-33-38-30-2x-2p-31"';
  const BOX = '<div class="sqs-code-container">';
  for (const [html, want] of [
    ['', ''],
    ['a@b.co', AB],
    ['< a@b.co', `< ${AB}`],
    ['a@b.co >', `${AB} >`],
    ['<<b>a@b.co', `<<b>${AB}`],
    ['a < b <i>x</i> a@b.co', `a < b <i>x</i> ${AB}`],
    ['<i title="a@b.co">a@b.co</i>', `<i title="a@b.co">${AB}</i>`],
    ['<a href="mailto:a@b.co">a@b.co</a>', `<a ${HREF}>${AB}</a>`],
    ['<pre>a@b.co</pre> a@b.co', `<pre>a@b.co</pre> ${AB}`],
    ['<PRE >a@b.co</pre\n> a@b.co', `<PRE >a@b.co</pre\n> ${AB}`],
    ['<pre>a@b.co a@b.co', `<pre>${AB} ${AB}`],
    ['<PRE>a@b.co <pre>a@b.co</pre> a@b.co', `<PRE>a@b.co <pre>a@b.co</pre> ${AB}`],
    ['<pre>a@b.co</pre a@b.co', `<pre>${AB}</pre ${AB}`],
    ['<code><pre>a@b.co</code> a@b.co</pre>', `<code><pre>a@b.co</code> ${AB}</pre>`],
    ['<pre><pre>a@b.co</pre> a@b.co</pre>', `<pre><pre>a@b.co</pre> ${AB}</pre>`],
    ['<script>x</style> a@b.co <style>a@b.co</style>', `<script>x</style> ${AB} <style>a@b.co</style>`],
    ['<prex>a@b.co</prex>', `<prex>${AB}</prex>`],
    ['<title>a@b.co</TITLE> <textarea>a@b.co</textarea>', '<title>a@b.co</TITLE> <textarea>a@b.co</textarea>'],
    ['<div class="sqs-code-container"><div>a@b.co</div></div> a@b.co', `<div class="sqs-code-container"><div>a@b.co</div></div> ${AB}`],
    [`${BOX}<DIV >a@b.co</div ></DIV> a@b.co`, `${BOX}<DIV >a@b.co</div ></DIV> ${AB}`],
    [`${BOX}<divx>a@b.co</divx></div> a@b.co`, `${BOX}<divx>a@b.co</divx></div> ${AB}`],
    [`${BOX}<div <div>a@b.co</div> a@b.co</div> a@b.co`, `${BOX}<div <div>a@b.co</div> a@b.co</div> ${AB}`],
    [`${BOX}<div\n>a@b.co</div\n></div\n> a@b.co`, `${BOX}<div\n>a@b.co</div\n></div\n> ${AB}`],
    [`${BOX}a@b.co<div a@b.co`, `${BOX}a@b.co<div a@b.co`],
    [`${BOX}</div a@b.co`, `${BOX}</div a@b.co`],
    [`${BOX}<div>a@b.co</div> a@b.co`, `${BOX}<div>a@b.co</div> a@b.co`],
    [`a@b.co ${BOX}<div></div></div>${BOX}a@b.co</div> a@b.co`, `${AB} ${BOX}<div></div></div>${BOX}a@b.co</div> ${AB}`],
  ]) {
    const got = guardEmails(html);
    if (got !== want) say(`guardEmails(${short(html)}) is ${short(got)}, want ${short(want)}`);
  }

  const N = 100000, M = N / 4;
  for (const [what, html, want] of [
    ['100,000 < and an address', `${'<'.repeat(N)} a@b.co`, `${'<'.repeat(N)} ${AB}`],
    ['100,000 < before a tag', `${'<'.repeat(N)}b> a@b.co`, `${'<'.repeat(N)}b> ${AB}`],
    ['25,000 unclosed <pre and an address', `${'<pre'.repeat(M)} a@b.co`, `${'<pre'.repeat(M)} ${AB}`],
    ['25,000 unclosed <PRE> and a closed <code>', `${'<PRE>'.repeat(M)}a@b.co <code>a@b.co</code> a@b.co`, `${'<PRE>'.repeat(M)}${AB} <code>a@b.co</code> ${AB}`],
    ['25,000 unclosed <code> and <script', `${'<code><script'.repeat(M / 2)} a@b.co`, `${'<code><script'.repeat(M / 2)} ${AB}`],
    ['25,000 kept <pre>', `${'<pre>a@b.co</pre>'.repeat(M)} a@b.co`, `${'<pre>a@b.co</pre>'.repeat(M)} ${AB}`],
    ['a Code block container and 25,000 <div', `a@b.co ${BOX}${'<div'.repeat(M)}`, `${AB} ${BOX}${'<div'.repeat(M)}`],
    ['a Code block container and 25,000 </DIV', `a@b.co ${BOX}${'</DIV'.repeat(M)}`, `${AB} ${BOX}${'</DIV'.repeat(M)}`],
    ['25,000 closed Code block containers', `${`${BOX}<div>a@b.co</div></div>`.repeat(M)} a@b.co`, `${`${BOX}<div>a@b.co</div></div>`.repeat(M)} ${AB}`],
  ]) {
    const t = performance.now();
    const got = guardEmails(html);
    const ms = performance.now() - t;
    if (got !== want) say(`guardEmails of ${what} is ${short(got)}, want ${short(want)}`);
    if (ms > 250) say(`guardEmails of ${what} took ${Math.round(ms)} ms`);
  }
};
