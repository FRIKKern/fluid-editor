// scripts/cases/chrome/url-mappings-slash-runs.mjs: Export Site's URL Mappings reads a long run of slashes inside an address
// in linear time. The served address cut its end slashes with /\/+$/, which V8 retries at every slash of a run that is
// not at the end: a new address of 40,000 slashes then a letter took about 0.6 s, 100,000 about 4 s. The end slashes are
// now cut by a walk back; what an address reads as (loops, own page, fallback link) is as before.
import { parseUrlMappings, withRedirects } from '../../../app/src/url-mappings.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`url mappings slash runs: ${what}`);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // End slashes still read as the same address: a self-redirect, a loop, an exported page's own address.
  const self = parseUrlMappings('/a/ -> /a 301');
  if (!same(self, { mappings: [], errors: ['Line 1: /a/ leads to itself'] })) say(`'/a/ -> /a' reads ${JSON.stringify(self)}`);
  const loop = parseUrlMappings('/a -> /b/// 301\n/b -> /a// 302');
  if (!same(loop.errors, ['Line 1: /a leads to a redirect loop', 'Line 2: /b leads to a redirect loop'])) say(`a loop through end slashes reads ${JSON.stringify(loop.errors)}`);
  const own = parseUrlMappings('/about/ -> /new 301', ['about.html']);
  if (!same(own.errors, ['Line 1: /about/ is an exported page\'s own address'])) say(`'/about/' over about.html reads ${JSON.stringify(own.errors)}`);
  const home = parseUrlMappings('/old -> / 301\n/index.html -> /x 301', ['index.html']);
  if (!same(home, { mappings: [{ from: '/old', to: '/', code: 301 }], errors: ['Line 2: /index.html is an exported page\'s own address'] })) say(`the home page reads ${JSON.stringify(home)}`);
  const kept = parseUrlMappings('/old -> /a//b 301\n/x/ -> https://a.test/y/// 302');
  if (!same(kept, { mappings: [{ from: '/old', to: '/a//b', code: 301 }, { from: '/x/', to: 'https://a.test/y///', code: 302 }], errors: [] })) say(`slashes inside an address read ${JSON.stringify(kept)}`);

  // The fallback page still finds the exported file through end slashes.
  const out = withRedirects([{ name: 'about.html', text: '' }], [{ from: '/old', to: '/about///#team', code: 301 }]);
  const page = out.find((f) => f.name === 'old.html')?.text || '';
  if (!page.includes('url=about.html#team')) say(`old.html does not move on to about.html#team: ${JSON.stringify(page.slice(0, 200))}`);
  if (!same(out.map((f) => f.name), ['about.html', '_redirects', 'old.html'])) say(`the files read ${JSON.stringify(out.map((f) => f.name))}`);

  // 100,000 slashes inside a new address, twice inside one, and at its end: one linear pass each.
  const run = '/'.repeat(100000);
  for (const [what, text, want] of [
    ['a new address', `/old -> /a${run}b 301`, 1],
    ['a new address split twice', `/old -> /a${run}b${run}c 301`, 1],
    ['a new address ending in', `/old -> /a${run} 301`, 1],
  ]) {
    const t = performance.now(), r = parseUrlMappings(text), ms = performance.now() - t;
    if (r.mappings.length !== want || r.errors.length) say(`${what} of 100,000 slashes reads ${r.mappings.length} mappings, errors ${JSON.stringify(r.errors).slice(0, 120)}`);
    if (ms > 250) say(`${what} of 100,000 slashes took ${ms.toFixed(0)} ms (over 250)`);
  }
  const t = performance.now();
  withRedirects([{ name: 'about.html', text: '' }], [{ from: '/old', to: `/about${run}x`, code: 301 }]);
  if (performance.now() - t > 250) say(`withRedirects with 100,000 slashes took ${(performance.now() - t).toFixed(0)} ms (over 250)`);
};
