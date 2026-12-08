import { rewriteExportPageLinks } from '../../../app/src/export-page-links.js';
import { medianRunTimes } from '../../lib/case-timing.mjs';

const contactLink = '<a href="/contact">Contact</a>';
const contactFiles = new Map([['contact', 'Contact.html']]);
const inForeignObject = (html, link = '{link}') =>
  `<svg><foreignObject>${html}</foreignObject><style>${link}</style></svg>`;
const reconstructed = '<a><p><b><div></div><button><svg></a></button>';
const impliedCloses = [
  ['successive list items', '<li><li></li>'],
  ['list item across address, div and paragraph', '<li><address><div><p><li></li>'],
  ['successive description items', '<dd><dt></dt>'],
  ['description item closes the latest dd or dt', '<dt><address><dd></dd>'],
  ['nested buttons', '<button><button></button>'],
  ['center closes a paragraph', '<p><center></center>'],
  ['ignored table-only tags in body', '<td><th><caption><tbody><tr>'],
  ['ruby text generates implied end tags', '<ruby><rb><rt><rtc><rp><rt></rt></rtc></ruby>'],
  ['table start closes the previous table', '<table><table></table>'],
  ['row start closes the previous row and cell', '<table><tr><td><tr><td></table>'],
  ['section start closes the previous section', '<table><tbody><tr><td><tfoot><tr><th></tfoot></table>'],
  ['cell start closes the caption', '<table><caption><td></table>'],
  ['column group ends on row start', '<table><col><tr><td></table>'],
  ['column group ends on non-whitespace text', '<table><colgroup>X<tr><td></table>'],
  ['a cell marker discards formatting from the previous cell', '<table><td><b><th></table>'],
];
const selectCloses = [
  ['select start closes a select', '<select><select>'],
  ['input start closes a select', '<select><div><input>'],
  ['option and hr starts close implied children', '<select><optgroup><option><option><hr></select>'],
];

export const htmlFixtures = [
  ...['style', 'title', 'script'].map((tag) => [`self-closing SVG ${tag}`, `<svg><${tag}/></svg>`]),
  ...['style', 'title', 'textarea', 'iframe', 'xmp', 'script', 'noembed', 'noframes', 'noscript', 'plaintext'].map((tag) =>
    [`SVG ${tag} contents`, `<svg><${tag}>{link}</${tag}></svg>`]),
  ['SVG CDATA', '<svg><![CDATA[{inert}]]></svg>'],
  ['CDATA after a greater-than sign in plain SVG', '<svg><g><![CDATA[> {inert}]]></g></svg>'],
  ['foreignObject style', '<svg><foreignObject><style>{inert}</style></foreignObject></svg>'],
  ...['noembed', 'noframes', 'noscript'].map((tag) => [`foreignObject ${tag} contents`,
    `<svg><foreignObject><${tag}>{inert}</${tag}></foreignObject></svg>`]),
  ['foreignObject plaintext to EOF',
    '<svg><foreignObject>{link}<plaintext>{inert}</plaintext>{inert}</foreignObject></svg>', false],
  ['foreignObject HTML end tags', '<svg><foreignObject><div></svg></div></foreignObject><style/>{link}</svg>'],
  ['foreignObject script data', '<svg><foreignObject><script><!--<script></script>{inert}</script></foreignObject></svg>'],
  ...[
    ['svg', 'foreignObject', ''], ['svg', 'desc', ''], ['svg', 'title', ''],
    ['math', 'mtext', ''], ['math', 'annotation-xml', ' encoding="text/html"'],
  ].map(([root, tag, attr]) => [`CDATA in ${root} ${tag}`,
    `<${root}><${tag}${attr}><![CDATA[> {inert}</${tag}></${root}><style>]]></${tag}><style>{link}</style></${root}>`]),
  ['unterminated CDATA in SVG title', '<svg><title><![CDATA[> {inert}</title></svg>{inert}', false],
  ['bogus CDATA comment in HTML child of SVG foreignObject',
    '<svg><foreignObject><span><![CDATA[> {link}]]></span></foreignObject></svg>'],
  ...['foreignObject', 'desc', 'title'].map((tag) => [`${tag} end tag under an HTML child`,
    `<svg><${tag}><span></${tag}><style>{inert}</style></span></${tag}><style>{link}</style></svg>`]),
  ['foreign end tag crosses a foreign integration point', '<svg><g><title></g><style>{link}</style></svg>'],
  ['generic HTML end tag stops at a special element',
    '<svg><foreignObject><x-wrap><div></x-wrap></foreignObject><style>{inert}</style></div></x-wrap></foreignObject></svg>'],
  ['generic HTML end tag can close across non-special foreign elements',
    '<svg><foreignObject><x-wrap><svg><g></x-wrap></foreignObject><style>{link}</style></svg>'],
  ['foreign anchor end tag returns to SVG after closing the integration point',
    '<svg><foreignObject><a><div><svg></a></div></foreignObject><style>{link}</style></svg>'],
  ['foreign anchor end tag adopts across an HTML block',
    '<svg><foreignObject><a><div><svg></a><style>{inert}</style></div></foreignObject><style>{link}</style></svg>'],
  ['foreign anchor end tag adopts across multiple HTML blocks',
    '<svg><foreignObject><a><section><span><div><svg></a><style>{inert}</style></div></section>'
    + '</foreignObject><style>{link}</style></svg>'],
  ['anchor adoption preserves intervening active formatting',
    '<svg><foreignObject><a><b><span><div><svg></a></div></foreignObject><style>{inert}</style>'
    + '</b></foreignObject><style>{link}</style></svg>'],
  ['anchor adoption retains formatting reconstructed at a button',
    inForeignObject(reconstructed, '{inert}') + '</b></foreignObject></svg>{link}'],
  ['text reconstructs formatting after a scoped close',
    '<svg><foreignObject><div><b></div>X</foreignObject><style>{inert}</style></b></foreignObject><style>{link}</style></svg>'],
  ['foreign anchor match wins before HTML adoption',
    '<svg><foreignObject><a><div><svg><a></a><style>{link}</style></svg></div></a></foreignObject><style>{link}</style></svg>'],
  ['foreign integration point bounds HTML anchor adoption',
    '<svg><foreignObject><a><div><svg><title></a></title><style>{link}</style></svg></div></a></foreignObject></svg>'],
  ['scoped HTML end tag closes across a special element in scope',
    '<svg><foreignObject><div><section></div></foreignObject><style>{link}</style></svg>'],
  ['table end tag closes implied table children in scope',
    '<svg><foreignObject><table><tbody><tr><td>Cell</table></foreignObject><style>{link}</style></svg>'],
  ['template end tag closes an open HTML child',
    '<svg><foreignObject><template><div></template></foreignObject><style>{link}</style></svg>'],
  ['select end tag closes past ignored HTML start tags',
    '<svg><foreignObject><select><div>Option</select></foreignObject><style>{link}</style></svg>'],
  ['form end tag leaves its HTML child open',
    '<svg><foreignObject><form><div></form></foreignObject><style>{inert}</style></div></foreignObject></svg>'],
  ...['basefont', 'bgsound', 'frame'].map((tag) => [`foreignObject with HTML ${tag}`,
    `<svg><foreignObject><${tag}></foreignObject><style>{link}</style></svg>`]),
  ['unquoted slash in SVG attribute', '<svg><foreignObject data-note=x/><style>{inert}</style></foreignObject></svg>'],
  ['quoted SVG attribute followed by slash', '<svg><foreignObject data-note="x"/><style>{link}</style></svg>'],
  ['self-closing SVG root followed by HTML style', '<svg/><style>{inert}</style>'],
  ['HTML breakout from SVG', '<svg><g><div><style>{inert}</style></div></g></svg>'],
  ...['desc', 'title'].map((tag) => [`SVG ${tag} integration`, `<svg><${tag}><style>{inert}</style></${tag}></svg>`]),
  ...['mi', 'mo', 'mn', 'ms', 'mtext'].map((tag) =>
    [`MathML ${tag} integration`, `<math><${tag}><style/>{inert}</style></${tag}></math>`]),
  ['CDATA in MathML mglyph', '<math><mtext><mglyph><![CDATA[> {inert}]]></mglyph></mtext></math>'],
  ['MathML integration point end tag under an HTML child',
    '<math><mi><span></mi><style>{inert}</style></span></mi><style>{link}</style></math>'],
  ['non-HTML annotation-xml bounds a generic end tag',
    '<svg><foreignObject><x-wrap><math><annotation-xml></x-wrap><style>{link}</style></math></x-wrap></foreignObject></svg>'],
  ['MathML mglyph inside mtext', '<math><mtext><mglyph><style>{link}</style></mglyph></mtext></math>'],
  ...['TEXT/HTML', 'application/xhtml+xml', 'text&#47;html', 'TEXT&#X2f;HTML', 'text&sol;html', 'application/xhtml&plus;xml',
    'tex&#116&#0000047;html'].map((encoding) => [`MathML annotation-xml with ${encoding}`,
    `<math><annotation-xml encoding="${encoding}"><style>{inert}</style></annotation-xml></math>`]),
  ...['application/xml', 'text&SOL;html', 'text&solhtml', 'text&amp;#47;html', 'text&#x110000;html'].map((encoding) =>
    [`non-HTML MathML encoding ${encoding}`, `<math><annotation-xml encoding="${encoding}"><style>{link}</style></annotation-xml></math>`]),
  ['only the first encoding attribute counts',
    '<math><annotation-xml encoding="application/xml" ENCODING="text&sol;html"><style>{link}</style></annotation-xml></math>'],
  ['implied paragraph end in MathML annotation-xml',
    '<math><annotation-xml encoding="text&sol;html"><p><p></p></annotation-xml><style>{link}</style></math>', false],
  ['a heading start closes the current HTML heading in MathML annotation-xml',
    '<math><annotation-xml encoding="text/html"><h1><h2></h2></annotation-xml><style>{link}</style></math>'],
  ['a heading start leaves a heading open under an intervening HTML node',
    '<math><annotation-xml encoding="text/html"><h1><div><h2></h2></div></annotation-xml><style>{inert}</style>'
    + '</h1></annotation-xml><style>{link}</style></math>'],
  ['block start closes a paragraph in SVG foreignObject',
    '<svg><foreignObject><p><div></div></foreignObject><style>{link}</style></svg>'],
  ['raw text start closes a paragraph in SVG foreignObject',
    '<svg><foreignObject><p><xmp>{inert}</xmp></foreignObject><style>{link}</style></svg>'],
  ['a button bounds implied paragraph closure in SVG foreignObject',
    '<svg><foreignObject><p><button><p></button></foreignObject><style>{inert}</style></p></foreignObject><style>{link}</style></svg>'],
  ['a MathML integration point bounds implied paragraph closure',
    '<svg><foreignObject><p><math><mtext><p></p></mtext></math></foreignObject><style>{inert}</style></p></foreignObject><style>{link}</style></svg>'],
  ...impliedCloses.map(([name, html]) => [name, inForeignObject(html)]),
  ['an intervening special element bounds implied list item closure',
    inForeignObject('<li><section><li></li></section>', '{inert}') + '</li></foreignObject></svg>{link}'],
  ['a nested form start is ignored before it can close a paragraph',
    '<svg><foreignObject><form><x-wrap><p><form><span></form></x-wrap></foreignObject><style>{inert}</style>'
    + '</span></p></x-wrap></foreignObject><style>{link}</style></svg>'],
  ['a mismatched cell end leaves the current cell and SVG open',
    inForeignObject('<table><tr><td><th><svg></td><style>{link}</style></svg></table>')],
  ...selectCloses.map(([name, html]) => [`customizable select: ${name}`, inForeignObject(html)]),
  ['customizable select: textarea preserves the select',
    '<svg><foreignObject><select><textarea>{inert}</textarea></foreignObject><style>{inert}</style>'
    + '</select></foreignObject><style>{link}</style></svg>'],
  ['customizable select: select bounds a scoped div end tag',
    '<svg><foreignObject><div><select></div><input></foreignObject><style>{inert}</style>'
    + '</div></foreignObject><style>{link}</style></svg>'],
  ['customizable select: content under a select can enter SVG',
    '<svg><foreignObject><select><svg><style>{link}</style></svg></select></foreignObject></svg>'],
  ['customizable select: hidden input processed in table preserves the select',
    inForeignObject('<table><select><input type="hidd&#101;n"><svg></select><style>{inert}</style></svg></table>')],
  ['a same-name foreign tag below the last HTML node stays open',
    '<svg><g><foreignObject><span><svg><path></g></path></svg></span></foreignObject><style>{link}</style></g></svg>'],
  ['SVG in MathML annotation-xml', '<math><annotation-xml><svg><title><style>{inert}</style></title></svg></annotation-xml></math>'],
].map(([name, prefix, trailingLink = true]) => {
  const after = (path) => {
    const link = contactLink.replace('/contact', path);
    return prefix.replaceAll('{inert}', contactLink).replaceAll('{link}', link) + (trailingLink ? link : '');
  };
  return { name, html: after('/contact'), after };
});

export default ({ query, report = () => {} }) => {
  const same = (got, want, what) => query(got === want, `${what} (got ${JSON.stringify(got)})`);
  same(rewriteExportPageLinks(`<!-- ${contactLink} --!>${contactLink}`, contactFiles),
    `<!-- ${contactLink} --!>${contactLink.replace('/contact', 'Contact.html')}`,
    'Export HTML preserves links inside bang-closed comments');
  const inertAnchor = "<a href='/contact'>";
  const linkedContact = contactLink.replace('/contact', 'Contact.html');
  for (const prefix of ['<?x', '<!x', '</?x']) {
    const bogusComment = `${prefix} ${inertAnchor}`;
    same(rewriteExportPageLinks(bogusComment + contactLink, contactFiles), bogusComment + linkedContact,
      `export preserves the bogus comment at ${prefix} and rewrites the following link`);
  }
  const doubleEscapedScript = `<script>const a = "<!--<script></script>${inertAnchor}";</script>`;
  for (const [name, script] of [
    ['inner script end tag', doubleEscapedScript],
    ['double escape with a mixed-case name and slash delimiter', `<script><!--<ScRiPt/></sCrIpT/>${inertAnchor}</script>`],
    ['dash-dash exit from double-escaped data', `<script><!--<script>--></script>`],
    ['dash-dash exit after the escape opener', `<script><!--><script></script>`],
    ['escape opener with an extra dash', `<script><!---><script></script>`],
    ['nonmatching script name', `<script><!--<scripture></script>`],
    ['quoted attribute on the outer end tag', `<script><!--<script></script></script data-note='> ${contactLink}'>`],
  ]) {
    same(rewriteExportPageLinks(script + contactLink, contactFiles), script + linkedContact,
      `export keeps script markup intact and rewrites the following link after ${name}`);
  }

  for (const { name, html, after } of htmlFixtures) {
    same(rewriteExportPageLinks(html, contactFiles), after('Contact.html'), `flat export rewrites active links around ${name}`);
  }

  const bareLink = '<a HREF=/contact?from=form#hours>Contact hours</a>';
  const padded = `<div${' '.repeat(8000)}>${bareLink}</div>`;
  query(rewriteExportPageLinks(padded, contactFiles) === padded.replace('/contact', 'Contact.html'),
    'export preserves long tag whitespace and rewrites the following link');
  const scanTimes = Array.from({ length: 5 }, () => {
    const start = performance.now();
    for (let i = 0; i < 10; i++) rewriteExportPageLinks(padded, contactFiles);
    return (performance.now() - start) / 10;
  }).sort((a, b) => a - b);
  query(scanTimes[2] < 2, `export scans 8000 trailing spaces in under 2 ms (median ${scanTimes[2].toFixed(3)} ms)`);

  const depths = [1000, 2000, 4000, 8000];
  for (const [name, opening, closing] of [
    ['absent foreign tag', '<svg>', '</svg>'],
    ['foreign tag beneath an HTML node', '<svg><a><foreignObject><span><svg>', '</svg></span></foreignObject></a></svg>'],
  ]) {
    const inputs = depths.map((depth) => opening + '<g>'.repeat(depth) + '</a>'.repeat(depth) + '<style>'
      + contactLink + '</style>' + '</g>'.repeat(depth) + closing);
    const rewrite = (html) => rewriteExportPageLinks(html, contactFiles);
    for (const html of inputs) {
      same(rewrite(html), html.replace('/contact', 'Contact.html'), `flat export preserves the SVG link after ${name} end tags`);
    }
    const medians = medianRunTimes(rewrite, inputs, 8);
    const timings = depths.map((depth, i) => `${depth} tags in ${medians[i].toFixed(3)} ms`).join(', ');
    report(`${name}: ${timings}`);
    query(medians[3] < medians[0] * 16, `export scales linearly through ${name} end tags (${timings})`);
  }

  const forAdoption = (n) => inForeignObject('<a>' + '<div>'.repeat(n) + '</a>'.repeat(n / 8 + 1) + '</div>'.repeat(n));
  const transitions = inForeignObject(reconstructed, '{inert}') + '</b></foreignObject></svg>'
    + inForeignObject('<li><li></li><dd><dt></dt><button><button></button><p><center></center>'
      + '<table><tr><td><th><svg></td><style>{link}</style></svg></table><select><select><select><input>');
  for (const [name, fixture, repeats] of [
    ['repeated anchor adoption', forAdoption, 8],
    ['formatting, implicit closures and select transitions', (n) => transitions.repeat(n / 8), 4],
  ]) {
    const inputs = depths.map((n) => fixture(n).replaceAll('{inert}', contactLink).replaceAll('{link}', contactLink));
    const rewrite = (html) => rewriteExportPageLinks(html, contactFiles);
    for (const [i, size] of depths.entries()) {
      const expected = fixture(size).replaceAll('{inert}', contactLink).replaceAll('{link}', linkedContact);
      query(rewrite(inputs[i]) === expected, `export rewrites active links for ${name} at ${size}`);
    }
    const medians = medianRunTimes(rewrite, inputs, repeats);
    const timings = depths.map((depth, i) => `${depth} in ${medians[i].toFixed(3)} ms`).join(', ');
    report(`${name}: ${timings}`);
    query(medians[3] < medians[0] * 16, `export scales linearly through ${name} (${timings})`);
  }
};
