import { embedPlayer } from '../../../app/src/embed-players.js';
import { embedVideo } from '../../../app/src/render.js';
import { bgVideoLink } from '../../../app/src/section-bg-video-link.js';
import { postName } from '../../../app/src/embed-posts.js';
import { fitFrames } from '../../../app/src/embed-fit.js';
import { stillOf } from '../../../app/src/embed-still.js';
import { morePlayer } from '../../../app/src/embed-more.js';
import { VIDEO_LINK_SCRIPT } from '../../../app/src/video-link.js';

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
    ['an iframe start ignored in select mode', `<select>${smallFrame}</select>`, true],
    ['a select start after an ignored iframe start', '<div><select><iframe><select><svg></div>', true],
    ['an input that closes a select', '<div><select><svg></div><input>', true],
    ['a textarea reprocessed after closing a select', `<select><textarea>${smallFrame}</textarea>`, true],
    ['a select scoped to a template', '<select><template><select><option></select></template>', false],
    ['a foreign select name', '<svg><select><select>', false],
    ['a select inside an SVG integration point', '<svg><foreignObject><select><select>', true],
    ['a stray table cell in a select outside a table', '<div><select><td></div>', false],
    ['a new cell that closes a select in a table', '<table><tr><td><select><td>', true],
    ['a row end that closes a select in a table', '<table><tr><td><select></tr>', true],
    ['a cell end outside the select’s table scope', '<table><tr><td><select></th>', false],
    ['a new row that replaces the previous cell', '<table><tr><td><select><tr><svg></td>', false],
    ['a column that leaves a select open', '<table><tr><td><select><col>', false],
    ['a template that separates a select from an outer table', '<table><select><template><select><tr>', false],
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
  ]) {
    const sizes = [18, 36, 72];
    const elapsed = sizes.map((kib) => {
      const size = kib * 1024;
      const html = `${prefix}${token.repeat(Math.floor(size / token.length)).padEnd(size)}${suffix}`;
      query(fitFrames(html) === html, `iframe fitting leaves ${label} literal at ${kib} KiB`);
      // Compare batches of scans so the scaling check is less sensitive to timer noise.
      const rounds = 20, samples = [];
      for (let batch = 0; batch < 3; batch++) {
        const started = performance.now();
        for (let i = 0; i < rounds; i++) fitFrames(html);
        samples.push((performance.now() - started) / rounds);
      }
      return Math.min(...samples);
    });
    const timings = sizes.map((kib, i) => `${kib} KiB ${elapsed[i].toFixed(3)} ms`).join(', ');
    query(elapsed[2] < 100 && elapsed[2] < 6 * elapsed[0] + 0.1, `linear scan for ${label} (${timings})`);
  }
  query(fitFrames(`${frame} style=color:red></iframe>`) === `${frame} style="${fit} color:red"></iframe>`, 'iframe fitting retains an unquoted style as the effective style');
  query(fitFrames(`${frame} style=--name:Bob"s></iframe>`) === `${frame} style="${fit} --name:Bob&quot;s"></iframe>`, 'iframe fitting preserves a literal double quote in an unquoted style');
  query(fitFrames(`${frame} src=https://example.org/?a=b></iframe>`) === `${frame} src=https://example.org/?a=b style="${fit}"></iframe>`, 'iframe fitting preserves an unquoted query string');
  query(fitFrames(`${frame} style="--value:$&"></iframe>`) === `${frame} style="${fit} --value:$&"></iframe>`, 'iframe fitting preserves literal replacement characters in CSS');
  query(fitFrames(`${frame} title=' style="width:50%" '></iframe>`) === `${frame} title=' style="width:50%" ' style="${fit}"></iframe>`, 'iframe fitting leaves style text inside a different attribute alone');
};
