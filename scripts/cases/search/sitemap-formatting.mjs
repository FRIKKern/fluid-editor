import { pageImages } from '../../../app/src/sitemap-images.js';

const foster = (inside, cells = '<img src=a>') =>
  `<table><td>${cells}</tr><svg><foreignObject>${inside}</foreignObject><style><img src=b>`;
const detachedBold = '<p><b></p>';
const matchingBold = '<b TITLE="&amp;" class=x><B class=x title="&"><b class=x title=&#38;><b title="&" class=x>';

export const cdataOrders = [
  ['svg', 'title', ''],
  ['svg', 'desc', ''],
  ['svg', 'foreignObject', ''],
  ['math', 'mtext', ''],
  ['math', 'annotation-xml', ' encoding="application/xhtml+xml"'],
].flatMap(([root, point, attrs]) => ['x', ' \t\n', ''].map(text => [
  `CDATA ${JSON.stringify(text)} at ${point}`,
  `<${root}><${point}${attrs}>${detachedBold}<![CDATA[${text}]]></${point}><style><img src=a>`,
  text ? [] : ['a'],
]));

export const templateMarkerOrders = [
  ['A template end clears the newest object marker and retains bold', '<template><b><object></template>', []],
  ['A template end clears the formatting after the newest object marker', '<template><object><i></template>', ['a']],
  ['A template end clears its own marker when no newer marker exists', '<template><b></template>', ['a']],
  ['A template end clears one marker when two objects are open', '<template><object><b><object></template>', []],
].map(([label, inside, urls]) => [label, `<svg><desc>${inside}x</desc><style><img src=a>`, urls]);

export const formattingOrders = [
  ['A formatting start tag reconstructs bold before the fostered image', foster(`${detachedBold}<i></b>`), ['b', 'a']],
  ['A generic start tag reconstructs bold before the fostered image', foster(`${detachedBold}<custom-tag></b>`), ['b', 'a']],
  ['Text reconstructs bold before an inline end tag', foster('<p><b><i></p>text</b>'), ['b', 'a']],
  ['A formatting end tag reshapes the open stack around a special block',
    foster('<b><span><div><img src=c></b></div>'), ['c', 'b', 'a']],
  ['A nested anchor closes the active anchor before reconstructing other formatting',
    foster('<p><a><b></p><a></b>'), ['b', 'a']],
  ['A nested nobr closes the reconstructed nobr before inserting the new one',
    foster('<p><nobr></p><nobr></nobr>'), ['b', 'a']],
  ['An SVG start inside a MathML annotation reconstructs detached formatting',
    '<math><mtext><p><b></p></mtext><annotation-xml><svg/></annotation-xml><style><img src=b>', []],
  ...['<area>', '<br>', '</br>', '<embed>', '<img>', '<image>', '<input>', '<keygen>', '<wbr>', '<math/>', '<svg/>',
    ...['applet', 'button', 'marquee', 'object', 'optgroup', 'option', 'select', 'xmp'].map(tag => `<${tag}></${tag}>`),
  ].map(tag => [`${tag} reconstructs the detached bold`, foster(detachedBold + tag), ['a']]),
  ...['<head>', '<hr>', '<param>', '<source>', '<track>',
    ...['div', 'form', 'h1', 'iframe', 'listing', 'noembed', 'p', 'pre', 'rb', 'rp', 'rt', 'rtc', 'style', 'textarea', 'title'].map(tag => `<${tag}></${tag}>`),
  ].map(tag => [`${tag} leaves the detached bold off the stack`, foster(detachedBold + tag), ['b', 'a']]),
  ...['applet', 'caption', 'marquee', 'object', 'td', 'template', 'th'].map(tag => [
    `Formatting does not leak out of ${tag}`,
    tag === 'caption' || tag === 'td' || tag === 'th'
      ? `<svg><foreignObject><table><${tag}>${detachedBold}</${tag}></table><span></span></foreignObject><style><img src=b>`
      : foster(`<${tag}>${detachedBold}</${tag}><span></span>`),
    tag === 'caption' || tag === 'td' || tag === 'th' ? ['b'] : ['b', 'a'],
  ]),
  ['Three equivalent formatting entries survive case, entity and attribute order differences',
    foster(`<div>${matchingBold}</div><span></b></b></b>`), ['b', 'a']],
  ['The third matching entry still reconstructs', foster(`<div>${matchingBold}</div><span></b></b>`), ['a']],
  ['A different attribute value keeps a fourth entry active',
    foster('<div><b title=a><b title=a><b title=a><b title=b></div><span></b></b></b>'), ['a']],
  ['Noah’s Ark evicts the earliest matching entry', foster('<div><b><i><b><b><b></div><span></b></b></b></i>'), ['b', 'a']],
  ['An end tag can shorten a reconstructed suffix and leave earlier wrappers open',
    foster('<div><b><i></div><span></i>'), ['a']],
  ['A second reconstructed suffix leaves the first suffix available for adoption',
    foster('<p><b></p><span><p><i></p><span></i></b>'), ['b', 'a']],
  ['An evicted wrapper still participates in generic end-tag handling',
    foster('<p><b><b><b></p><b></b></b></b></b>'), ['b', 'a']],
  ['An end tag leaves a virtual formatting element below a scope boundary open',
    '<div><b><i></div><span><svg><foreignObject></b><img src=x></foreignObject><style><img src=y>', ['x', 'y']],
  ['A nested anchor splits its predecessor’s slice and leaves the surrounding formatting open',
    '<div><b><a><i></div><span><svg><foreignObject><a></a></foreignObject><style><img src=x></style></svg></span></i></b><img src=y>', ['x', 'y']],
  ['A textarea keeps its enclosing select in scope',
    '<section hidden><select><textarea>x</textarea></section><img src=x></select></section><img src=y>', ['y']],
  ...cdataOrders,
  ...templateMarkerOrders,
];

export default ({ query }) => {
  const base = 'https://example.com';
  const matches = (html, paths) => JSON.stringify(pageImages(base, 'index.html', html)) ===
    JSON.stringify(paths.map(path => `${base}/${path}`));

  for (const [label, html, paths] of formattingOrders) query(matches(html, paths), label);

  const cells = Array.from({ length: 1_000 }, (_, i) => `cell-${i}`);
  const html = foster(`${detachedBold}<i></b>`, cells.map(path => `<img src=${path}>`).join(''));
  query(matches(html, ['b', ...cells.slice(0, 999)]), 'The reconstructed fostered image displaces the last cell image at the cap');
};
