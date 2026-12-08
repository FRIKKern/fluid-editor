import { pageImages } from '../../../app/src/sitemap-images.js';

const foster = (inside, cells = '<img src=a>') =>
  `<table><td>${cells}</tr><svg><foreignObject>${inside}</foreignObject><style><img src=b>`;
const detachedBold = '<p><b></p>';
const matchingBold = '<b TITLE="&amp;" class=x><B class=x title="&"><b class=x title=&#38;><b title="&" class=x>';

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
