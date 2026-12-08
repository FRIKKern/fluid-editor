// scripts/cases/search/html-drop.mjs: a dropped .html file's article for a Text block (html-drop.js; ours, not read).
import { isHtmlFile, htmlFileBody } from '../../../app/src/html-drop.js';

function regexWork(source) {
  const regexTest = RegExp.prototype.test;
  let work = 0, html;
  try {
    RegExp.prototype.test = function (value) {
      work++;
      return regexTest.call(this, value);
    };
    html = htmlFileBody(null, source);
  } finally {
    RegExp.prototype.test = regexTest;
  }
  return { html, work };
}

export default ({ query }) => {
  const page = '<html><head><title>T</title><script>x()</script></head><body><nav>Menu</nav><main><h2>Hi</h2><p onclick="x()">One <b>two</b></p></main></body></html>';
  const got = htmlFileBody(null, page);
  const say = (what) => `htmlFileBody: ${what}, got ${JSON.stringify(got)}`;
  query(/<h2>Hi<\/h2>/.test(got), say("holds the h2's words"));
  query(/<(b|strong)>two<\/\1>/.test(got), say("holds 'two' bold"));
  for (const no of ['Menu', '<script', 'onclick', 'T']) query(!got.includes(no), say(`holds no ${JSON.stringify(no)}`));
  const art = htmlFileBody(null, '<body><header>Site</header><article><p>Story</p></article><footer>Foot</footer></body>');
  query(art === '<p>Story</p>', `htmlFileBody: an article without a main is taken, got ${JSON.stringify(art)}`);
  const body = htmlFileBody(null, '<body><p>A</p><form><input name="q"><label>Find</label></form><style>p{}</style><iframe src="x">f</iframe></body>');
  query(body === '<p>A</p>', `htmlFileBody: forms, styles and frames left out, got ${JSON.stringify(body)}`);
  const quoted = htmlFileBody(null, '<body><main title="1 > 0"><p title="A > B" onclick="">Story</p></main></body>');
  query(quoted === '<p title="A > B">Story</p>', 'htmlFileBody: a quoted greater-than sign stays inside its attribute');
  const oddQuote = htmlFileBody(null, '<main><p data-x=1" onclick="">Story</p></main>');
  query(oddQuote === '<p data-x=1">Story</p>', 'htmlFileBody: a quote inside an unquoted value does not hide the next attribute');
  const openQuote = htmlFileBody(null, "<main><p title = 'unfinished>Story</p></main>");
  query(openQuote === '<p title = &#39;unfinished>Story</p>', 'htmlFileBody: an unclosed quoted value recovers at the tag end');
  for (const tag of ['script', 'iframe', 'form', 'svg', 'template', 'title']) {
    const html = htmlFileBody(null, `<main><${tag} title="test" data-x=1">Dropped text</${tag} data-x=1'><p>Story</p></main>`);
    query(html === '<p>Story</p>', `htmlFileBody: stray quotes in ${tag} tags do not keep their contents`);
  }
  for (const tag of ['textarea', 'title', 'script', 'style', 'iframe', 'xmp', 'noembed', 'noframes', 'noscript']) {
    const html = htmlFileBody(null, `<main><${tag}>Dropped text</${tag} a=1<2><p>Story</p></main>`);
    query(html === '<p>Story</p>', `htmlFileBody: a less-than sign in the ${tag} closing tag leaves following text`);
  }
  const rawEndName = htmlFileBody(null, '<style>p{}</style a<b><p>Story</p>');
  query(rawEndName === '<p>Story</p>', 'htmlFileBody: a less-than sign in a raw closing attribute name leaves following text');
  const fragment = '</style a<b';
  for (const [suffix, description] of [['', 'without a greater-than sign'], [' x=">"', 'with a quoted greater-than sign']]) {
    const small = regexWork(`<style>${fragment.repeat(100)}${suffix}`);
    const large = regexWork(`<style>${fragment.repeat(200)}${suffix}`);
    // The tag matcher consumes the first closing name, so that fragment takes fewer attribute checks.
    query(small.html === '' && large.html === '' && small.work > 0 && large.work <= 2 * small.work + fragment.length,
      `htmlFileBody: doubling unterminated raw closing tags ${description} leaves empty HTML with linear regex work (${small.work} to ${large.work})`);
  }
  for (const [unmatched, suffix = ''] of [
    ...['style', 'script', 'textarea', 'title'].map((tag) => [`</${tag} a<b`]),
    ['</style/a=<b'],
    ['</style a="> <b"'],
    [fragment, " x='>'"],
  ]) {
    const samples = [100, 200, 400].map((count) => {
      const source = unmatched.repeat(count) + suffix;
      const { html, work } = regexWork(source);
      return { preserved: html === source, work };
    });
    const [small, medium, large] = samples.map(({ work }) => work);
    // Compare the added work for 100 and 200 more fragments so the fixed scan cost cancels out.
    query(samples.every(({ preserved }) => preserved) && small > 0 && medium > small
      && large - medium <= 2 * (medium - small) + unmatched.length,
      `htmlFileBody: unmatched ${JSON.stringify(unmatched)} with suffix ${JSON.stringify(suffix)} stays intact with linear regex work (${small}, ${medium}, ${large})`);
  }
  const laterRawClose = htmlFileBody(null, '</style a="</style><main><p>Story</p></main>"');
  query(laterRawClose === '<p>Story</p>', 'htmlFileBody: real tags after a failed raw closing candidate still parse');
  const malformedOpen = htmlFileBody(null, '<main><iframe a=1<2>Dropped text</iframe><p a=1<2 onclick="">Story</p></main>');
  query(malformedOpen === '<p a=1<2>Story</p>', 'htmlFileBody: a less-than sign in an unquoted value does not hide the tag or its event attributes');
  const openRawQuote = htmlFileBody(null, '<main><iframe title="unfinished>Dropped text</iframe><p>Story</p></main>');
  query(openRawQuote === '<p>Story</p>', 'htmlFileBody: an unclosed quoted value does not keep iframe text');
  for (const [source, want] of [
    ['<p on onclick=""load="">Story</p>', '<p on load="">Story</p>'],
    ['<img src=x on onclick=""error=""><p>Story</p>', '<img src=x on error=""><p>Story</p>'],
    ['<p onclick=""class="x">Story</p>', '<p class="x">Story</p>'],
  ]) {
    query(htmlFileBody(null, `<main>${source}</main>`) === want, `htmlFileBody: removing an event attribute keeps ${want} separated`);
  }
  for (const gap of ['<!---->', '<embed>', '<form>Discard this</form>']) {
    const html = htmlFileBody(null, `<main><scr${gap}ipt>Dropped text</scr${gap}ipt><p>Story</p></main>`);
    query(html === '<p>Story</p>', `htmlFileBody: removing ${gap} cannot leave a rejoined script tag`);
  }
  const splitAttr = htmlFileBody(null, '<main><img src=x on<!---->error=""><p>Story</p></main>');
  query(splitAttr === '<img src=x><p>Story</p>', 'htmlFileBody: an event attribute formed by comment removal is stripped');
  const layeredComment = (layers) => '<!-'.repeat(layers - 1) + '<!---->' + '--->'.repeat(layers - 1);
  for (const [layers, want] of [[4, '<p>Story</p>'], [5, '']]) {
    const html = htmlFileBody(null, `<main>${layeredComment(layers)}<p>Story</p></main>`);
    query(html === want, `htmlFileBody: ${layers} layers of comments leave ${JSON.stringify(want)}`);
  }
  for (const foreign of ['svg', 'math']) {
    for (const rawTag of ['script', 'style']) {
      const html = htmlFileBody(null, `<main><${foreign}><${rawTag}/></${foreign}><p>Story</p></main>`);
      query(html === '<p>Story</p>', `htmlFileBody: a self-closing ${rawTag} inside ${foreign} leaves following text`);
    }
  }
  for (const [foreign, contents] of [
    ['svg', '<text><![CDATA[<style> is text]]></text>'],
    ['svg', '<style><![CDATA[</style></svg><p>Discarded</p>]]></style>'],
    ['math', '<![CDATA[</math><style> is text]]>'],
  ]) {
    const html = htmlFileBody(null, `<${foreign}>${contents}</${foreign}><p>Story</p>`);
    query(html === '<p>Story</p>', `htmlFileBody: CDATA in ${foreign} leaves following text, got ${JSON.stringify(html)}`);
  }
  const htmlScript = htmlFileBody(null, '<main><script/>Dropped text</script><p>Story</p></main>');
  query(htmlScript === '<p>Story</p>', 'htmlFileBody: a slash in an HTML script start tag does not end it');
  const mixedForeign = htmlFileBody(null, '<main><template><svg><math><style/></math><script/></template><svg/><math/><script/>Dropped text</script><p>Story</p></main>');
  query(mixedForeign === '<p>Story</p>', 'htmlFileBody: foreign ancestry follows nested, implicit and self-closing ends');
  const deepForeign = `<form>${'<template>'.repeat(256)}<svg>${'<script/>'.repeat(256)}</form><p>Story</p>`;
  const deep = regexWork(deepForeign);
  query(deep.html === '<p>Story</p>' && deep.work <= deepForeign.length, `htmlFileBody: foreign detection takes at most ${deepForeign.length} regex tests, got ${deep.work}`);
  const nested = htmlFileBody(null, '<main><template><template>Inner</template>Outer</template><p>Story</p></main>');
  query(nested === '<p>Story</p>', 'htmlFileBody: a nested template and its contents are left out');
  const dropWork = (count) => {
    const source = `<object>${'<template>'.repeat(count)}${'</form>'.repeat(count)}</object><p>Story</p>`;
    const { lastIndexOf, pop } = Array.prototype;
    let work = 0, html;
    try {
      Array.prototype.lastIndexOf = function (...args) {
        // These unmatched closes would examine every entry in a stack search.
        if (args[0] === 'form') work += this.length;
        return lastIndexOf.apply(this, args);
      };
      Array.prototype.pop = function () {
        work++;
        return pop.call(this);
      };
      html = htmlFileBody(null, source);
    } finally {
      Array.prototype.lastIndexOf = lastIndexOf;
      Array.prototype.pop = pop;
    }
    return { html, work };
  };
  const small = dropWork(1000), large = dropWork(2000);
  query(small.html === '<p>Story</p>' && large.html === '<p>Story</p>' && small.work >= 1000 && large.work <= 2 * small.work,
    `htmlFileBody: doubling the drop stack and unmatched closes at most doubles stack entries examined (${small.work} to ${large.work})`);
  const articles = htmlFileBody(null, '<body><article><p>First</p></article><nav>Menu</nav><article><p>Second</p></article></body>');
  query(articles === '<p>First</p>\n<p>Second</p>', 'htmlFileBody: separate articles leave out the navigation between them');
  const similar = htmlFileBody(null, '<body><main-menu>Menu</main-menu><article><p>Story</p></article></body>');
  query(similar === '<p>Story</p>', 'htmlFileBody: only a main element takes precedence over an article');
  const raw = htmlFileBody(null, '<main><style>p::after { content: "</style-note>" }</style><p>Story</p></main>');
  query(raw === '<p>Story</p>', 'htmlFileBody: a raw-text closing tag must match the whole tag name');
  const openHead = htmlFileBody(null, '<html><head><title>Page</title><body><p>Story</p></body></html>');
  query(openHead === '<p>Story</p>', 'htmlFileBody: the body may follow an implicit head close');
  const strayHead = htmlFileBody(null, '<head><body><form></head><p>Discarded</p></form><p>Story</p></body>');
  query(strayHead === '<p>Story</p>', 'htmlFileBody: a stray head close after an implicit close leaves a form dropped');
  query(htmlFileBody(null, '<html><head><title>Only</title></head><body> </body></html>') === '', 'htmlFileBody: a page with no words is empty');
  query(isHtmlFile({ name: 'page.HTM' }) === true, "isHtmlFile({ name: 'page.HTM' }) is true");
  query(isHtmlFile({ name: 'a.txt' }) === false, "isHtmlFile({ name: 'a.txt' }) is false");
};
