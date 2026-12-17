// E5 paste cleanup (app/src/paste.js cleanPaste) in plain Node, on the small DOM in scripts/lib/mini-dom.mjs. The 16 samples
// read on the oracle (parity/findings/PASTE.json) must come out as the oracle wrote them, which also holds the small DOM
// to what the browser gives for them. Then ours, not read on the oracle: nothing unsafe gets through, Google Docs' and
// Word's clipboard HTML becomes paragraphs and lists, and HTML with no words gives way to the plain text. A paste into
// a paragraph (insertPaste) runs too: the 10 PASTESPLIT.json reads, and pastes that must not throw. The browser itself
// stays with npm run paste-check in CI's browser-checks.
import { readFileSync } from 'node:fs';
import { MiniDocument, MiniDOMParser, MiniRange, MiniSelection, parseHtml } from '../../lib/mini-dom.mjs';
import { cleanPaste, insertPaste } from '../../../app/src/paste.js';

// DOMParser and Range only for the call: md-html-paste.js reads DOMParser when it is there, and other case files run in
// this process.
function withDom(fn) {
  const saved = ['DOMParser', 'Range'].map((k) => [k, Object.hasOwn(globalThis, k), globalThis[k]]);
  globalThis.DOMParser = MiniDOMParser;
  globalThis.Range = MiniRange;
  try { return fn(); }
  finally { for (const [k, had, v] of saved) { if (had) globalThis[k] = v; else delete globalThis[k]; } }
}
const paste = (html, text = '') => withDom(() => cleanPaste(new MiniDocument(), html, text).map((n) => n.outerHTML).join(''));
// A paste at the caret, `at` letters into the text of `page` (one block's html): its html after, the 12 letters before
// the caret, and whether the caret is one; or the error it threw.
function pasteAt(page, at, html, text = 'x', nodes = null) {
  return withDom(() => {
    const doc = parseHtml(page), root = doc.body;
    let left = at, node = null;
    const walk = (n) => { for (const c of n.childNodes) { if (node) return; if (c.nodeType === 3) { if (left <= c.data.length) node = c; else left -= c.data.length; } else walk(c); } };
    walk(root);
    const sel = new MiniSelection();
    sel.collapse(node, left);
    try { insertPaste(doc, root, sel, nodes ? nodes(doc) : cleanPaste(doc, html, text), text); } catch (e) { return { threw: e.message, html: root.innerHTML }; }
    const pre = doc.createRange();
    pre.selectNodeContents(root);
    pre.setEnd(sel.anchorNode, sel.anchorOffset);
    return { html: root.innerHTML, before: pre.toString().slice(-12), collapsed: sel.isCollapsed };
  });
}

export default ({ query }) => {
  const same = (html, want, what, text) => {
    const got = paste(html, text);
    query(got === want, `paste cleanup: ${what}\n  want ${want}\n  got  ${got}`);
  };

  // The oracle's 16, compared as paste-check compares them in the browser.
  const samples = JSON.parse(readFileSync(new URL('../../../parity/findings/PASTE.json', import.meta.url))).samples;
  const norm = (h) => h.replace(/ data-rte-preserve-empty="true"/g, '').replace(/ style="white-space: ?pre-wrap;?"/g, '');
  const read = Object.entries(samples).filter(([, o]) => o.result);
  query(read.length === 16, `paste cleanup: PASTE.json holds 16 read samples, found ${read.length}`);
  for (const [name, o] of read) {
    const plain = name === 'plain text';
    const got = paste(plain ? '' : o.pasted, plain ? o.pasted : o.pasted.replace(/<[^>]+>/g, ' '));
    query(norm(got) === norm(o.result), `paste cleanup: oracle sample "${name}"\n  oracle ${o.result}\n  ours   ${got}`);
  }

  // Unsafe tags go with their text, wherever they are.
  for (const tag of ['script', 'style', 'title', 'textarea', 'iframe', 'xmp', 'noembed', 'noframes', 'noscript', 'template', 'object', 'select', 'button', 'svg', 'math', 'canvas', 'audio', 'video']) {
    same(`<p>a<${tag}>HIDDEN</${tag}>b</p>`, '<p>ab</p>', `${tag} drops its text inside a paragraph`);
    same(`<${tag}>HIDDEN</${tag}><p>a</p>`, '<p>a</p>', `${tag} drops its text at the top`);
  }
  same('<table><tr><td>a<style>td{}</style></td><td><script>x()</script>b</td></tr></table>', '<p>ab</p>', 'a table keeps only its cell words');
  same('<pre>a<script>x()</script>\nb</pre>', '<pre><code>a\nb</code></pre>', 'a pre keeps only its own text');
  same('<p>a<svg><title>t</title><text>u</text><desc>d</desc></svg> b</p>', '<p>a b</p>', 'svg drops its title, text and description');
  same('<p>x<img src="x" onerror="alert(1)">y<embed src="x.swf"><input value="v">z</p>', '<p>xyz</p>', 'pictures, embeds and fields leave nothing');

  // No attribute is copied: event handlers, styles, classes and ids go.
  const attrs = paste('<p onclick="a()" style="color:red" class="c" id="i"><b onmouseover="b()">x</b> <a href="https://e.com" onclick="c()" style="x" rel="opener" title="t" target="_blank">y</a></p>');
  query(attrs === '<p><strong>x</strong> <a target="_blank" href="https://e.com">y</a></p>', `paste cleanup: attributes go but a's target and href, got ${attrs}`);
  query(!/\son\w+=/i.test(paste('<div onload="x"><span onfocus="y" tabindex="1">t</span><ul onclick="z"><li onclick="w">i</li></ul></div>')), 'paste cleanup: no event handler survives in any block');

  // Unsafe link addresses give way to their words; safe ones stay.
  for (const href of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)', 'java&#x0A;script:alert(1)', '&#106;avascript:alert(1)',
    'vbscript:msgbox(1)', 'data:text/html,<script>alert(1)</script>', 'data:text/html;base64,PHNjcmlwdD4=', 'file:///etc/passwd']) {
    same(`<p><a href="${href.replace(/"/g, '&quot;')}" target="_blank">click</a> me</p>`, '<p>click me</p>', `the address ${JSON.stringify(href)} is dropped with its link`);
  }
  same('<p><a name="top">anchor</a> <a target="_blank">no href</a></p>', '<p>anchor no href</p>', 'a link with no address keeps only its words');
  for (const href of ['https://example.com/a?b=1&c=2', 'http://e.com', 'mailto:a@b.no', 'tel:+4712345678', '/about', '#part', 'page']) {
    const got = paste(`<a href="${href.replace(/&/g, '&amp;')}">w</a>`);
    query(got === `<p><a href="${href.replace(/&/g, '&amp;')}">w</a></p>`, `paste cleanup: the safe address ${href} is kept, got ${got}`);
  }

  // Google Docs wraps the whole copy in <b style="font-weight:normal" id="docs-internal-guid-...">.
  const docs = '<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-4b1f"><h2 dir="ltr" style="line-height:1.38"><span style="font-size:16pt;font-weight:400">Title</span></h2>'
    + '<p dir="ltr" style="line-height:1.38;margin-top:0pt"><span style="font-weight:700;font-style:normal;text-decoration:none">Bold</span><span style="font-weight:400">&nbsp;and </span><span style="font-weight:400;font-style:italic">it</span></p>'
    + '<ul style="margin-top:0;margin-bottom:0"><li dir="ltr" style="list-style-type:disc" aria-level="1"><p dir="ltr" role="presentation"><span style="font-weight:400">one</span></p></li>'
    + '<li dir="ltr" aria-level="1"><p dir="ltr" role="presentation"><a href="https://e.com" style="text-decoration:none"><span style="text-decoration:underline">two</span></a></p></li></ul>'
    + '<p dir="ltr"><span style="font-weight:400">Last</span></p></b>';
  same(docs, '<h2>Title</h2><p><strong>Bold</strong> and <em>it</em></p><ul data-rte-list="default"><li><p>one</p></li><li><p><a href="https://e.com"><u>two</u></a></p></li></ul><p>Last</p>',
    'Google Docs gives a heading, paragraphs and a list, not one paragraph');
  same('<span><p>a</p><p>b</p></span>', '<p>a</p><p>b</p>', 'any inline tag holding paragraphs gives the paragraphs');
  same('<em>lead <p>a</p><h3>h</h3><blockquote><p>q</p></blockquote><ul><li>x</li></ul><pre>c</pre></em>',
    '<p><em>lead</em></p><p><em>a</em></p><h3><em>h</em></h3><blockquote><p><em>q</em></p></blockquote><ul data-rte-list="default"><li><p><em>x</em></p></li></ul><pre><code>c</code></pre>',
    "a wrapper's mark goes on each block's words, a pre's text stays bare");
  same('<a href="https://e.com"><div>card</div></a>', '<p><a href="https://e.com">card</a></p>', 'a link around a block stays one linked paragraph');
  let nest = '<p>deep</p>';
  for (let k = 0; k < 600; k++) nest = `<span>${nest}</span>`;
  same(`<div>${nest}<p>after</p></div>`, '<p>deep</p><p>after</p>', '600 nested wrappers, deeper than Chrome builds, still give the blocks');
  nest = 'x';
  for (let k = 0; k < 3000; k++) nest = `<span>${nest}</span>`;
  same(`<div>${nest}<p>y</p></div>`, '<p>x</p><p>y</p>', '3000 nested spans, as before the wrapper rule, run out of no stack');

  // Word: MsoNormal paragraphs, o:p, and list paragraphs with the marker Word writes before the words.
  const wordItem = (list, marker, words, level = 1) => `<p class=MsoListParagraphCxSpMiddle style='margin-left:36.0pt;text-indent:-18.0pt;mso-list:${list} level${level} lfo1'><![if !supportLists]><span style='font-family:Symbol'><span style='mso-list:Ignore'>${marker}<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; </span></span></span><![endif]><span lang=EN-US>${words}<o:p></o:p></span></p>\n`;
  const word = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><head><style><!-- p.MsoNormal {margin:0cm} --></style></head><body lang=EN-US><div class=WordSection1>
<p class=MsoNormal>Intro <b>bold</b><o:p></o:p></p>
${wordItem('l0', '·', 'Apple')}${wordItem('l0', 'o', 'Seed', 2)}${wordItem('l0', '·', 'Pear')}<p class=MsoNormal><o:p>&nbsp;</o:p></p>
${wordItem('l1', '1.', 'First')}${wordItem('l1', '2.', 'Second')}${wordItem('l2', 'a)', 'Letter')}${wordItem('l3', 'iv.', 'Roman')}
<p class=MsoNormal>End</p></div></body></html>`;
  same(word, '<p>Intro <strong>bold</strong></p><ul data-rte-list="default"><li><p>Apple</p></li><li><p>Seed</p></li><li><p>Pear</p></li></ul><p></p>'
    + '<ol data-rte-list="default"><li><p>First</p></li><li><p>Second</p></li></ol><ol data-rte-list="default"><li><p>Letter</p></li></ol><ol data-rte-list="default"><li><p>Roman</p></li></ol><p>End</p>',
  "Word's list paragraphs become lists, numbered when the marker is a number or letter, the markers go; an empty paragraph stays one, as any empty p does");
  same(`<p class=MsoNormal style='mso-list:none'>plain</p><p style='mso-list:l0 level1 lfo1'><span style='mso-list:Ignore'>-&nbsp; </span>dash</p>`,
    '<p>plain</p><ul data-rte-list="default"><li><p>dash</p></li></ul>', 'mso-list: none is a paragraph; a dash marker is bullets');

  // Plain text when the HTML has no words, and every line ending.
  same('<img src="a.png">', '<p>caption words</p>', 'a lone picture pastes the plain text', 'caption words');
  same('<meta charset="utf-8"><style>p{}</style>', '<p>one</p><p>two</p>', 'HTML of only head tags pastes the plain text', 'one\ntwo');
  same('<img src="a.png">', '', 'a lone picture with no plain text pastes nothing', '');
  same('<p><b>rich</b></p>', '<p><strong>rich</strong></p>', 'HTML with words wins over the plain text', 'plain');
  same('', '<p>a</p><p>b</p><p>c</p><p>d</p><p>e</p>', 'plain text splits at \\n, \\r\\n and a lone \\r, empty lines dropped', 'a\nb\r\nc\rd\r\r\n\ne');
  same('', '<p>x &lt;b&gt;y&lt;/b&gt; &amp; z</p>', 'plain text is text, never markup', 'x <b>y</b>   &  z');
  same('', '', 'no clipboard at all pastes nothing', '');

  // A list keeps only its items: a script, style or noscript inside it is no item, and a list with none gives nothing.
  for (const tag of ['script', 'style', 'noscript', 'template', 'svg']) {
    same(`<ul><${tag}>HIDDEN</${tag}><li>Visible</li></ul>`, '<ul data-rte-list="default"><li><p>Visible</p></li></ul>', `${tag} inside a ul is no item`);
    same(`<ol><li>One</li><${tag}>HIDDEN</${tag}></ol>`, '<ol data-rte-list="default"><li><p>One</p></li></ol>', `${tag} at the end of an ol is no item`);
  }
  same('<ul><li>a<ul><script>x()</script></ul></li></ul>', '<ul data-rte-list="default"><li><p>a</p></li></ul>', 'a nested list of only a script goes');
  same('<ul></ul><p>Visible</p>', '<p>Visible</p>', 'an empty list gives nothing');
  same('<b><ul></ul><p>Visible</p></b>', '<p><strong>Visible</strong></p>', 'an empty list in a wrapper gives nothing');
  same('<ul><style>li{}</style></ul>', '<p>words</p>', 'a list of only a style is no words, so the plain text goes in', 'words');

  // Into a paragraph, as the oracle read it (PASTESPLIT.json, replayed in the browser by paste-check), compared the same way.
  const plainHtml = (h) => h.replace(/ data-rte-preserve-empty="true"/g, '').replace(/ style="white-space: ?pre-wrap;?"/g, '')
    .replace(/<\/?span[^>]*>/g, '').replace(/style="[^"]*"/g, '').replace(/ +>/g, '>').replace(/ data-[a-z-]+="[^"]*"/g, '');
  const splits = Object.entries(JSON.parse(readFileSync(new URL('../../../parity/findings/PASTESPLIT.json', import.meta.url))).reads);
  query(splits.length === 10, `paste cleanup: PASTESPLIT.json holds 10 reads, found ${splits.length}`);
  for (const [name, r] of splits) {
    const got = pasteAt('<p>AAAA BBBB</p>', 5, r.paste);
    query(!got.threw && plainHtml(got.html) === plainHtml(r.html) && got.before === r.beforeCaret && got.collapsed,
      `paste cleanup: into a paragraph, oracle read "${name}"\n  oracle ${r.html} | ${r.beforeCaret}\n  ours   ${got.threw ?? got.html} | ${got.before}`);
  }
  // An empty list never reaches the split: the paste goes in whole, after the selection is gone, and nothing throws.
  for (const html of ['<b><ul></ul><p>Visible</p></b>', '<ul></ul><p>Visible</p>', '<ul><script>x()</script></ul><p>Visible</p>']) {
    const got = pasteAt('<p>AAAA BBBB</p>', 5, html);
    query(!got.threw && got.html === `<p>AAAA ${html.startsWith('<b>') ? '<strong>Visible</strong>' : 'Visible'}BBBB</p>` && got.before === 'AAAA Visible',
      `paste cleanup: ${html} into a paragraph, got ${JSON.stringify(got)}`);
  }
  const bare = pasteAt('<p>AAAA BBBB</p>', 5, '', 'x', (doc) => { const p = doc.createElement('p'); p.append('Visible'); return [doc.createElement('ul'), p]; });
  query(!bare.threw && bare.html === '<p>AAAA BBBB</p><ul></ul><p>Visible</p>', `paste cleanup: insertPaste handed an empty list goes after the paragraph, never splits on it, got ${JSON.stringify(bare)}`);
};
