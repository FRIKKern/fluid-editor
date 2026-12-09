import { embedPlayer } from '../../../app/src/embed-players.js';
import { embedVideo } from '../../../app/src/render.js';
import { bgVideoLink } from '../../../app/src/section-bg-video-link.js';
import { postName } from '../../../app/src/embed-posts.js';
import { fitFrames } from '../../../app/src/embed-fit.js';
import { stillOf } from '../../../app/src/embed-still.js';
import { morePlayer } from '../../../app/src/embed-more.js';
import { VIDEO_LINK_SCRIPT } from '../../../app/src/video-link.js';
import { medianRunTimes } from '../../lib/case-timing.mjs';

function clickVideoLink(href) {
  let click, opened = false, prevented = false;
  const iframe = {}, close = { focus() {} };
  const document = {
    defaultView: { innerWidth: 1000, history: { pushState() {} }, addEventListener() {} },
    documentElement: { clientWidth: 1000, style: {} },
    body: { append() { opened = true; } },
    querySelector: () => null,
    createElement: () => ({ style: {}, setAttribute() {}, querySelector: (s) => s === 'iframe' ? iframe : close }),
    addEventListener(type, handler) { if (type === 'click') click = handler; },
  };
  new Function('document', VIDEO_LINK_SCRIPT)(document);
  const anchor = { href, hasAttribute: () => false };
  click({ button: 0, target: { closest: () => anchor }, preventDefault() { prevented = true; } });
  return opened && prevented ? iframe.src : null;
}

export default ({ query }) => {
  for (const parse of [embedVideo, embedPlayer, bgVideoLink]) {
    for (const url of ['ftp://www.youtube.com/watch?v=abc123xyz09', 'file://vimeo.com/123']) {
      query(parse(url) === null, `${parse.name} rejects a non-web video URL: ${url}`);
    }
    for (const protocol of ['http', 'https']) {
      query(!!parse(`${protocol}://www.youtube.com/watch?v=abc123xyz09`), `${parse.name} accepts ${protocol} YouTube links`);
    }
  }
  for (const url of [
    'https://maps.google.example.com/maps/embed?pb=abc',
    'https://www.google.com:8443/maps/embed?pb=abc',
    'https://www.google.com/maps/place/%ZZ',
    'https://pinterest.com.example.org/pin/123',
    'https://www.instagram.com/p/Abc123/profile',
    'https://miro.com/app/board/===/',
  ]) {
    let result;
    try { result = embedPlayer(url); } catch { result = 'threw'; }
    query(result === null, `embed URL is refused without throwing: ${url}`);
  }
  query(morePlayer('https://person@www.figma.com/design/Key/Name') === null, 'Figma refuses a URL with credentials');
  query(embedPlayer('https://www.google.com/maps/place/C%2B%2B+Museum')?.src === 'https://maps.google.com/maps?q=C%2B%2B%20Museum&output=embed', 'Maps preserves encoded plus signs and decodes separator plus signs');
  query(postName('https://example.org/?from=instagram.com') === null, 'post names come from the player host, not its query');
  query(postName('https://instagram.com.example.org/p/a/embed') === null, 'a lookalike host is not a post player');
  const playlistSrc = 'https://www.youtube-nocookie.com/embed/videoseries?list=PLReview';
  for (const url of [playlistSrc, 'https://www.youtube.com/embed/videoseries?list=PLReview&other=1', 'https://www.youtube.com/playlist?list=PLReview']) {
    const player = embedPlayer(url);
    query(player?.src === playlistSrc && player.kind === 'playlist' && player.height === null, `YouTube playlist uses the playlist player: ${url}`);
  }
  query(embedPlayer('https://www.youtube.com/embed/videoseries?list=bad%20id') === null, 'a direct YouTube playlist requires a valid list ID');
  query(stillOf('https://www.youtube-nocookie.com/embed/videoseries?list=PL1') === null, 'a YouTube playlist has no video still');
  query(stillOf('https://www.youtube-nocookie.com/embed/live_stream?channel=abc') === null, 'a YouTube channel live player has no video still');
  for (const [path, param, id] of [['videoseries', 'list', 'PLSynthetic'], ['live_stream', 'channel', 'Synthetic']]) {
    const url = `https://www.youtube.com/embed/${path}`;
    const src = `https://www.youtube-nocookie.com/embed/${path}?${param}=${id}`;
    query(embedVideo(`${url}?${param}=${id}&other=1`) === src, `the shared parser preserves the required ${param} for ${path}`);
    query(clickVideoLink(`${url}?${param}=${id}`) === `${src}&autoplay=1`, `the published lightbox preserves ${param} and enables autoplay for ${path}`);
    query(clickVideoLink(`${url}?${param}=${id}&t=30`) === `${src}&autoplay=1&start=30`, `the published lightbox preserves ${param}, autoplay and start for ${path}`);
    for (const bad of [url, `${url}?${param}=invalid%20id`, url.replace('youtube.com', 'youtube.com.example.org') + `?${param}=${id}`]) {
      query(embedVideo(bad) === null, `the shared parser rejects ${bad}`);
    }
  }
  query(clickVideoLink('https://www.youtube.com/embed/videoseries?list=PLvimeo&t=30') === 'https://www.youtube-nocookie.com/embed/videoseries?list=PLvimeo&autoplay=1&start=30', 'a YouTube playlist ID containing vimeo keeps its start time in the query');
  query(clickVideoLink('https://vimeo.com/76979871?t=30') === 'https://player.vimeo.com/video/76979871?autoplay=1#t=30s', 'a Vimeo lightbox keeps its start time in the fragment');

  for (const [what, html] of [
    ['markup in another element’s attribute', '<div title="<iframe width=560 height=315>">Example</div>'],
    ['markup in a script string', '<script>const tag = "<iframe width=560 height=315>";</script>'],
    ['markup in a comment', '<!-- <iframe width=560 height=315> -->'],
    ['dimensions in a title', '<iframe title="test width=560 height=315 text"></iframe>'],
    ['a zero first width', '<iframe width="0" width="560" height="315"></iframe>'],
    ['an infinite width', `<iframe width="${'9'.repeat(310)}" height="1"></iframe>`],
    ['an overflowing ratio', `<iframe width="${'9'.repeat(300)}" height="0.${'0'.repeat(29)}1"></iframe>`],
  ]) query(fitFrames(html) === html, `iframe fitting leaves ${what} alone`);
  const frame = '<iframe width=560 height=315';
  const fit = 'aspect-ratio: 560 / 315; height: auto;';
  const smallFrame = '<iframe width=4 height=3></iframe>';
  const fittedSmallFrame = '<iframe width=4 height=3 style="aspect-ratio: 4 / 3; height: auto;"></iframe>';
  for (const [label, prefix] of [
    ['a self-closing SVG style', '<svg><style/></svg>'],
    ['SVG raw-text names', `<svg><style><script/><title/></style>${smallFrame}</svg>`],
    ['MathML raw-text names', `<math><script/><style/><iframe><title/></iframe>${smallFrame}</math>`],
    ['an SVG HTML integration point', `<svg><foreignObject><style>${smallFrame}</style></foreignObject></svg>`],
    ['SVG CDATA', `<svg><![CDATA[<p>${smallFrame}]]></svg>`],
    ['MathML CDATA', `<math><![CDATA[<p>${smallFrame}]]></math>`],
    ['non-HTML annotation-xml CDATA', `<math><annotation-xml encoding=application/xml><![CDATA[<p>${smallFrame}]]></annotation-xml></math>`],
    ['a foreign self-closing integration point', `<svg><foreignObject data-value=closed />${smallFrame}</svg>`],
    ['an apostrophe in an unquoted attribute', "<div data-author=Bob's></div>"],
    ['a double quote in an unquoted attribute', '<div data-author=Bob"s></div>'],
    ['a processing instruction', `<?ignored "${smallFrame}`],
    ['a bogus declaration', `<!ignored '${smallFrame}`],
    ['an HTML CDATA opener', `<![CDATA[${smallFrame}`],
  ]) {
    query(fitFrames(prefix + smallFrame) === prefix + fittedSmallFrame, `iframe fitting resumes after ${label}`);
  }
  for (const [outer, point] of [
    ['svg', 'foreignObject'], ['svg', 'desc'], ['svg', 'title'],
    ...['mi', 'mo', 'mn', 'ms', 'mtext'].map((name) => ['math', name]),
    ['math', 'annotation-xml encoding="TeXt/HtMl"'], ['math', 'annotation-xml encoding=application/xhtml+xml'],
    ['math', 'annotation-xml encoding=application&sol;xhtml&#43;xml'],
  ]) {
    const name = point.split(' ')[0];
    const start = `<${outer}><${point}><div></${outer}><script>${smallFrame}</script>`;
    const end = `</div></${name}>${smallFrame}</${outer}>`;
    query(fitFrames(start + smallFrame + end) === start + fittedSmallFrame + end, `${point} fits HTML iframes and retains its foreign parent`);
    const cdata = `<${outer}><${point}><![CDATA[>${smallFrame}]]>`;
    const pointEnd = `</${name}>${smallFrame}</${outer}>`;
    query(fitFrames(cdata + smallFrame + pointEnd) === cdata + fittedSmallFrame + pointEnd, `${point} keeps CDATA literal and fits the frame after it`);
    const htmlComment = `<${outer}><${point}><span><![CDATA[>`;
    const spanEnd = `]]></span>${pointEnd}`;
    query(fitFrames(htmlComment + smallFrame + spanEnd) === htmlComment + fittedSmallFrame + spanEnd, `an HTML child of ${point} treats a CDATA opener as a bogus comment`);
    const close = `<${outer}><${point}><span></${name}>`;
    const spanClose = `</span>${pointEnd}`;
    query(fitFrames(close + smallFrame + spanClose) === close + fittedSmallFrame + spanClose, `an HTML end tag cannot close the foreign ${point}`);
  }
  const unfinishedCdata = `<svg><title><![CDATA[></title></svg>${smallFrame}`;
  query(fitFrames(unfinishedCdata) === unfinishedCdata, 'unfinished CDATA at a foreign integration point stays literal through EOF');

  const paragraphClosers = ('address article aside blockquote center dd details dialog dir div dl dt fieldset figcaption ' +
    'figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li listing main menu nav ol p pre search section summary table ul xmp').split(' ');
  for (const name of paragraphClosers) {
    const closer = name === 'hr' ? '<hr>' : `<${name}></${name}>`;
    const html = `<svg><title><p><span>${closer}</title>${smallFrame}</svg>`;
    query(fitFrames(html) === html, `HTML ${name} closes the paragraph in button scope`);
  }
  for (const [label, start, end] of [
    ['button scope', '<svg><title><p><button><div></div></button></title>', '</svg>'],
    ['object scope', '<svg><title><p><object><div></div></object></title>', '</svg>'],
    ['template scope', '<svg><title><p><template><div></div></template></title>', '</svg>'],
    ['SVG title scope', '<svg><title><p><svg><title><div></div></title></svg></title>', '</svg>'],
    ['MathML mtext scope', '<svg><title><p><math><mtext><hr></mtext></math></title>', '</svg>'],
    ['an ignored nested form', '<form><svg><title><p><form></title>', '</svg></form>'],
    ['an inline start tag', '<svg><title><p><span></span></title>', '</svg>'],
    ['a foreign start tag', '<svg><title><p><svg><section/></svg></title>', '</svg>'],
  ]) query(fitFrames(start + smallFrame + end) === start + fittedSmallFrame + end, `${label} leaves the paragraph open`);
  for (const [label, inner] of [
    ['a second heading', '<h1><p><h2></h2>'],
    ['a second list item', '<li><p><li></li>'],
    ['a definition after its term', '<dt><p><dd></dd>'],
    ['a term after its definition', '<dd><p><dt></dt>'],
  ]) {
    const html = `<svg><title>${inner}</title>${smallFrame}</svg>`;
    query(fitFrames(html) === html, `${label} closes the previous element as well as the paragraph`);
  }
  const breakoutParagraph = `<svg><title><p><svg><g><div></div></title>${smallFrame}</svg>`;
  query(fitFrames(breakoutParagraph) === breakoutParagraph, 'a breakout div closes the paragraph after leaving the nested SVG');
  const plaintext = `<svg><title><p><plaintext></plaintext></title></svg>${smallFrame}`;
  query(fitFrames(plaintext) === plaintext, 'HTML plaintext closes the paragraph and keeps all further markup literal');
  for (const name of ['div', 'p', 'section', 'li', 'table']) {
    const html = `<svg><title><${name}></title><style/></svg>${smallFrame}`;
    query(fitFrames(html) === html, `an open HTML ${name} stops the generic title end tag`);
  }
  const custom = `<svg><title><x-outer><section></x-outer></title><style/></svg>${smallFrame}`;
  query(fitFrames(custom) === custom, 'an open HTML section stops the end tag for a custom element');
  for (const [label, start, end] of [
    ['a slash in an unquoted value', '<svg><foreignObject data-value=open/>', `</foreignObject>${smallFrame}</svg>`],
    ['SVG inside annotation-xml', '<math><annotation-xml><svg><desc>', `</desc></svg>${smallFrame}</annotation-xml></math>`],
    ['a direct foreignObject end tag', '<svg><foreignObject></foreignobject><style/></svg>', ''],
    ['an explicit HTML div end tag', '<svg><title><div><section></div></title><style/></svg>', ''],
    ['a foreign end tag falling back to HTML rules', '<svg><title><span><svg></title><style/></svg>', ''],
    ['a div end tag reprocessed from SVG', '<div><svg></div>', ''],
    ['a div end tag reprocessed from nested MathML', '<div><math><mrow></div>', ''],
    ['a summary end tag reprocessed past ordinary foreign and special HTML elements', '<summary><button><svg><g></summary>', ''],
    ['a heading end tag reprocessed from SVG', '<h1><svg></h2>', ''],
    ['a formatting end tag reprocessed from SVG', '<b><section><svg></b>', ''],
    ['a table cell end tag reprocessed from an SVG integration point', '<table><tr><td><svg><title></td><![CDATA[>', ']]></tr></table>'],
    ['a special non-HTML annotation-xml blocking an end tag', '<math><mtext><span><math><annotation-xml></mtext><svg><title>', '</title></svg>'],
    ['a div breakout', '<svg><g><div>', '</div>'],
    ['a font breakout', '<math><mrow><font color=red>', '</font>'],
    ['an end-tag breakout', '<svg><g></br>', ''],
  ]) {
    query(fitFrames(start + smallFrame + end) === start + fittedSmallFrame + end, `iframe fitting follows ${label}`);
  }
  for (const html of [
    `<section><svg><section></section>${smallFrame}</svg></section>`,
    `<section><svg><title><span><svg></section>${smallFrame}</svg></span></title></svg></section>`,
    `<b><svg><title><span><svg></b>${smallFrame}</svg></span></title></svg></b>`,
    `<li><ul><svg></li>${smallFrame}</svg></ul></li>`,
    `<form><svg></form>${smallFrame}</svg>`,
    `<svg><font>${smallFrame}</font></svg>`,
    `<math><mtext><mglyph>${smallFrame}</mglyph><malignmark>${smallFrame}</malignmark></mtext></math>`,
    `<math><annotation-xml encoding=application/xml>${smallFrame}</annotation-xml></math>`,
    '<iframe width=4 height=3/></iframe>',
    '<iframe title=one\u00a0width=4 height=3></iframe>',
  ]) query(fitFrames(html) === html, `iframe fitting preserves ${html}`);

  for (const [label, prefix, fit] of [
    ['a second select start tag', '<div><select><select><svg></div>', true],
    ['a second select below optgroup and option', '<div><select><optgroup><option><select><svg></div>', true],
    ['an iframe in a customizable select', '<select><div><option>', true],
    ['a select start in iframe raw text', '<div><select><iframe><select><svg></div>', false],
    ['a foreign input below a select that blocks the div end', '<div><select><svg></div><input>', false],
    ['a textarea consuming its contents in an open select', `<select><textarea>${smallFrame}</textarea>`, true],
    ['a select scoped to a template', '<select><template><select><option></select></template>', true],
    ['a foreign select name', '<svg><select><select>', false],
    ['a select inside an SVG integration point', '<svg><foreignObject><select><select>', true],
    ['a stray cell ignored in a select outside a table', '<div><select><td></div>', true],
    ['a new cell that closes a select in a table', '<table><tr><td><select><td>', true],
    ['a row end that closes a select in a table', '<table><tr><td><select></tr>', true],
    ['a mismatched cell end in a select', '<table><tr><td><select></th>', true],
    ['a new row that replaces the previous cell', '<table><tr><td><select><tr><svg></td>', false],
    ['a column that closes the cell and its select', '<table><tr><td><select><col>', true],
    ['a template that separates a select from an outer table', '<table><select><template><select><tr>', true],
    ['a table row inside a template', '<template><tr><td><select><td>', true],
    ['a leading template column that ignores a select', '<template><col><select><select>', false],
    ['a stray table cell after a template enters body mode', '<template><div><td><svg></div>', true],
    ['a form end that leaves a div open', '<svg><foreignObject><form><div></form></foreignObject><g>', true],
    ['a form end that pops through a div inside a template', '<template><svg><foreignObject><form><div></form></foreignObject><g>', false],
    ['a form end that first implies a paragraph end', '<svg><foreignObject><form><p></form></foreignObject><g>', false],
    ['a form end that restores the surrounding foreign scope', '<svg><foreignObject><form><svg></form></foreignObject></svg>', true],
    ['a form end that restores the surrounding HTML scope', '<svg><foreignObject><widget><form><span></form></widget></foreignObject><g>', false],
    ['a second form end after an out-of-scope form end', '<svg><foreignObject><form><object></form></object></form></foreignObject><g>', true],
    ['a new form after an out-of-scope form end', '<svg><foreignObject><form><object></form></object><form><p></form></foreignObject><g>', true],
    ['a template form end that leaves the outer form pointer in place', '<svg><foreignObject><form><template></form></template><p><form></foreignObject><g>', true],
    ['a form pointer set without an open form in table mode', '<table><svg><foreignObject><form></foreignObject><g>', false],
  ]) {
    query(fitFrames(prefix + smallFrame) === prefix + (fit ? fittedSmallFrame : smallFrame), `iframe fitting follows ${label}`);
  }
  query(fitFrames('<select>' + smallFrame + '</select>') === '<select>' + fittedSmallFrame + '</select>',
    'a real iframe inside a select is fitted');
  const selectRawText = '<select><iframe><select>' + smallFrame + '</select>';
  query(fitFrames(selectRawText) === selectRawText, 'an iframe inside a select keeps nested iframe-looking text literal');
  const textarea = '<svg><foreignObject><select><textarea>';
  const textareaEnd = '</textarea></foreignObject>';
  query(fitFrames(textarea + textareaEnd + smallFrame) === textarea + textareaEnd + fittedSmallFrame,
    'a textarea leaves the select open, shielding the HTML iframe from SVG');
  query(fitFrames(textarea + smallFrame + textareaEnd + smallFrame) === textarea + smallFrame + textareaEnd + fittedSmallFrame,
    'a textarea in a select consumes iframe-looking text as RCDATA');
  const closedSelect = textarea + '</textarea></select></foreignObject>' + smallFrame;
  query(fitFrames(closedSelect) === closedSelect, 'an explicit select end lets the foreignObject end expose the SVG iframe');
  for (const [label, prefix, fit] of [
    ['a select start closes through an HTML div', '<svg><foreignObject><select><div><select></foreignObject><g>', false],
    ['input closes through an HTML div', '<svg><foreignObject><select><div><input></foreignObject><g>', false],
    ['keygen leaves the select open', '<svg><foreignObject><select><keygen></foreignObject><g>', true],
    ['an object scopes an inner select independently', '<svg><foreignObject><select><object><select></object></select></foreignObject><g>', true],
    ['a form end in a select clears the out-of-scope form pointer', '<svg><foreignObject><form><select></form></select><p><form></p></form></foreignObject><g>', true],
    ['a hidden table input leaves the select open', '<table><svg><foreignObject><select><input type=hidd&#101;n></foreignObject><g>', true],
    ['a visible table input closes the select', '<table><svg><foreignObject><select><input></foreignObject><g>', false],
    ['a second option closes the first outside a select', '<option><option></option><svg></option>', false],
    ['an optgroup closes a current option outside a select', '<option><optgroup><svg></option>', false],
    ['a new option closes the previous option in a select', '<select><option><option></option><svg></option>', false],
    ['a new option preserves the optgroup in a select', '<select><optgroup><option><option><svg></optgroup>', true],
    ['a new optgroup closes the previous group in a select', '<select><optgroup><option><optgroup></optgroup><svg></optgroup>', false],
    ['a horizontal rule closes an option and optgroup in a select', '<select><optgroup><option><hr><svg></optgroup>', false],
    ['a special child blocks an option end tag', '<select><option><div><option></option><svg></option>', false],
    ['an in-scope button start closes the first button', '<svg><foreignObject><button><div><button></button></foreignObject><g>', false],
    ['a replacement button reconstructs active formatting', '<button><nobr><button><svg></nobr>', true],
    ['a replacement button reconstructs formatting popped by a paragraph end', '<button><p><nobr></p><button><svg></nobr>', true],
    ['a replacement button leaves formatting from a closed object cleared', '<button><object><nobr></object><button><svg></nobr>', false],
    ['an SVG start reconstructs formatting popped by adoption', '<b><i></b><svg></i>', true],
    ['a select blocks a button end', '<svg><foreignObject><button><select></button></select></foreignObject><g>', true],
    ['an object blocks a button start from closing an outer button', '<svg><foreignObject><button><object><button></button></object></foreignObject><g>', true],
    ['a heading end closes an in-scope heading of a different level', '<math><mtext><h2><div></h6></mtext><mrow>', false],
    ['a heading start leaves an earlier heading below a div', '<svg><foreignObject><h1><div><h2></h2></div></foreignObject><g>', true],
    ['a nested list scopes a list-item end', '<svg><foreignObject><li><ul></li></ul></foreignObject><g>', true],
    ['a new list item closes through an address', '<svg><foreignObject><li><address><li></li></foreignObject><g>', false],
    ['a select scopes a definition end tag', '<svg><foreignObject><dd><select></dd></select></foreignObject><g>', true],
    ['a select scopes a paragraph close', '<svg><foreignObject><p><select><div></div></select></foreignObject><g>', true],
    ['a nested anchor closes the previous anchor', '<svg><foreignObject><a><a></a></foreignObject><g>', false],
    ['a nested anchor removes an out-of-scope anchor without popping the integration point', '<math><mtext><a><svg><foreignObject><a></a></mtext><mrow>', false],
    ['a replacement anchor reconstructs formatting before its SVG child', '<i><a><i><a><svg></i>', true],
    ['a replacement anchor reconstructs the suffix popped with a virtual anchor', '<p><i><a><b></p>x<a><svg></b>', true],
    ['a replacement anchor keeps the virtual prefix below a special block', '<p><i><a><b></p>x<div><a><svg></i>', true],
    ['a replacement anchor keeps the virtual prefix below an integration point', '<math><mtext><p><i><a></p>x<svg><foreignObject><a></a></mtext><mrow>', true],
    ['an object separates its anchors from outer formatting', '<svg><foreignObject><a><object><a></a></object></foreignObject><g>', true],
    ['a nested nobr closes the previous nobr', '<math><mtext><nobr><nobr></nobr></mtext><mrow>', false],
    ['a replacement nobr reconstructs formatting before its SVG child', '<i><nobr><i><nobr><svg></i>', true],
    ['a misnested formatting end preserves its special block', '<svg><foreignObject><b><div></b></foreignObject><g>', true],
    ['a select scopes an implied ruby end', '<ruby><select><option><rt><svg></option>', true],
    ['an rt preserves its rtc container', '<ruby><rtc><rp><rt><svg></rtc>', true],
  ]) {
    query(fitFrames(prefix + smallFrame) === prefix + (fit ? fittedSmallFrame : smallFrame), `iframe fitting follows ${label}`);
  }
  for (const [first, second] of [['rp', 'rt'], ['rt', 'rp'], ['rb', 'rtc'], ['rtc', 'rb']]) {
    const prefix = `<ruby><${first}><${second}><svg></${first}>`;
    query(fitFrames(prefix + smallFrame) === prefix + smallFrame, `ruby ${second} implicitly closes ${first}`);
  }
  const buttonCdata = '<svg><foreignObject><button><button></button><![CDATA[>';
  query(fitFrames(buttonCdata + smallFrame + ']]>' + smallFrame) === buttonCdata + smallFrame + ']]>' + fittedSmallFrame,
    'closing the replacement button exposes CDATA at the foreign integration point');
  const eightBlocks = '<b>' + '<div>'.repeat(8);
  query(fitFrames(eightBlocks + '</b><svg></b>' + smallFrame) === eightBlocks + '</b><svg></b>' + fittedSmallFrame,
    'the eighth adoption leaves a formatting element for a later end tag');
  query(fitFrames(eightBlocks + '<svg></b>' + smallFrame + '</b>' + smallFrame) ===
    eightBlocks + '<svg></b>' + smallFrame + '</b>' + fittedSmallFrame,
    'eight adoptions keep the stack above the last block for the next token');
  const nestedAnchor = '<a>' + '<div>'.repeat(8) + '<a></a><svg></a>';
  query(fitFrames(nestedAnchor + smallFrame) === nestedAnchor + fittedSmallFrame,
    'a nested anchor retains the clone left by the eighth adoption');
  for (const name of ['b', 'big', 'code', 'em', 'font', 'i', 's', 'small', 'strike', 'strong', 'tt', 'u']) {
    const prefix = `<p><b></p><${name}><svg></b>`;
    query(fitFrames(prefix + smallFrame) === prefix + fittedSmallFrame, `a ${name} start reconstructs formatting before becoming active`);
  }
  for (const name of ['span', 'ruby', 'x-inline']) {
    const prefix = `<p><b></p><${name}></b><svg></${name}>`;
    query(fitFrames(prefix + smallFrame) === prefix + smallFrame, `a ${name} start nests inside the reconstructed formatting`);
  }
  for (const start of ['<img>', '</br>', '<input>', '<xmp></xmp>', '<object></object>']) {
    const prefix = '<p><b></p>' + start + '<div>'.repeat(8) + '<svg></b>';
    query(fitFrames(prefix + smallFrame) === prefix + smallFrame, `${start} reconstructs formatting before the eight blocks`);
  }
  for (const [label, starts, fit] of [
    ['four identical entries', '<b>'.repeat(4), false],
    ['equivalent parsed attributes', '<b class=x title="&euro;"><B TITLE=€ CLASS=x><b title=&#128; class=x><b class=x CLASS=y title=&#x20ac>', false],
    ['a different attribute value', '<b class=x>'.repeat(3) + '<b class=y>', true],
    ['a separate marker', '<b>'.repeat(3) + '<object>' + '<b>'.repeat(3) + '</object><b class=x>', true],
  ]) {
    const prefix = '<div>' + starts + '</div><button></button></b></b></b><svg></b>';
    query(fitFrames(prefix + smallFrame) === prefix + (fit ? fittedSmallFrame : smallFrame), `Noah’s Ark reconstruction handles ${label}`);
  }
  const selectCdata = '<math><mtext><select><span><![CDATA[>';
  query(fitFrames(selectCdata + smallFrame + ']]>' + smallFrame) === selectCdata + fittedSmallFrame + ']]>' + fittedSmallFrame,
    'an HTML child of a select at a MathML integration point treats a CDATA opener as a bogus comment');
  for (const [root, start, end, child] of [
    ['svg', 'title', 'title', 'g'],
    ['svg', 'desc', 'desc', 'g'],
    ['svg', 'foreignObject', 'foreignObject', 'g'],
    ['math', 'mtext', 'mtext', 'mrow'],
    ['math', 'annotation-xml encoding=TEXT/HTML', 'annotation-xml', 'mrow'],
    ['math', 'annotation-xml encoding=application/xhtml+xml', 'annotation-xml', 'mrow'],
  ]) {
    for (const [label, data] of [['text', 'x'], ['whitespace', ' \t\n'], ['empty', '']]) {
      const prefix = `<${root}><${start}><p><b></p><![CDATA[${data}]]></${end}><${child}>`;
      query(fitFrames(prefix + smallFrame) === prefix + (data ? fittedSmallFrame : smallFrame),
        `${label} CDATA at ${start} follows HTML character rules`);
    }
  }
  for (const [contents, fit] of [['<b><object>', true], ['<b><object><marquee>', false], ['<b><object></object>', false], ['<b>', false]]) {
    const prefix = `<template>${contents}</template><svg></b>`;
    query(fitFrames(prefix + smallFrame) === prefix + (fit ? fittedSmallFrame : smallFrame),
      `a template end clears one marker after ${contents}`);
  }
  const evictedMember = '<p><b x=a><i><b x=a><b x=a></p><span><b x=a></b></b></b><svg></b>';
  query(fitFrames(evictedMember + smallFrame) === evictedMember + fittedSmallFrame,
    'Noah’s Ark leaves the evicted virtual member on the open stack for its generic end tag');
  const splitSlice = '<p><b><i></p><span></span><svg><title></b></title><g>' + smallFrame + '</g></svg></i><svg></b>';
  query(fitFrames(splitSlice + smallFrame) === splitSlice + fittedSmallFrame,
    'an out-of-scope end leaves a slice intact and later closes preserve its prefix');

  for (const [label, prefix, fit] of [
    ['a table start replaces an open table', '<svg><foreignObject><table><tr><table></table></foreignObject><g>', false],
    ['a table start nests inside a cell', '<svg><foreignObject><table><tr><td><table></table></foreignObject><g>', true],
    ['a table start nests inside a caption', '<svg><foreignObject><table><caption><table></table></foreignObject><g>', true],
    ['a caption start replaces an open caption', '<table><caption><svg><foreignObject><caption><svg></caption>', true],
    ['a column start implicitly closes a caption', '<table><caption><svg><foreignObject><col><svg></caption>', false],
    ['colgroup implicitly closes before the next HTML element', '<table><colgroup><a><svg></a>', true],
    ['colgroup close restores table mode', '<table><colgroup></colgroup><svg></table>', true],
    ['colgroup survives whitespace references and a stray col end', '<template><colgroup>&Tab;&#x20;<!-- gap --></col><col></colgroup><col><template><div></template>', true],
    ['a new th closes the current td and its MathML child', '<table><tr><td><math><mtext><th>', true],
    ['an end tag for the previous td cannot pop a th', '<table><tr><td><th><svg></td>', false],
    ['a cell end stays within a nested table', '<table><td><table><svg></td>', false],
    ['a cell end stays within a template', '<table><td><template><svg></td>', false],
    ['a row end closes the current cell', '<table><tr><td><svg></tr>', true],
    ['a row end needs an actual row inside a template', '<template><td><svg></tr>', false],
    ['a row start closes the current cell and row', '<table><tr><td><svg><foreignObject><tr><svg></td>', false],
    ['a row-group end needs the requested group in scope', '<table><tr><svg></thead>', false],
    ['a row-group end in scope closes the row and cell', '<table><thead><tr><td><svg></thead>', true],
    ['a thead start replaces a tfoot and its row and cell', '<table><tfoot><tr><td><svg><foreignObject><thead><svg></tfoot>', false],
    ['a tbody start replaces a thead', '<table><thead><tr><svg><foreignObject><tbody><svg></thead>', false],
    ['a tfoot start replaces a tbody', '<table><tbody><tr><svg><foreignObject><tfoot><svg></tbody>', false],
    ['a table end closes a template caption without an open table', '<template><caption><svg></table>', true],
    ['a table end closes through a column group', '<svg><foreignObject><table><colgroup></table></foreignObject><g>', false],
  ]) {
    query(fitFrames(prefix + smallFrame) === prefix + (fit ? fittedSmallFrame : smallFrame), `iframe fitting follows ${label}`);
  }
  for (const name of ['caption', 'col', 'colgroup', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr']) {
    const prefix = `<div><${name}><svg></div>`;
    query(fitFrames(prefix + smallFrame) === prefix + fittedSmallFrame, `a stray ${name} tag leaves the HTML scope open`);
  }
  const formCdata = '<svg><foreignObject><form><div></form><![CDATA[>';
  const cdataEnd = `]]>${fittedSmallFrame}`;
  query(fitFrames(formCdata + smallFrame + ']]>' + smallFrame) === formCdata + fittedSmallFrame + cdataEnd,
    'an HTML div retained after a form end treats a CDATA opener as a bogus comment');
  query(fitFrames('<template>' + formCdata + smallFrame + ']]>' + smallFrame) === '<template>' + formCdata + smallFrame + cdataEnd,
    'a template form end exposes the SVG integration point’s CDATA');

  for (const [attributes, width] of [
    ['width="&#49;6" height="&#x39;"', 16],
    ['width="16&#x;" height=9', 0],
    ['width=&#49&#X36 height=&#57', 16],
    ['width="&Tab;&ThickSpace;16&period;5&#112;&#x78;&nbsp" height="&#57;&NewLine;"', 16.5],
    ['width=&emsp13;16&nbsp&#x20; height=9', 16],
    ['width="&nbsp16" height=9', 0],
    ['width="16&nbsp=1" height=9', 0],
    ['width="16&Period;5" height=9', 0],
    ['width="&amp;#49;6" height=9', 0],
    ['width="16&#x80;" height=9', 0],
    ['width="16&#x110000;" height=9', 0],
  ]) {
    const tag = `<iframe ${attributes}`;
    const expected = width ? `${tag} style="aspect-ratio: ${width} / 9; height: auto;"></iframe>` : `${tag}></iframe>`;
    query(fitFrames(`${tag}></iframe>`) === expected, `iframe fitting uses decoded dimensions in ${attributes}`);
  }
  for (const attributes of ["title=Bob's", 'title=Bob"s', 'title=one\u00a0two']) {
    query(fitFrames(`<iframe ${attributes} width=4 height=3></iframe>`) === fittedSmallFrame.replace('<iframe ', `<iframe ${attributes} `), `iframe fitting preserves ${attributes}`);
  }
  const quoted = `<div title\t=\n\f\r '${smallFrame}'></div>`;
  query(fitFrames(quoted + smallFrame) === quoted + fittedSmallFrame, 'ASCII whitespace is allowed around an attribute equals sign');
  query(fitFrames('<iframe width=4 height=3 /></iframe>') === fittedSmallFrame.replace('></iframe>', ' /></iframe>'), 'iframe fitting retains a separate self-closing slash');
  const script = '<sCrIpT>const tag = "<iframe width=1 height=1>";</scripture></ScRiPt >';
  query(fitFrames(`${script}${frame}></iframe>`) === `${script}${frame} style="${fit}"></iframe>`, 'iframe fitting resumes after the matching raw-text close');
  const escapedScript = '<script>const a="<!--<script></script><iframe width=4 height=3></iframe>";</script>';
  query(fitFrames(escapedScript) === escapedScript, 'iframe fitting leaves the script string intact after a double-escaped close');
  for (const escape of ['<!-->', '<!--->', '<!--<script>-->', '<!--<ScRiPt ></sCrIpT/>-->']) {
    const raw = `<script>${escape}<script></script>`;
    query(fitFrames(`${raw}${frame}></iframe>`) === `${raw}${frame} style="${fit}"></iframe>`, `${escape} returns to script data before the outer close`);
  }
  for (const name of ['style', 'script']) {
    for (const quote of ['"', "'"]) {
      const raw = `<${name}></${name} x=${quote}><iframe width=4 height=3></iframe>${quote}>`;
      const html = `${raw}${frame}></iframe>`;
      query(fitFrames(html) === `${raw}${frame} style="${fit}"></iframe>`, `iframe fitting skips a ${quote}-quoted ${name} closing attribute and resumes after the tag`);
    }
    const raw = `<${name}></${name} x=Bob's>`;
    query(fitFrames(raw + smallFrame) === raw + fittedSmallFrame, `iframe fitting handles an unquoted apostrophe on a ${name} end tag`);
  }
  const unfinishedQuote = '<script></script x="><iframe width=4 height=3></iframe>';
  query(fitFrames(unfinishedQuote) === unfinishedQuote, 'an unfinished quoted raw-text close stays literal');
  for (const [label, prefix, token, suffix] of [
    ['unfinished raw-text closes', '<script>', '</script ', ''],
    ['repeated double-escaped script markers', '<script>', '<!--<script></script>', `-->${smallFrame}</script>`],
    ['unmatched closes in foreign content', '<svg>', '<g></missing>', '</svg>'],
    ['foreign names in HTML end tags', '<svg><title>', '<span></title>', '</title></svg>'],
    ['HTML end tags blocked by a special element', '<svg><title><x-outer><div>', '<span></x-outer></missing>', '</div></x-outer></title></svg>'],
    ['paragraph closers blocked by button scope', '<svg><title><p><button>', '<span><div></div>', '</button></title></svg>'],
    ['a form end beneath many open descendants', '<form>', '<div>', '</form>'],
    ['repeated form ends leaving descendants open', '', '<form><div></form>', ''],
    ['select scope checks below many descendants', '<select><object>', '<span><input><select></select>', '</object></select>'],
    ['implicit row and cell ends', '<table>', '<tr><td><p><svg><foreignObject>', '</table>'],
  ]) {
    const sizes = [18, 36, 72];
    const inputs = sizes.map((kib) => {
      const size = kib * 1024;
      const html = `${prefix}${token.repeat(Math.floor(size / token.length)).padEnd(size)}${suffix}`;
      query(fitFrames(html) === html, `iframe fitting leaves ${label} literal at ${kib} KiB`);
      return html;
    });
    const { cpu: elapsed, baselines: [baseline] } = medianRunTimes(fitFrames, inputs);
    const timings = sizes.map((kib, i) => `${kib} KiB ${elapsed[i].toFixed(3)} ms`).join(', ');
    const budget = Math.min(6 * baseline + 0.25, 100);
    query(elapsed[2] < budget, `linear scan for ${label} (${timings}, largest budget ${budget.toFixed(3)} ms)`);
  }
  const formattingSizes = [1000, 2000, 4000, 8000];
  const adoptionInputs = formattingSizes.map((blocks) => {
    const html = '<b>' + '<div>'.repeat(blocks) + '</b>'.repeat(blocks / 8 + 1);
    const probe = html + '<svg></b>' + smallFrame;
    query(fitFrames(probe) === probe, `repeated adoption closes formatting across ${blocks} blocks`);
    return html;
  });
  const { cpu: adoptionTimes, baselines: [adoptionBaseline] } = medianRunTimes(fitFrames, adoptionInputs);
  const adoptionTimings = formattingSizes.map((blocks, i) => `${blocks} blocks ${adoptionTimes[i].toFixed(3)} ms`).join(', ');
  query(adoptionTimes[3] < 100 && adoptionTimes[3] < 12 * adoptionBaseline + 0.5,
    `linear scan for repeated adoptions (${adoptionTimings})`);
  const partialSlices = (size, tail) => {
    const members = (name) => Array.from({ length: size }, (_, i) => `<${name} x=${i}>`).join('');
    return '<p><i x=first>' + members('b') + members('i') + '</p>' + `<div>x</b>${tail}</div>`.repeat(size);
  };
  for (const [label, tail] of [['reconstruction', ''], ['formatting eviction', '<i>']]) {
    const inputs = [1000, 8000].map((size) => partialSlices(size, tail));
    const { cpu: [, large], baselines: [baseline] } = medianRunTimes(fitFrames, inputs);
    query(inputs.every((html) => fitFrames(html) === html) && large < 16 * baseline + 0.5,
      `repeated partial closes with ${label} scale linearly (${(large / baseline).toFixed(2)}x CPU for 8x the input)`);
  }
  const anchorPrefixes = formattingSizes.map((size) =>
    '<p>' + Array.from({ length: size }, (_, i) => `<i x=${i}>`).join('') + '</p>');
  for (const [label, cycle] of [
    ['a plain div', '<div>x<a></div>'],
    ['a nested div', '<div>x<div><a></div></div>'],
    ['a button', '<div>x<button><a></button></div>'],
    ['an SVG integration point', '<div>x<svg><foreignObject><p><a></p></foreignObject></svg></div>'],
  ]) {
    const inputs = anchorPrefixes.map((prefix, i) => {
      const html = prefix + cycle.repeat(formattingSizes[i]), probe = html + '<svg></i>';
      query(fitFrames(probe + smallFrame) === probe + fittedSmallFrame,
        `repeated anchors in ${label} keep earlier formatting at ${formattingSizes[i]} anchors`);
      return html;
    });
    const { cpu: elapsed, baselines: [baseline] } = medianRunTimes(fitFrames, inputs);
    const timings = formattingSizes.map((size, i) =>
      `${size} anchors ${elapsed[i].toFixed(3)} ms (${(elapsed[i] / baseline).toFixed(3)}x)`).join(', ');
    query(elapsed[3] < 16 * baseline + 0.5, `linear scan for repeated anchors in ${label} (${timings})`);
  }
  query(fitFrames(`${frame} style=color:red></iframe>`) === `${frame} style="${fit} color:red"></iframe>`, 'iframe fitting retains an unquoted style as the effective style');
  query(fitFrames(`${frame} style=--name:Bob"s></iframe>`) === `${frame} style="${fit} --name:Bob&quot;s"></iframe>`, 'iframe fitting preserves a literal double quote in an unquoted style');
  query(fitFrames(`${frame} src=https://example.org/?a=b></iframe>`) === `${frame} src=https://example.org/?a=b style="${fit}"></iframe>`, 'iframe fitting preserves an unquoted query string');
  query(fitFrames(`${frame} style="--value:$&"></iframe>`) === `${frame} style="${fit} --value:$&"></iframe>`, 'iframe fitting preserves literal replacement characters in CSS');
  query(fitFrames(`${frame} title=' style="width:50%" '></iframe>`) === `${frame} title=' style="width:50%" ' style="${fit}"></iframe>`, 'iframe fitting leaves style text inside a different attribute alone');
};
