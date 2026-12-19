// scripts/cases/chrome/link-used-linear.mjs: the link editor's 'Used on this site' group (link-used.js) reads rich text
// with many unclosed <a in linear time. Its one <a href> pattern walked from every <a to the tag's end, so 40,000 '<a '
// without a '>' took about 2.5 s, and time grew with the square of the length. Each point of the walk now leads to its
// first href once; the group reads as before.
import { usedLinks, USED_GROUP } from '../../../app/src/link-used.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`link used linear: ${what}`);
  const group = (...rows) => JSON.stringify({ name: USED_GROUP, pages: rows.map(([href, n]) => ({ label: href, href, note: `${n} ${n === 1 ? 'link' : 'links'}` })) });
  const fast = (what, pages, want, exclude) => {
    const t = performance.now();
    const got = JSON.stringify(usedLinks(pages, exclude));
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${got}, want ${want}`);
  };
  const open = '<a '.repeat(40000);
  const link = '<a href="https://example.com/">x</a>';

  // Long runs of <a that never reach an href: one walk.
  fast('40,000 open <a', [{ body: open }], group());
  fast('40,000 open <A then a link', [{ body: `${open.toUpperCase()}>${link}` }], group(['https://example.com/', 1]));
  fast('40,000 <a title then a link', [{ body: `${'<a title=t '.repeat(40000)}>${link}` }], group(['https://example.com/', 1]));
  fast('40,000 open <a with a quote, then links', [{ body: `${'<a x="<a" '.repeat(20000)}>${link}${link}` }], group(['https://example.com/', 2]));
  fast('40,000 open <a, the last link excluded', [{ body: `${open}>${link}<a href='mailto:a@example.com'>` }], group(['mailto:a@example.com', 1]), 'https://example.com/');

  // Short texts read as the old pattern did: quotes, case, spacing, entities, links inside other tags' quotes.
  for (const [body, want] of [
    ['<a href="https://a.example/">a</a>', group(['https://a.example/', 1])],
    ["<a HREF = 'tel:123'>", group(['tel:123', 1])],
    ["<A href='tel:123'>", group()],
    ['<a\nhref=mailto:x@example.com>', group(['mailto:x@example.com', 1])],
    ['<a title="x > y" href="https://b.example/?a=1&amp;b=2">', group(['https://b.example/?a=1&b=2', 1])],
    ['<a title="<a href=https://c.example/>" href="https://d.example/">', group(['https://d.example/', 1])],
    ['<a title="x <a href=https://c.example/>', group(['https://c.example/', 1])],
    ['<abbr href="https://e.example/">', group()],
    ['<a href="https://e.example/', group()],
    ['<ahref="https://e.example/">', group()],
    ['<a data-href="https://e.example/">', group()],
    ['<a href="https://f.example/"><a href="https://f.example/"><a href=https://g.example/>', group(['https://f.example/', 2], ['https://g.example/', 1])],
    ['<a href="javascript:alert(1)">', group()],
  ]) {
    const got = JSON.stringify(usedLinks([{ body }]));
    if (got !== want) say(`${JSON.stringify(body)}: got ${got}, want ${want}`);
  }
};
