// scripts/cases/search/url-mappings-loops.mjs: Export Site's URL Mappings (parseUrlMappings in url-mappings.js; ours, not
// read). A line that leads to its own address is refused, and so is an old path whose page file another line already takes
// ('/old' and '/old.html' are both old.html); a new address on another site is still a good line.
import { parseUrlMappings, withRedirects } from '../../../app/src/url-mappings.js';

export default ({ query }) => {
  const loop = parseUrlMappings('/old -> /old/ 301');
  query(/^Line 1:.*itself/.test(loop.errors[0] || '') && loop.mappings.length === 0, `parseUrlMappings: '/old -> /old/ 301' is refused, got ${JSON.stringify(loop)}`);
  const twice = parseUrlMappings('/old -> /a\n/old.html -> /b');
  query(twice.errors.length === 1 && twice.errors[0] === 'Line 2: /old.html is the same file as line 1' && twice.mappings.length === 1,
    `parseUrlMappings: '/old' and '/old.html' both take old.html, got ${JSON.stringify(twice)}`);
  const away = parseUrlMappings('/old -> https://ex.com/old');
  query(away.errors.length === 0 && away.mappings[0]?.to === 'https://ex.com/old', `parseUrlMappings: a new address on another site is kept, got ${JSON.stringify(away)}`);
  const caseClash = parseUrlMappings('/TEA -> /new\n/old -> /new\n/OLD.HTML -> /next', ['tea/index.html']);
  query(caseClash.errors.length === 2 && caseClash.mappings.map((m) => m.from).join() === '/old',
    'URL Mappings catches case-insensitive collisions with pages and other redirects');
  const redirects = withRedirects([{ name: 'Tea.html', text: '' }], [
    { from: '/TEA.HTML', to: '/new' }, { from: '/%252e%252e/escape', to: '/new' }, { from: '/llms.txt/', to: '/new' },
  ]);
  query(redirects.map((f) => f.name).join() === 'Tea.html,_redirects', 'URL Mappings leaves unsafe and conflicting redirect files out of the ZIP');

  const chains = parseUrlMappings('/entry -> /a\n/a -> /b?x=1#part\n/b -> /c/index.html\n/c/ -> /a.html\n\n/old -> /new?x=1&x=2#part 302');
  query(chains.errors.map((e) => e.split(':')[0]).join(', ') === 'Line 1, Line 2, Line 3, Line 4'
    && JSON.stringify(chains.mappings) === '[{"from":"/old","to":"/new?x=1&x=2#part","code":302}]',
    `parseUrlMappings: report every line that leads into the loop and keep an unrelated query and fragment, got ${JSON.stringify(chains)}`);
  const [rules, fallback] = withRedirects([], chains.mappings);
  query(rules?.text === '/old /new?x=1&x=2#part 302\n' && fallback?.name === 'old.html'
    && fallback.text.includes('content="0; url=/new?x=1&amp;x=2#part"'), 'both redirect exports keep the query and fragment');

  const invalid = parseUrlMappings('/old?x=1 -> /new\n/old#part -> /new\n//example.org/old -> /new\n/folder/%2e%2e/old -> /new\n/old -> https://');
  query(invalid.errors.length === 5 && invalid.mappings.length === 0,
    `parseUrlMappings: old addresses must have a page file, and an outside address needs a host, got ${JSON.stringify(invalid)}`);

  const paths = parseUrlMappings('/old -> /new\n/new -> //example.org/old?x=1\n/loop -> /folder/%2e%2e/loop#part\n/keep -> /old 302');
  query(paths.errors.length === 1 && paths.errors[0].startsWith('Line 3:') && paths.mappings.map((m) => m.from).join(', ') === '/old, /new, /keep',
    `parseUrlMappings: keep a chain to an outside address but refuse a loop through dot segments, got ${JSON.stringify(paths)}`);
};
