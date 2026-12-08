import { printHrefs } from '../../../app/src/print-clean.js';
import { contentsEntries, contentsHtml } from '../../../app/src/print-contents.js';
import { printSiteHtml } from '../../../app/src/print-site.js';
import { decodeHtmlAttribute } from '../../../app/src/html-attribute-entities.js';
import { htmlTags } from '../../../app/src/html-tags.js';

export default ({ query }) => {
  const print = (tag) => printHrefs(`${tag}Link</a>`);
  query(print('<a title="Compare > sizes" href="https://example.test/menu?x=1&amp;y=2">')
    .includes('data-print-href="example.test/menu?x=1&amp;y=2"'), 'Print links: a greater-than sign in a quoted title leaves the href readable');
  query(!print('<a title="See href=\'https://example.test\'" href="/about">').includes('data-print-href'),
    'Print links: an href written inside a title is ignored');
  query(!print('<a class="not-sqs-block-button-element" href="https://example.test">').includes('data-print-href'),
    'Print links: only the exact Button class qualifies');
  query(print('<a href="https://example.test" title="See data-print-href=note">').includes('data-print-href="example.test"'),
    'Print links: a title cannot stand in for the print attribute');
  for (const [tag, label] of [
    ['<a title="Menu"href="https&#58//example.test/menu.pdf">', 'example.test/menu.pdf'],
    ['<a href="https&colon;&sol;&sol;example.test/menu?x=&#x80&amp;y=2">', 'example.test/menu?x=€&amp;y=2'],
    ['<a class="other&Tab;sqs-block-button-element" href="https://example.test/?amp=&amp=x&copy/">', 'example.test/?amp=&amp;amp=x©'],
    ['<a href=https&#x3a//example.test/menu/>', 'example.test/menu'],
  ]) {
    const marked = print(tag);
    query(marked === tag.slice(0, -1) + ` data-print-href="${label}">Link</a>`,
      `Print links: ${tag} labels the decoded href and preserves the source attribute`);
  }
  for (const [href, label] of [['a&#13;!', 'a&#13;!'], ['a&#xD;&#10;!', 'a&#13;\n!'], ['a\r\n!', 'a\n!']]) {
    const tag = `<a href="https://example.test/${href}">`;
    query(print(tag) === tag.slice(0, -1) + ` data-print-href="example.test/${label}">Link</a>`,
      `Print links: ${JSON.stringify(href)} keeps reference-produced carriage returns across parsing`);
  }
  const comment = '<!-- <a href="https://example.test">Old link</a> -->';
  query(printHrefs(comment) === comment, 'Print links: commented-out links stay untouched');
  const link = '<a href="https://example.test/one&#10;two">Example</a>';
  const earlyCommentEnds = ['<!-->', '<!--->', '<!--x--!>'];
  for (const raw of earlyCommentEnds) {
    query(printHrefs(raw + link) === raw + printHrefs(link), `Print links: ${raw} leaves the following link readable`);
  }
  const printLink = printHrefs(link);
  for (const bogus of [`<?x ${link}`, `<!x "${link}`]) {
    query(printHrefs(bogus + link) === bogus + printLink,
      `Print links: ${bogus.slice(0, 2)} hides the first link and ends at the first greater-than sign`);
  }
  for (const raw of [`<style></style data-q='> ${link}'>`, `<textarea></TEXTAREA data-q="> ${link.replaceAll('"', "'")}">`]) {
    query(printHrefs(raw + link) === raw + printLink,
      `Print links: ${raw.slice(0, raw.indexOf('>') + 1)} closing-tag attributes can contain markup`);
  }
  const unquoted = "<style></style data-q=text'>";
  query(printHrefs(unquoted + link) === unquoted + printLink,
    'Print links: a quote in an unquoted raw-text closing attribute does not hide the following link');
  const inert = `<script>const markup = '${link}';</script><style>.example { content: '${link}' }</style>`
    + `<textarea>${link}</textarea><template><template></template>${link}</template>`;
  query(printHrefs(inert + link) === inert + printHrefs(link) && printHrefs(link) !== link,
    'Print links: scripts, styles, textareas and nested templates are untouched, and the next link is rewritten');
  const escapedLink = "<a href='https://example.test'>";
  for (const [script, state] of [
    [`<script>const a = "<!--<script></script>${escapedLink}";</script>`, 'an inner closing tag returns double-escaped data to escaped data'],
    [`<script><!--<SCRIPT/</sCrIpT\t<script>${escapedLink}--> </script>`, 'mixed-case names and slash or space delimiters switch escape states'],
    ['<script><!--><script></script>', 'an immediate comment end returns to script data'],
    ['<script><!--<script>--><script></script>', 'a comment end in double-escaped data returns to script data'],
    ['<script><!--<scriptx></script>', 'a longer name never enters double-escaped data'],
  ]) {
    query(printHrefs(script + link) === script + printLink, `Print links: ${state}`);
  }
  const htmlRaw = `<style/>${link}</style><script/>${link}</script>`;
  query(printHrefs(htmlRaw + link) === htmlRaw + printHrefs(link),
    'Print links: slash syntax leaves HTML style and script bodies open until their closing tags');
  const foreign = `<svg><![CDATA[</svg>${link}]]><script><![CDATA[</script></svg>${link}]]></script><script/></svg>`
    + '<math><mrow><style type=text/css/ /><script/></mrow></math>';
  query(printHrefs(foreign + link) === foreign + printHrefs(link),
    'Print links: SVG CDATA stays inert and self-closing SVG and MathML tags leave the next link readable');
  const cdata = '<![CDATA[><a href=https://example.test>]]>';
  const repro = `<svg><desc>${cdata}`;
  query(printHrefs(repro) === repro, 'Print links: the literal link in SVG desc CDATA stays untouched');
  for (const [open, close] of [
    ['<svg><title>', '</title></svg>'],
    ['<svg><desc>', '</desc></svg>'],
    ['<svg><foreignObject>', '</foreignObject></svg>'],
    ['<math><mtext>', '</mtext></math>'],
    ['<math><annotation-xml encoding="text/html">', '</annotation-xml></math>'],
    ['<math><annotation-xml encoding="Application&sol;XHTML+XML">', '</annotation-xml></math>'],
  ]) {
    const literal = cdata.replace(']]>', `${close}]]>`);
    query(printHrefs(open + link + literal + link + close) === open + printLink + literal + printLink + close,
      `Print links: ${open} preserves CDATA and annotates links on both sides`);
  }
  for (const [root, point] of [
    ...['desc', 'title', 'foreignObject'].map((name) => ['svg', name]),
    ...['mi', 'mo', 'mn', 'ms', 'mtext'].map((name) => ['math', name]),
    ['math', 'annotation-xml'],
  ]) {
    const attrs = point === 'annotation-xml' ? ' encoding="text/html"' : '';
    const open = `<${root}><${point}${attrs}>`, close = `</${point}></${root}>`;
    for (const name of ['html', 'head', 'body', 'frame', 'frameset', 'tr', 'basefont', 'bgsound', 'image', 'keygen']) {
      const literal = `<${name}>${cdata}`;
      query(printHrefs(open + literal + link + close + link) === open + literal + printLink + close + printLink,
        `Print links: <${name}> in ${point} leaves CDATA untouched and following links printable`);
    }
    const htmlChild = (a) => `${open}<div><body><![CDATA[>${a}]]></div>${cdata}${a}${close}`;
    query(printHrefs(htmlChild(link)) === htmlChild(printLink),
      `Print links: a real HTML child in ${point} still changes CDATA parsing until it closes`);
  }
  for (const [open, close] of [
    ...['desc', 'title', 'foreignObject'].map((name) => [`<svg><${name}>`, `</${name}></svg>`]),
    ...['mi', 'mo', 'mn', 'ms', 'mtext'].map((name) => [`<math><${name}>`, `</${name}></math>`]),
    ...['text/html', 'application/xhtml+xml'].map((encoding) => [
      `<math><annotation-xml encoding="${encoding}">`, '</annotation-xml></math>',
    ]),
  ]) {
    for (const [prefix, ignored, suffix] of [
      ['<form>', '<form>', '</form>'],
      ['<html><body>', '</body>', '</body></html>'],
      ['<html><body>', '</html>', '</body></html>'],
      ['<html><head>', '</head>', '</head></html>'],
      ['<div>', '</div>', '</div>'],
      ['<span>', '</span>', '</span>'],
      ['<p>', '</p>', '</p>'],
      ['<b>', '</b>', '</b>'],
      ['<ul><li>', '</li>', '</li></ul>'],
      ['<form>', '</form>', '</form>'],
      ['', '</bogus>', ''],
    ]) {
      const test = (a) => prefix + open + ignored + cdata + a + close + suffix + a;
      query(printHrefs(test(link)) === test(printLink),
        `Print links: ${ignored} under ${prefix}${open} leaves CDATA literal and following anchors printable`);
    }
    const form = (a) => `${open}<form><![CDATA[>${a}]]></form>${cdata}${a}${close}`;
    query(printHrefs(form(link)) === form(printLink), `Print links: a real form in ${open} changes CDATA parsing`);
    for (const name of ['html', 'head', 'body', 'tr']) {
      const test = (a) => `${open}<span><${name}></span>${cdata}${a}${close}`;
      query(printHrefs(test(link)) === test(printLink),
        `Print links: ignored <${name}> leaves the real span closable inside ${open}`);
    }
  }
  const poppedForm = `<div><form></div><svg><desc><form>${cdata}${link}</desc></svg>`;
  query(printHrefs(poppedForm) === poppedForm.replace(link, printLink),
    'Print links: the HTML form pointer survives an ancestor close that pops its form');
  const clearedForm = (a) => `<form><svg><desc></form>${cdata}<form><![CDATA[>${a}]]></form>${cdata}${a}</desc></svg>`;
  query(printHrefs(clearedForm(link)) === clearedForm(printLink),
    'Print links: an out-of-scope form end clears the form pointer and leaves the foreign node in place');
  const unstackedForm = (a) => `<svg><desc><form><span></form><![CDATA[>${a}]]></span>${cdata}${a}</desc></svg>`;
  query(printHrefs(unstackedForm(link)) === unstackedForm(printLink),
    'Print links: an in-scope form end removes only its form and leaves its HTML span open');
  const templatedForm = `<form><template><svg><desc><form>${cdata}</form></desc></svg></template><svg><desc><form>${cdata}${link}</desc></svg>`;
  query(printHrefs(templatedForm) === templatedForm.replace(link, printLink),
    'Print links: closing an inner template form leaves the outer form pointer intact');
  const realTemplateForm = (a) => `<form><template><svg><desc><form><![CDATA[></template>${a}]]>`;
  query(printHrefs(realTemplateForm(link)) === realTemplateForm(printLink),
    'Print links: a template can open a real HTML form even when the outer form pointer is set');
  const foreignForm = (a) => `<form><svg><form></form><desc><form>${cdata}${a}</desc></svg></form>`;
  query(printHrefs(foreignForm(link)) === foreignForm(printLink),
    'Print links: a foreign form end tag leaves the HTML form pointer intact');
  const foreignHtml = (a) => `<svg><html><foreignObject></html><custom/>${cdata}</svg>${a}`;
  query(printHrefs(foreignHtml(link)) === foreignHtml(printLink),
    'Print links: a matching foreign </html> closes its foreign element');
  const closedDiv = (a) => `<div><svg><g></div><![CDATA[>${a}]]>`;
  query(printHrefs(closedDiv(link)) === closedDiv(printLink),
    'Print links: a matching HTML end tag can close through foreign nodes outside a scope boundary');
  const mismatchedSpan = (a) => `<span><div><svg><g></span>${cdata}</g></svg></div>${a}</span>`;
  query(printHrefs(mismatchedSpan(link)) === mismatchedSpan(printLink),
    'Print links: an ordinary end tag cannot cross a special HTML element to close its ancestor');
  const nestedForeign = (a) => `<svg><foreignObject>${a}<math><mtext>${cdata}<svg><g>${cdata}</g><desc>${a}${cdata}${a}</desc></svg>${a}</mtext></math>${a}</foreignObject></svg>`;
  query(printHrefs(nestedForeign(link) + link) === nestedForeign(printLink) + printLink,
    'Print links: nested SVG and MathML preserve CDATA and restore HTML integration when closed');
  const unterminated = `<svg><desc>${link}<![CDATA[>${link}</desc></svg>${link}`;
  query(printHrefs(unterminated) === unterminated.replace(link, printLink),
    'Print links: unterminated foreign CDATA extends to the end of the input');
  const htmlChild = (a) => `<svg><desc><div><![CDATA[>${a}]]></div>${a}</desc></svg>`;
  query(printHrefs(htmlChild(link)) === htmlChild(printLink),
    'Print links: an HTML child of an integration point treats CDATA syntax as a bogus comment');
  const embeddedHtml = `<svg><foreignObject><style/>${link}</style></foreignObject></svg>`;
  query(printHrefs(embeddedHtml + link) === embeddedHtml + printHrefs(link),
    'Print links: an HTML style inside foreignObject still needs its closing tag');
  const closedAncestor = '<svg><foreignObject><svg><desc><svg></foreignObject><style/></svg>';
  query(printHrefs(closedAncestor + htmlRaw + link) === closedAncestor + htmlRaw + printLink,
    'Print links: closing a foreign ancestor unwinds nested scopes and restores HTML parsing after SVG');
  for (const [open, close] of [
    ['<svg><desc><p></desc>', '</p></desc></svg>'],
    ['<svg><desc><em></desc>', '</em></desc></svg>'],
    ['<svg><desc><p><svg></desc></svg>', '</p></desc></svg>'],
    ['<math><mtext><p></mtext>', '</p></mtext></math>'],
    [`<svg><desc><select><textarea>${link}</textarea></desc>`, '</select></desc></svg>'],
  ]) {
    const raw = `${open}<title>${link}</title>${close}`;
    query(printHrefs(raw + link) === raw + printLink,
      `Print links: ${open} keeps the HTML scope and leaves the title text untouched`);
  }

  const htmlCdata = (a) => `<![CDATA[>${a}]]>`;
  for (const [open, close] of [
    ...['desc', 'title', 'foreignObject'].map((name) => [`<svg><${name}>`, `</${name}></svg>`]),
    ...['text/html', 'application/xhtml+xml'].map((encoding) => [
      `<math><annotation-xml encoding="${encoding}">`, '</annotation-xml></math>',
    ]),
  ]) {
    for (const [table, end] of [
      ['<table>', '</table>'], ['<table><tbody>', '</tbody></table>'], ['<table><tr>', '</tr></table>'],
    ]) {
      const formInTable = (a) => `${table}${open}<form>${cdata}${a}${close}${end}${a}`;
      query(printHrefs(formInTable(link)) === formInTable(printLink),
        `Print links: ${table}${open}<form> keeps the adjusted current node foreign`);
    }
    for (const [table, end] of [['<table><tr><td>', '</td></tr></table>'], ['<table><caption>', '</caption></table>']]) {
      const realForm = (a) => `${table}${open}<form>${htmlCdata(a)}</form>${cdata}${close}${end}${a}`;
      query(printHrefs(realForm(link)) === realForm(printLink),
        `Print links: ${table}${open}<form> opens a real HTML form`);
    }
    const inertTemplate = `<template><table>${open}<form><![CDATA[></template>${link}]]>${close}</table>${link}</template>`;
    query(printHrefs(inertTemplate + link) === inertTemplate + printLink,
      `Print links: a literal template close in ${open} cannot end the template containing the table`);
    const tokens = [...htmlTags(inertTemplate + '<h2>Outside</h2>', { markup: true })];
    query(tokens[0]?.end === inertTemplate.length && tokens[1]?.name === 'h2' && tokens[2]?.closing === true && tokens.length === 3,
      `Print contents: ${open} CDATA leaves the whole table template inert`);
    const pointer = (a) => `<table>${open}<form>${cdata}${close}</table>${open}<form>${cdata}</form><form>${htmlCdata(a)}</form>${cdata}${close}`;
    query(printHrefs(pointer(link)) === pointer(printLink),
      `Print links: the popped table form still prevents another form in ${open} until its pointer clears`);
    const tableRow = (a) => `<table>${open}<tr><td>${htmlCdata(a)}</td></tr>${htmlCdata(a)}${close}</table>`;
    query(printHrefs(tableRow(link)) === tableRow(printLink),
      `Print links: starting a new row in ${open} clears the foreign nodes back to table context`);
    for (const [before, after] of [
      ['<b><div></b>', '</div>'], ['<strong><div><span></strong>', '</div>'],
      ['<em><span><div></em>', '</div>'], ['<u><div><section></u>', '</section></div>'],
    ]) {
      const survivingBlock = (a) => `${open}${before}${htmlCdata(a)}${after}${cdata}${a}${close}`;
      query(printHrefs(survivingBlock(link)) === survivingBlock(printLink),
        `Print links: ${before} in ${open} leaves its block open and annotates the real link`);
    }
    const reconstruct = (a) => `${open}<b><i></b>${cdata}${htmlCdata(a)}</i>${cdata}${a}${close}`;
    query(printHrefs(reconstruct(link)) === reconstruct(printLink),
      `Print links: CDATA character tokens in ${open} can reconstruct a formatting element after its ancestor closes`);
  }

  const integrationPoints = [
    ...['desc', 'title', 'foreignObject'].map((name) => [`<svg><${name}>`, `</${name}></svg>`]),
    ...['text/html', 'application/xhtml+xml'].map((encoding) => [
      `<math><annotation-xml encoding="${encoding}">`, '</annotation-xml></math>',
    ]),
  ];
  for (const [outer, outerEnd] of integrationPoints) for (const [inner, innerEnd] of integrationPoints) {
    const markup = (a) => `${outer}<b><i></b>${inner}${htmlCdata(link)}${htmlCdata(link)}${innerEnd}</i>${a}${outerEnd}`;
    query(printHrefs(markup(link)) === markup(printLink),
      `Print links: reconstructing formatting before ${inner} inside ${outer} leaves both CDATA sections literal`);
  }
  for (const [open, close] of integrationPoints) {
    const evicted = (a) => `${open}<p><b x=1></p>x${'<b x=1>'.repeat(3)}${'</b>'.repeat(4)}${cdata}${a}${close}`;
    query(printHrefs(evicted(link)) === evicted(printLink),
      `Print links: Noah's Ark leaves a reconstructed element in ${open} until its ordinary end tag closes it`);
  }
  const capped = (a) => '<svg><desc><p><b a=x z="a"><b z="&#97;" a=x><B A=x Z=a><b a=x z=a /></p>x</b></b></b>'
    + cdata + a + '</desc></svg>';
  query(printHrefs(capped(link)) === capped(printLink),
    'Print links: formatting entries with equivalent decoded attributes and reordered names are capped at three');
  const distinct = (a) => '<svg><desc><p><b x=1><b x=2><b x=3><b x=4></p>x</b></b></b>'
    + htmlCdata(a) + '</b>' + cdata + a + '</desc></svg>';
  query(printHrefs(distinct(link)) === distinct(printLink),
    'Print links: distinct formatting attributes preserve all four entries when reconstructed');

  const open = (name, attrs = '') => `<${name}${attrs}>`, end = (name) => `</${name}>`;
  const wrappers = [
    ...['desc', 'title', 'foreignObject'].map((name) => ['svg', name, '']),
    ...['text/html', 'application/xhtml+xml'].map((encoding) => ['math', 'annotation-xml', ` encoding="${encoding}"`]),
    ...['mi', 'mo', 'mn', 'ms', 'mtext'].map((name) => ['math', name, '']),
  ];
  const probe = open('a', ' href="https://example.test/cdata"') + 'Probe' + end('a');
  const printedProbe = open('a', ' href="https://example.test/cdata" data-print-href="example.test/cdata"') + 'Probe' + end('a');
  const closedSpan = open('span') + end('span');
  const pendingBold = open('p') + open('b') + end('p');
  const rebuiltBold = pendingBold + closedSpan;
  const probeLayout = { desktop: { area: [1, 1, 2, 5] }, mobile: { area: [1, 1, 2, 5] } };
  for (const [root, name, attrs] of wrappers) {
    const prefix = open(root) + open(name, attrs);
    const sibling = root === 'svg' ? 'text' : 'mrow';
    const body = (children, anchor) => prefix + children + end(name)
      + open(sibling) + htmlCdata(anchor) + end(sibling) + end(root);
    for (const [label, children, visible] of [
      ['reconstructed bold from a span', rebuiltBold, true],
      ['reconstructed bold from text', pendingBold + 'Reconstructed from text', true],
      ['unclosed span', open('span'), true],
      ['div above reconstructed bold', rebuiltBold + open('div'), true],
      ['closed span', closedSpan, false],
      ['closed reconstructed bold', rebuiltBold + end('b'), false],
      ['no HTML child', '', false],
    ]) {
      const html = body(children, probe), expected = body(children, visible ? printedProbe : probe);
      query(printHrefs(html) === expected,
        `Print links: ${name}${attrs} with ${label} parses the CDATA probe as ${visible ? 'a visible HTML link' : 'literal text'}`);
      const block = { id: 'probe', type: 'code', html, layout: probeLayout };
      const section = { id: 'probe-section', rows: { desktop: 1, mobile: 1 }, blocks: [block] };
      query(printSiteHtml([{ title: 'Probe', sections: [section] }], '').includes(expected),
        `Print Site: ${name}${attrs} with ${label} prints the same annotation in the full page`);
    }
  }
  const bold = open('b', ' x=1');
  const adoption = open('p') + open('i') + open('u').repeat(2) + bold + end('p')
    + bold + open('p') + bold.repeat(2) + end('i') + end('p') + end('u');
  const nestedParagraphAdoption = open('p') + open('i') + open('u') + bold + open('b') + end('p')
    + bold + open('p').repeat(2) + bold + end('p') + bold + end('i') + end('p') + end('u');
  const distinctWhitespace = (char) => open('p') + open('b', ` ${char}`) + open('b').repeat(3)
    + end('p') + 'x' + end('b').repeat(3);
  for (const [root, name, attrs] of wrappers) {
    const wrapper = open(root) + open(name, attrs), close = end(name) + end(root);
    const wrap = (body, literal, following) => wrapper + body + htmlCdata(literal) + following + close;
    query(printHrefs(wrap(adoption, link, link)) === wrap(adoption, link, printLink),
      `Print links: adoption in ${wrapper} counts an evicted element among the three intervening nodes`);
    query(printHrefs(wrap(nestedParagraphAdoption, link, link)) === wrap(nestedParagraphAdoption, link, printLink),
      `Print links: implied paragraph closes in ${wrapper} keep adoption from acting on already closed blocks`);

    const paragraph = open('p') + open('b'), pendingBold = paragraph + end('p');
    for (const [tag, suffix, inParagraph, afterParagraph] of [
      ['hr', '', false, false], ['div', end('div'), false, false], ['li', end('li'), false, false],
      ['h2', end('h2'), false, false], ['p', end('p'), false, false],
      ['span', end('span'), true, true], ['label', end('label'), true, true],
      ['custom-inline', end('custom-inline'), true, true], ['img', '', true, true],
      ['source', '', true, false], ['style', end('style'), true, false], ['xmp', end('xmp'), true, true],
    ]) {
      for (const [prefix, annotate] of [[paragraph, inParagraph], [pendingBold, afterParagraph]]) {
        const body = prefix + open(tag) + suffix;
        query(printHrefs(wrap(body, link, link)) === wrap(body, annotate ? printLink : link, printLink),
          `Print links: ${body} in ${wrapper} parses CDATA as ${annotate ? 'HTML' : 'foreign text'}`);
      }
    }
    for (const [body, annotate] of [
      [open('dd') + open('dt') + end('dd'), true],
      [open('dd') + open('dt') + end('dt'), false],
      [open('li') + open('div') + open('li') + end('li'), false],
      [open('h1') + open('h2') + end('h2'), false],
    ]) {
      query(printHrefs(wrap(body, link, link)) === wrap(body, annotate ? printLink : link, printLink),
        `Print links: ${body} updates the open block scopes in ${wrapper}`);
    }
    const button = paragraph + open('button') + open('hr') + end('button');
    query(printHrefs(wrap(button, link, link)) === wrap(button, printLink, printLink),
      `Print links: an hr inside a button in ${wrapper} leaves the paragraph outside button scope open`);
    for (const char of ['\u00a0', '\u2003', '\u000b', ' \t\n\f\r']) {
      const body = distinctWhitespace(char);
      const ascii = char === ' \t\n\f\r';
      query(printHrefs(wrap(body, link, link)) === wrap(body, ascii ? link : printLink, printLink),
        `Print links: Noah's Ark in ${wrapper} distinguishes attributes made of ${JSON.stringify(char)}`);
    }
  }

  const boldStarts = (n) => Array.from({ length: n }, (_, i) => open('b', ` x=${i}`)).join('');
  const formatting = (before, after) => open('svg') + open('desc') + open('p') + before + end('p')
    + after + cdata + end('desc') + end('svg');
  for (const [name, input] of [
    ['nested SVG', (n) => open('body') + open('div') + open('span') + open('form') + open('svg').repeat(n)
      + (open('path') + end('path') + open('desc') + open('body') + open('form') + end('body') + end('div')
        + end('span') + cdata + end('desc')).repeat(n)
      + end('svg').repeat(n) + end('form') + end('span') + end('div') + end('body')],
    ['identical bold', (n) => formatting(open('b').repeat(n), (open('p') + 'x' + end('p')).repeat(n))],
    ['distinct bold', (n) => formatting(boldStarts(n), (open('p') + 'x' + end('p')).repeat(n))],
    ['distinct bold with interleaved closes', (n) => formatting(boldStarts(n), (closedSpan + end('b')).repeat(n))],
  ]) {
    const cases = [1_000, 2_000, 4_000, 8_000].map(input);
    let literal = true;
    const cpu = (html) => {
      const start = process.cpuUsage();
      const output = printHrefs(html);
      const { user, system } = process.cpuUsage(start);
      literal &&= output === html;
      return (user + system) / 1_000;
    };
    for (const html of cases) { cpu(html); cpu(html); }
    const measurements = cases.map(() => []);
    for (let round = 0; round < 7; round++) cases.forEach((html, i) => measurements[i].push(cpu(html)));
    const medians = measurements.map((times) => times.sort((a, b) => a - b)[3]);
    const ratio = medians.at(-1) / medians[0];
    const result = `Print links: ${name} 1k / 2k / 4k / 8k median ${medians.map((ms) => ms.toFixed(3)).join(' / ')} ms CPU (8k/1k ${ratio.toFixed(2)}×)`;
    console.log(result);
    query(literal && ratio < 16 && medians[3] / medians[1] < 8, `${result} (8× input must cost less than 16× and CDATA must stay literal)`);
  }

  const models = [
    { title: 'Home <&>', sections: [
      { hidden: true, blocks: [{ type: 'text', html: '<h1>Hidden</h1>' }] },
      { blocks: [{ type: 'markdown', text: '````lang\n```\n# Inside a fence\n````\n# [A &amp; B](/path) and `x_y`#' },
        { type: 'stack', children: [{ type: 'text', html: '<h2 title="2 > 1">Order<br>now &#x2605;</h2>' }] },
        { type: 'text', html: '<p title="Example: <h3>Title</h3>">Text</p><!-- <h3>Comment</h3> --><h3>Caf&#233; &lt;3</h3><h4>Fourth</h4>' }] },
    ] },
    { title: 'Café', sections: [] },
    { title: 'Café', sections: [] },
  ];
  const entries = contentsEntries(models, 'https://example.test/site/', true);
  query(JSON.stringify(entries[0].heads) === JSON.stringify(['A & B and x_y#', 'Order now ★', 'Café <3']),
    'Print contents: headings match the rendered words, skip fenced code and comments, and include Stack children');
  query(entries.map((e) => e.address).join(' ') === 'https://example.test/site/ https://example.test/site/caf%C3%A9/ https://example.test/site/caf%C3%A9-2/',
    'Print contents: folder links follow the normalized site address and export names in page order');
  const sheet = contentsHtml(entries);
  query(sheet.includes('Home &lt;&amp;&gt;') && sheet.includes('Café &lt;3') && sheet.includes('href="#print-3"'),
    'Print contents: titles and headings are escaped and entries link to their numbered pages');
  for (const [html, expected] of [
    ['<h1>Intro</h2>', ['Intro']],
    ['<h1>Intro<h2>Next</h2>', ['Intro', 'Next']],
    ['<h3>Title</h1>', ['Title']],
  ]) {
    const [entry] = contentsEntries([{ sections: [{ blocks: [{ type: 'text', html }] }] }]);
    query(JSON.stringify(entry.heads) === JSON.stringify(expected), `Print contents: HTML heading boundaries in ${html}`);
  }

  const section = (anchor) => ({ id: anchor, anchor, rows: { desktop: 1, mobile: 1 }, blocks: [] });
  const site = printSiteHtml([
    { title: 'Home', sections: [section('print-2')], footer: [section('print-2-2')] },
    { title: 'About', sections: [] },
  ], '');
  const about = /class="fe-print-contents-item"><a href="#([^"]+)">About<\/a>/.exec(site)?.[1];
  query(about && about !== 'print-2' && about !== 'print-2-2'
    && site.includes(`class="fe-print-page" id="${about}">\n<h1 class="fe-print-title">About</h1>`)
    && (site.match(/ id="print-2"/g) || []).length === 1 && (site.match(/ id="print-2-2"/g) || []).length === 1,
    'Print contents: an entry points to its page even when the original ID belongs to an authored section');

  const svg = '<svg><style/></svg>', external = 'https://example.test/after-svg';
  const code = { id: 'inline-svg', type: 'code', codeMode: 'html', html: `${svg}<a href="${external}">More</a>`,
    layout: { desktop: { area: [1, 1, 2, 5] }, mobile: { area: [1, 1, 2, 5] } } };
  const printedWith = (html) => printSiteHtml([
    { title: 'Home', sections: [{ ...section('intro'), blocks: [{ ...code, html }] }] },
    { title: 'About', sections: [] },
  ], '');
  const wrongDestination = '<span id="print-2">Wrong destination</span>';
  for (const html of [
    `<svg><title>${wrongDestination}</title></svg>`,
    `<svg><foreignObject>${wrongDestination}</foreignObject></svg>`,
    `<svg><desc>${wrongDestination}</desc></svg>`,
    '<svg><style><g id="print-2"></g></style></svg>',
    `<math><annotation-xml encoding="text&sol;html"><style><span id="print-2-2"></span></style>${wrongDestination}</annotation-xml></math>`,
  ]) {
    const printed = printedWith(html);
    query(printed.includes(html) && printed.includes('href="#print-2-2">About</a>')
      && printed.includes('class="fe-print-page" id="print-2-2">'),
    `Print Site: ${html} reserves the authored fragment seen by the HTML parser`);
  }
  query(printedWith(`<title>${wrongDestination}</title>`).includes('href="#print-2">About</a>'),
    'Print Site: HTML title text leaves the generated fragment available');
  for (const point of ['mi', 'mo', 'mn', 'ms', 'mtext']) {
    for (const exception of ['mglyph', 'malignmark']) {
      const math = (inner) => `<math><${point}>${inner}</${point}></math>`;
      const title = '<title><g id="print-2"></g></title>';
      const foreignTitle = `<${exception}>${title}</${exception}>`;
      const printed = printedWith(math(foreignTitle));
      query(printed.includes('href="#print-2-2">About</a>')
        && printed.includes('class="fe-print-page" id="print-2-2">') && (printed.match(/ id="print-2"/g) || []).length === 1,
        `Print Site: ${exception} directly in ${point} preserves MathML title contents and reserves the authored ID`);
      query(printedWith(math(`<a>${foreignTitle}</a>`)).includes('href="#print-2">About</a>')
        && printedWith(math(`<${exception}/>${title}`)).includes('href="#print-2">About</a>'),
        `Print Site: HTML children and self-closed ${exception} in ${point} leave the next HTML title as text`);
    }
  }
  for (const html of ['<p id="print-&#50">Wrong destination</p>',
    '<a name="&#x70rint-2">Wrong destination</a>', '<p id=print-&#x32>Wrong destination</p>',
    '<i data-x="y"id="pri&#110;t-2">Wrong destination</i>',
    "<a data-x='a>b'NAME=print-&#50>Wrong destination</a>"]) {
    const printed = printedWith(html);
    query(printed.includes(html) && printed.includes('href="#print-2-2">About</a>')
      && printed.includes('class="fe-print-page" id="print-2-2">'),
      `Print Site: ${html} reserves the same fragment as its decoded ID or anchor name`);
  }
  query(printedWith('<i data-x=y"id=print-2>Literal quote</i>').includes('href="#print-2">About</a>'),
    'Print Site: quotes inside an unquoted value do not start a new attribute');
  query(printedWith('<p id="print-&amp;#50">Literal entity</p>').includes('href="#print-2">About</a>'),
    'Print Site: entity output is not decoded a second time when reserving fragments');
  query(decodeHtmlAttribute('&NewLine;&fjlig;&#128&#x91;&QUOT &quot= &QuOt; &notit;') === '\nfj€‘" &quot= &QuOt; &notit;',
    'Print Site: HTML attributes use case-sensitive named references, legacy quote rules and C1 remapping');

  const withSvg = printSiteHtml([
    { title: 'Home', sections: [{ ...section('intro'), blocks: [code] }, section('print-2')] },
    { title: 'About', sections: [] },
  ], '');
  query(withSvg.includes(svg) && (withSvg.match(/ id="print-2"/g) || []).length === 1
    && withSvg.includes('href="#print-2-2">About</a>')
    && withSvg.includes('class="fe-print-page" id="print-2-2">'),
    'Print contents: a self-closing SVG style in an HTML Code block leaves the next section ID reserved');
  query(withSvg.includes(`href="${external}" data-print-href="example.test/after-svg"`),
    'Print links: an external link after a self-closing SVG style in an HTML Code block is annotated');

  for (const raw of ['<!-- </style><template> -->', '<!--<![CDATA[-->', '<![CDATA[<!--]]>', ...earlyCommentEnds]) {
    const style = `<svg><style>${raw}</style></svg>`;
    const withStyle = printSiteHtml([
      { title: 'Home', sections: [{ ...section('intro'), blocks: [
        { ...code, html: `${style}<a id="print-2" href="https://example.test/after">More</a>` },
      ] }] },
      { title: 'About', sections: [] },
    ], '');
    query(withStyle.includes(style) && (withStyle.match(/ id="print-2"/g) || []).length === 1
      && withStyle.includes('href="#print-2-2">About</a>') && withStyle.includes('class="fe-print-page" id="print-2-2">')
      && withStyle.includes('<a id="print-2" href="https://example.test/after" data-print-href="example.test/after">More</a>'),
      `Print Site: ${raw} in an SVG style leaves the authored ID reserved and the following link annotated`);
  }
};
