// scripts/cases/chrome/export-fonts-linear.mjs: Export HTML's font step (export-fonts.js) reads a long page or stylesheet
// in linear time. The font-service link pattern tried every <link again up to the tag's first >, latinRules read on to the
// end from every @font-face { with no } after it, a rule's url( addresses were each read again to the end when no ) closed
// them, each rule's files were put in by searching the whole rule again, and the styles left out were found with
// includes over the kept list. Each timed case below took 5 to 11 s before (40,000 <link with no >, 1,000 <link
// rel="stylesheet" with no >, 30,000 @font-face { with no }, a rule of 20,000 open url(, a rule naming 20,000 files, 40,000
// rules with half left out), and so did a rule whose one address names url(data: beside 20,000 others, which was
// still put in copy by copy. Every text reads as before, odd cases included.
import { fontLinks, latinRules, embedFonts } from '../../../app/src/export-fonts.js';

const G = 'https://fonts.googleapis.com/';
const j = (v) => JSON.stringify(v);
const short = (s) => j(s.length > 60 ? `${s.slice(0, 40)}… (${s.length})` : s);
const tag = (href) => `<link rel="stylesheet" href="${href}">`;

export default async ({ errors }) => {
  const say = (what) => errors.push(`export fonts linear: ${what}`);

  for (const [html, want] of [
    [tag(`${G}css2?family=Poppins:wght@400;700&amp;family=Open+Sans&amp;display=swap`),
      [{ tag: tag(`${G}css2?family=Poppins:wght@400;700&amp;family=Open+Sans&amp;display=swap`), href: `${G}css2?family=Poppins:wght@400;700&family=Open+Sans&display=swap`, families: ['Poppins', 'Open Sans'] }]],
    [`<head><link href="x.css" rel="stylesheet">${tag(`${G}css?family=Lato|Roboto+Mono:400`)}x</head>`,
      [{ tag: tag(`${G}css?family=Lato|Roboto+Mono:400`), href: `${G}css?family=Lato|Roboto+Mono:400`, families: ['Lato', 'Roboto Mono'] }]],
    [`<linkx rel="stylesheet" href="${G}a"><link xrel="stylesheet" href="${G}b"><link rel="stylesheet" xhref="${G}c">`, []],
    [`<link href="${G}before" rel="stylesheet">`, []], // href before rel
    [`<link rel="stylesheet" href="${G}one" href="${G}two" href="http://x">`, // the last font-service href
      [{ tag: `<link rel="stylesheet" href="${G}one" href="${G}two" href="http://x">`, href: `${G}two`, families: [] }]],
    [`${tag(`${G}a>b`)}tail`, [{ tag: tag(`${G}a>b`), href: `${G}a>b`, families: [] }]], // a > inside the address
    [`<link rel="stylesheet" href="${G}open`, []],
    [`<link rel="stylesheet" rel="stylesheet" href="${G}r2"><link<link rel="stylesheet" href="${G}nest">`,
      [{ tag: `<link rel="stylesheet" rel="stylesheet" href="${G}r2">`, href: `${G}r2`, families: [] },
        { tag: `<link<link rel="stylesheet" href="${G}nest">`, href: `${G}nest`, families: [] }]],
    [`${'<link '.repeat(50)}${tag(`${G}css2?family=A`)}`, [{ tag: `${'<link '.repeat(50)}${tag(`${G}css2?family=A`)}`, href: `${G}css2?family=A`, families: ['A'] }]],
  ]) {
    const got = fontLinks(html);
    if (j(got) !== j(want)) say(`fontLinks(${short(html)}) is ${j(got).slice(0, 200)}`);
  }

  for (const [css, want] of [
    ["/* cyrillic */\n@font-face { font-family: 'A'; src: url(https://x/c.woff2); }\n/* latin */\n@font-face { font-family: 'A'; src: url(https://x/l.woff2); }",
      ["@font-face { font-family: 'A'; src: url(https://x/l.woff2); }"]],
    ["@font-face { font-family: 'B'; } @font-face{font-family:'C'}", ["@font-face { font-family: 'B'; }", "@font-face{font-family:'C'}"]],
    ['/* latin */ @font-face { a: 1 } @font-face { never closed', ['@font-face { a: 1 }']],
    ['/* latin-ext */@font-face{}/* latin */  @font-face  {b}', ['@font-face  {b}']],
    ['@font-face { x', []], ['', []],
  ]) {
    const got = latinRules(css);
    if (j(got) !== j(want)) say(`latinRules(${short(css)}) is ${j(got).slice(0, 200)}`);
  }

  // A file's bytes are its own address, so each data: address says which file went where.
  const css2 = `${G}css2?family=A`;
  const serve = (rules) => async (u) => (u.startsWith(G)
    ? { ok: true, text: async () => rules }
    : { ok: true, arrayBuffer: async () => new TextEncoder().encode(u).buffer, headers: { get: () => '1' } });
  const style = (css) => `<style data-fe-fonts>\n${css}\n</style>`;
  for (const [rule, want] of [
    ["@font-face { font-family: 'A'; src: url(https://f/a.woff2) format('woff2'), url( \"https://f/b.ttf?v=1\" ), url('http://f/c.otf'); }",
      "@font-face { font-family: 'A'; src: url(data:font/woff2;base64,aHR0cHM6Ly9mL2Eud29mZjI=) format('woff2'), url(data:font/ttf;base64,aHR0cHM6Ly9mL2IudHRmP3Y9MQ==), url(data:font/otf;base64,aHR0cDovL2YvYy5vdGY=); }"],
    ["@font-face { font-family: 'A'; src: url(https://f/a.woff) url(https://f/a.woff); }",
      "@font-face { font-family: 'A'; src: url(data:font/woff;base64,aHR0cHM6Ly9mL2Eud29mZg==) url(data:font/woff;base64,aHR0cHM6Ly9mL2Eud29mZg==); }"],
    ["@font-face { font-family: 'A'; src: url(https://open url(https://f/x.woff2) url(ftp://no) url(https://f/y\" ); }",
      "@font-face { font-family: 'A'; src: url(https://open url(data:font/woff2;base64,aHR0cHM6Ly9mL3gud29mZjI=) url(ftp://no) url(data:font/woff2;base64,aHR0cHM6Ly9mL3k=); }"],
    // An address naming url(data: is put in copy by copy, as before: the second file lands on the first copy of its text,
    // which putting in the first file made.
    ["@font-face { font-family: 'A'; src: url(https://Zurl( https://a) x url(https://Zurl(data:font/woff2;base64,aHR0cHM6Ly9h); }",
      "@font-face { font-family: 'A'; src: url(data:font/woff2;base64,aHR0cHM6Ly9adXJsKGRhdGE6Zm9udC93b2ZmMjtiYXNlNjQsYUhSMGNITTZMeTlo) x url(https://Zurl(data:font/woff2;base64,aHR0cHM6Ly9h); }"],
    // A third copy of that whole lands on the second's own place, and the third stays a link.
    ["@font-face { font-family: 'A'; src: url(https://Zurl( https://a) url(https://Zurl(data:font/woff2;base64,aHR0cHM6Ly9h) url(https://Zurl(data:font/woff2;base64,aHR0cHM6Ly9h); }",
      "@font-face { font-family: 'A'; src: url(data:font/woff2;base64,aHR0cHM6Ly9adXJsKGRhdGE6Zm9udC93b2ZmMjtiYXNlNjQsYUhSMGNITTZMeTlo) url(data:font/woff2;base64,aHR0cHM6Ly9adXJsKGRhdGE6Zm9udC93b2ZmMjtiYXNlNjQsYUhSMGNITTZMeTlo) url(https://Zurl(data:font/woff2;base64,aHR0cHM6Ly9h); }"],
    // The same with a quote after url( : the copy starts at that url(.
    ["@font-face { font-family: 'A'; src: url( 'https://Qurl( https://a) . url( 'https://Qurl(data:font/woff2;base64,aHR0cHM6Ly9h); }",
      "@font-face { font-family: 'A'; src: url(data:font/woff2;base64,aHR0cHM6Ly9RdXJsKGRhdGE6Zm9udC93b2ZmMjtiYXNlNjQsYUhSMGNITTZMeTlo) . url( 'https://Qurl(data:font/woff2;base64,aHR0cHM6Ly9h); }"],
    // A whole that is another's tail, and a url(data: no file is: each goes in its own place.
    ["@font-face { font-family: 'A'; src: url(https://x/url(https://b) url(https://b) url(https://a/url(data:x); }",
      "@font-face { font-family: 'A'; src: url(data:font/woff2;base64,aHR0cHM6Ly94L3VybChodHRwczovL2I=) url(data:font/woff2;base64,aHR0cHM6Ly9i) url(data:font/woff2;base64,aHR0cHM6Ly9hL3VybChkYXRhOng=); }"],
  ]) {
    const got = (await embedFonts(tag(css2), serve(rule))).html;
    if (got !== style(want)) say(`embedFonts of ${short(rule)} is ${j(got).slice(0, 200)}`);
  }
  // The styles left out are still counted, each once.
  const two = "@font-face { font-family: 'A'; font-weight: 400; src: url(https://f/4.woff2); } @font-face { font-family: 'A'; font-weight: 900; src: url(https://f/9.woff2); }";
  const both = await embedFonts(`<style>p{font-family:A;font-weight:400}</style>${tag(css2)}`, serve(two));
  if (j([both.kept, both.all, both.saved]) !== j([1, 2, 1])) say(`embedFonts kept, all, saved are ${j([both.kept, both.all, both.saved])}, want [1,2,1]`);

  const N = 20000;
  const many = Array.from({ length: 2 * N }, (_, i) => `@font-face { font-family: 'A'; font-weight: ${i % 2 ? 400 : 900}; src: url(https://f/${i}.woff2); }`).join('\n');
  for (const [what, read, want] of [
    ['fontLinks of 40,000 <link with no >', () => fontLinks('<link '.repeat(2 * N)).length, 0],
    ['fontLinks of 1,000 <link rel="stylesheet" with no >', () => fontLinks('<link rel="stylesheet" '.repeat(1000)).length, 0],
    ['latinRules of 30,000 @font-face { with no }', () => latinRules('@font-face{'.repeat(30000)).length, 0],
    ['embedFonts of a rule with 20,000 open url(', async () => (await embedFonts(tag(css2), serve(`@font-face { font-family: 'A'; src: ${'url(https://a'.repeat(N)} }`))).kept, 1],
    ['embedFonts of a rule naming 20,000 files', async () => (await embedFonts(tag(css2), serve(`@font-face { font-family: 'A'; src: ${'url(https://a) '.repeat(N)} }`))).html.split('base64,').length, N + 1],
    ['embedFonts of a rule naming url(https://a/url(data:x) and 20,000 files', async () => (await embedFonts(tag(css2), serve(`@font-face { font-family: 'A'; src: url(https://a/url(data:x) ${'url(https://a) '.repeat(N)} }`))).html.split('base64,').length, N + 2],
    ['embedFonts of 40,000 rules with half left out', async () => {
      const r = await embedFonts(`<style>p{font-family:A;font-weight:400}</style>${tag(css2)}`, serve(many));
      return [r.kept, r.all, r.saved];
    }, [N, 2 * N, N]],
  ]) {
    const t = performance.now();
    const got = await read();
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`${what} is ${j(got)}, want ${j(want)}`);
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
  }
};
