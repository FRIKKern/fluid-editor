import { pageImages } from '../../../app/src/sitemap-images.js';

const probe = '<svg><foreignObject><p><table></table></foreignObject><style><img src=visible></style></svg>';
const html401 = (variant, system = '') => `<!doctype html PUBLIC "-//W3C//DTD HTML 4.01${variant ? ` ${variant}` : ''}//EN"${system}>`;
const xhtml = (variant) => `<!doctype html PUBLIC "-//W3C//DTD XHTML 1.0 ${variant}//EN">`;

export const doctypes = [
  ['', 'quirks'],
  ['<!doctype html>', 'no-quirks'],
  ['<!dOcTyPeHtMl>', 'no-quirks'],
  ['<!doctype html SYSTEM "about:legacy-compat">', 'no-quirks'],
  ["<!doctype html SyStEm'x'>", 'no-quirks'],
  ['<!doctype html SYSTEM "">', 'no-quirks'],
  ["<!doctype html SYSTEM 'x' ignored>", 'no-quirks'],
  ["<!doctype html SYSTEM 'x> <img src=visible> '>", 'quirks', ['visible']],
  ['<!doctype html SYSTEM "HTTP://WWW.IBM.COM/DATA/DTD/V11/IBMXHTML1-TRANSITIONAL.DTD">', 'quirks'],
  ['<!doctype html PUBLIC "">', 'no-quirks'],
  ['<!doctype html PUBLIC "-//W3C//DTD HTML 4.0//EN">', 'no-quirks'],
  [html401(''), 'no-quirks'],
  [xhtml('Strict'), 'no-quirks'],
  [xhtml('Transitional'), 'limited-quirks'],
  [xhtml('Frameset'), 'limited-quirks'],
  ...['Transitional', 'Frameset'].flatMap(variant => [
    [html401(variant), 'quirks'],
    [html401(variant, ' ""'), 'quirks'],
    [html401(variant, "'x'"), 'limited-quirks'],
  ]),
  ['<!doctype html PUBLIC "HTML" "x">', 'quirks'],
  ['<!doctype html PUBLIC "-//W3C//DTD HTML 4.0 Transitional//EN" "x">', 'quirks'],
  ['<!doctype svg SYSTEM "x">', 'quirks'],
  ['<!doctype>', 'quirks'],
  ['<!doctype html PUBLIC>', 'quirks'],
  ['<!doctype html PUBLIC "unknown" unquoted>', 'quirks'],
  ['<!doctype html SYSTEM x>', 'quirks'],
  ['<!-- before -->\t&#13;</><!doctype html>', 'no-quirks'],
  ['<!bogus><!doctype html>', 'no-quirks'],
  ['<!doctype html><!doctype svg>', 'no-quirks'],
  ['<!doctype svg><!doctype html>', 'quirks'],
  ['<body><!doctype html>', 'quirks'],
  ['text<!doctype html>', 'quirks'],
].map(([doctype, mode, urls = mode === 'quirks' ? [] : ['visible']]) => [doctype, mode, doctype + probe, urls]);

export const imageOrders = [
  ['A late image precedes its table', '<table><tr><td><img src=a></td></tr><img src=b></table>', ['b', 'a']],
  ...['tbody', 'tfoot', 'thead', 'tr'].map(tag => [
    `A late image in ${tag} precedes its table`,
    `<img src=first><table><${tag}><td><img src=a></td><img src=b><img src=c></table><img src=last>`,
    ['first', 'b', 'c', 'a', 'last'],
  ]),
  ['A fostered wrapper retains its children in order',
    '<table><td><img src=a></td></tr><div><img src=b><span><img src=c></span></div><img src=d></table>', ['b', 'c', 'd', 'a']],
  ['A fostered customizable select retains its image children',
    '<table><td><img src=a></td></tr><select><div><img src=b></div></select><img src=c></table>', ['b', 'c', 'a']],
  ['A fostered hidden section hides its own images',
    '<table><td><img src=a></td></tr><section hidden><img src=hidden></section><img src=b></table>', ['b', 'a']],
  ['Fostered images retain the hidden section surrounding the table',
    '<section hidden><table><td><img src=a></td></tr><img src=b></table></section><img src=last>', ['last']],
  ['Each nested table has its own insertion point',
    '<img src=first><table><td><img src=a><table><td><img src=b></td></tr><img src=c></table><img src=d></td></tr><img src=e></table><img src=last>',
    ['first', 'e', 'a', 'c', 'b', 'd', 'last']],
  ['Caption images stay in the table and each table keeps its own order',
    '<table><caption><img src=a></caption><img src=b></table><img src=c><table><td><img src=d></td></tr><img src=e></table>',
    ['b', 'a', 'c', 'e', 'd']],
  ['A newer template keeps fostered images inert',
    '<table><td><img src=a></td></tr><template><tr><img src=hidden></tr></template><img src=b></table>', ['b', 'a']],
  ['Fostered images from a table inside a template are inert',
    '<table><td><img src=a></td></tr><template><table><td><img src=one></td></tr><img src=two></table></template><img src=b></table>', ['b', 'a']],
  ['A fostered duplicate uses its first tree position',
    '<table><td><img src=a><img src=b></td></tr><image src=./b><img src=c></table>', ['b', 'c', 'a']],
  ['An open table at EOF still orders fostered images first', '<table><td><img src=a></td></tr><img src=b>', ['b', 'a']],
  ['A frameset document discards image tags', `${xhtml('Frameset')}<frameset><frame><img src=hidden></frameset><img src=hidden>`, []],
  ['A frameset can replace an implicit body after hidden input', '<input type=hidden><frameset><img src=hidden>', []],
  ['A frameset can follow a head template', '<head><template><div></div></template></head><frameset><img src=hidden>', []],
  ['A head template leaves a later implicit body replaceable',
    '<head><template></template></head><div></div><frameset><img src=hidden>', []],
  ['An explicit body prevents a frameset replacing it', '<body><frameset><img src=visible>', ['visible']],
  ['A body image prevents a frameset replacing it', '<img src=first><frameset><img src=last>', ['first', 'last']],
];

export function cappedTable(n) {
  const cells = Array.from({ length: n }, (_, i) => `<img src=cell-${i}>`).join('');
  const fostered = Array.from({ length: n }, (_, i) => `<img src=fostered-${i}>`).join('');
  return `<table><td>${cells}</td></tr><img src=cell-0>${fostered}</table>`;
}

export default ({ query }) => {
  const base = 'https://example.com';
  const scan = html => pageImages(base, 'index.html', html);
  const matches = (html, paths) => JSON.stringify(scan(html)) === JSON.stringify(paths.map(path => `${base}/${path}`));
  for (const [doctype, mode, html, paths] of doctypes) {
    query(matches(html, paths), `Table paragraph handling in ${mode} with ${JSON.stringify(doctype)}`);
  }
  for (const [label, html, paths] of imageOrders) query(matches(html, paths), label);

  const expected = ['cell-0', ...Array.from({ length: 999 }, (_, i) => `fostered-${i}`)];
  const sizes = [1_000, 2_000, 4_000, 8_000];
  const inputs = sizes.map(n => {
    const html = cappedTable(n);
    query(matches(html, expected), `The sitemap cap follows deduplicated tree order with ${n} fostered images`);
    return html;
  });
  const deep = '<table><td><img src=cell>'.repeat(8_000) + '<img src=deep>' + '</td></tr><img src=fostered></table>'.repeat(8_000);
  query(matches(deep, ['fostered', 'cell', 'deep']), 'Deeply nested tables retain tree order through the innermost image');
  const duration = html => Math.min(...Array.from({ length: 3 }, () => {
    const start = process.cpuUsage();
    for (let i = 0; i < 8; i++) scan(html);
    const { user, system } = process.cpuUsage(start);
    return user + system;
  }));
  const times = inputs.map(duration);
  const ratio = times.at(-1) / times[0];
  // Leave room for timing noise while rejecting quadratic insertion into the table's preceding siblings.
  query(ratio < 20, `Fostering 1k to 8k images scales linearly (${ratio.toFixed(2)}x for 8x the input)`);
};
