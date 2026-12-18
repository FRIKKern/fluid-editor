// scripts/cases/chrome/file-links-linear.mjs: a published file link's kind (file-links.js) reads a long run of '<a' in
// linear time. Links were found with /(<a\b[^>]*>)([\s\S]*?)(<\/a>)/gi, which read on to the end of the page from each
// '<a' when no > or no '</a>' came after it: 60,000 '<a ' took about 4 s, and time grew with the square of the run.
// Each link is now found in one pass, the first > and the first '</a>' kept until a later '<a' passes them; the links
// read as before.
import { fileLinks } from '../../../app/src/file-links.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`file links linear: ${what}`);
  const pdf = (tag) => `${tag}<span class="fe-file-kind" aria-hidden="true"> PDF</span><span class="fe-sr">, PDF file</span>`;
  const fast = (what, html, want) => {
    const t = performance.now();
    const got = fileLinks(html);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${JSON.stringify(got.slice(0, 200))}…, want ${JSON.stringify(want.slice(0, 200))}…`);
  };
  const n = 60000;
  const link = '<a href="/m.pdf">Menu</a>';

  // Long runs of '<a' with no > or no '</a>' after them: one pass each, nothing changed.
  fast('60,000 <a with no >', '<a '.repeat(n), '<a '.repeat(n));
  fast('60,000 <a> with no </a>', '<a>'.repeat(n), '<a>'.repeat(n));
  fast('60,000 <A x> then </a', `${'<A x>'.repeat(n)}</a`, `${'<A x>'.repeat(n)}</a`);
  fast('60,000 <a> with no </a> after a file link', `${link}${'<a>'.repeat(n)}`, `${pdf('<a href="/m.pdf" download="m.pdf">Menu')}</a>${'<a>'.repeat(n)}`);
  // A run of '<a' with no > ends at the first > after it: the tag of the file link that follows.
  fast('60,000 <a then a file link', `${'<a '.repeat(n)}${link}`, `${'<a '.repeat(n)}${pdf('<a href="/m.pdf" download="m.pdf">Menu')}</a>`);
  // A file name with $` in it is written as it is: a replacement string read each $` as the page before the tag, so the
  // download name grew with the square of the run.
  fast('a file name of 60,000 $`', `<a href="/${'%24%60'.repeat(n)}.pdf">M</a>`, `${pdf(`<a href="/${'%24%60'.repeat(n)}.pdf" download="${'$`'.repeat(n)}.pdf">M`)}</a>`);
  fast('20,000 file links', link.repeat(20000), `${pdf('<a href="/m.pdf" download="m.pdf">Menu')}</a>`.repeat(20000));

  // Short links: the tag ends at its first >, the link at its first '</a>' in any case, and only '<a' then a non-word
  // character opens one.
  for (const [html, want] of [
    ['<a <a href="/m.pdf">Menu</a>', `${pdf('<a <a href="/m.pdf" download="m.pdf">Menu')}</a>`],
    ['<a><a href="/m.pdf">Menu</a>', '<a><a href="/m.pdf">Menu</a>'],
    ['<a href="/m.pdf">Menu</A>x<a href="/n.zip">N</a', `${pdf('<a href="/m.pdf" download="m.pdf">Menu')}</A>x<a href="/n.zip">N</a`],
    ['<A href="https://b.test/r.XLSX#x" aria-label="Report">R</a>', '<A href="https://b.test/r.XLSX#x" aria-label="Report, XLSX file">R<span class="fe-file-kind" aria-hidden="true"> XLSX</span></a>'],
    ['<ab href="/m.pdf">x</a>', '<ab href="/m.pdf">x</a>'],
    ['<a_ href="/m.pdf">x</a>', '<a_ href="/m.pdf">x</a>'],
    ['<a href="/a%24%60b%24%26c%24%27d%241.pdf">M</a>', `${pdf('<a href="/a%24%60b%24%26c%24%27d%241.pdf" download="a$`b$&amp;c$\'d$1.pdf">M')}</a>`],
    ['<a href="/m.pdf">x</a >', '<a href="/m.pdf">x</a >'],
    ['', ''],
    [null, ''],
  ]) {
    const got = fileLinks(html);
    if (got !== want) say(`${JSON.stringify(html)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }

  // Every text of up to 6 pieces from '<', 'a', 'A', '/', '>', a space and 'b', alone, inside a file link, before one
  // and before a file link's own words, finds the links the old regex found.
  const old = (html) => html.replace(/(<a\b[^>]*>)([\s\S]*?)(<\/a>)/gi, (all, open, body, close) => (
    / href="\/m\.pdf"/.test(open) && !/\sclass\s*=/i.test(open) ? `${pdf(`${open.slice(0, -1)} download="m.pdf">${body}`)}${close}` : all));
  const parts = ['<', 'a', 'A', '/', '>', ' ', 'b'];
  let texts = [''];
  for (let len = 1; len <= 6; len++) {
    texts = texts.flatMap((t) => parts.map((p) => t + p));
    for (const t of texts) {
      for (const html of [t, `${t} href="/m.pdf">M</a>`, `<a href="/m.pdf">${t}</A>`, `${t}<a href="/m.pdf">M</a>`]) {
        const got = fileLinks(html), want = old(html);
        if (got !== want) { say(`${JSON.stringify(html)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); return; }
      }
    }
  }
};
