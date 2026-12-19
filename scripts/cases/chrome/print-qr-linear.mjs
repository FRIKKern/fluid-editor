// scripts/cases/chrome/print-qr-linear.mjs: the printed code's address (print-qr.js printAddress) names the shown page's
// file in a canonical link's folder in linear time. The last part of the path went by /[^/]*$/, which tried each start in
// a long last part up to its end: a canonical link of an 80,000-letter name ending in / took about 2.7 s, and time grew
// with the square of its length. The path is now cut at its last /; the addresses read as before.
import { printAddress } from '../../../app/src/print-qr.js';

// print-qr.js printAddress as main has it: the addresses the new cut must give.
function oldPrintAddress(href, canonical, route, own) {
  const web = (s, base) => { try { const u = new URL(s, base); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; } };
  const ownUrl = own ? web(own) || web(own, href) : null;
  const c = ownUrl || (canonical ? web(canonical) || web(canonical, href) : null);
  const name = route ? encodeURIComponent(String(route).toWellFormed()) : '';
  if (c) {
    c.hash = '';
    if (!ownUrl && name) c.pathname = c.pathname.replace(/[^/]*$/, `${name}.html`);
    return c.href;
  }
  const u = href ? web(href) : null;
  if (!u) return null;
  const page = u.searchParams.get('page');
  u.search = page ? `?page=${encodeURIComponent(page)}` : '';
  u.hash = name ? `/${name}` : '';
  return u.href;
}

const outcome = (fn) => { try { return `ok ${JSON.stringify(fn())}`; } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`print qr linear: ${what}`);
  let rows = 0;
  const same = (args) => {
    rows++;
    const got = outcome(() => printAddress(...args)), want = outcome(() => oldPrintAddress(...args));
    if (got !== want) say(`${JSON.stringify(args.map((a) => (typeof a === 'symbol' ? a.toString() : a)))}: got ${got}, want ${want}`);
  };
  const fast = (what, args, want) => {
    const t = performance.now();
    const got = outcome(() => printAddress(...args));
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== `ok ${JSON.stringify(want)}`) say(`${what}: got ${got.slice(0, 120)}, want ${JSON.stringify(want).slice(0, 120)}`);
  };

  // A long last part, before a / and at the end, and a long run of parts: each names about.html in its folder.
  const N = 100000, long = 'a'.repeat(N);
  fast('a canonical link of a 100,000-letter folder name', ['https://x.test/', `https://x.test/${long}/`, 'about'], `https://x.test/${long}/about.html`);
  fast('a canonical link of a 100,000-letter file name', ['https://x.test/', `https://x.test/d/${long}`, 'about'], 'https://x.test/d/about.html');
  fast('a canonical link of 50,000 parts', ['https://x.test/', `https://x.test/${'b/'.repeat(N / 2)}`, 'about'], `https://x.test/${'b/'.repeat(N / 2)}about.html`);
  fast('a relative canonical link of a long folder name', [`https://x.test/p/`, `${long}/`, 'about'], `https://x.test/p/${long}/about.html`);

  // Every way in, as main reads it: the routes a name is made of, folders and files, own address and none.
  const routes = [undefined, null, '', 0, 'about', 'a b', 'ä/ø', '$&', "$'", '$1', '%', 'x.html', '\ud800', 'a\nb', 7, true, ['x', 'y'], { toString: () => 'obj' }];
  const canons = [undefined, '', 'https://x.test', 'https://x.test/', 'https://x.test/a', 'https://x.test/a/', 'https://x.test/a/b.html',
    'https://x.test/a/b/?q=1#h', 'http://x.test//', 'https://x.test/%2F/x', 'https://x.test/a;b/c', 'file:///a/b', 'ftp://x.test/a',
    'mailto:a@b.c', 'not a url', 'rel/x', '/abs/y', '../up/z', '?q', '#h', 'https://u:p@x.test:8080/a/b'];
  const hrefs = [undefined, '', 'https://x.test/p/index.html?page=home#x', 'file:///tmp/p.html', 'http://x.test/', 'bad'];
  const owns = [undefined, '', 'https://own.test/o/p.html', 'own/rel.html', 'file:///o'];
  for (const route of routes) for (const canonical of canons) for (const href of hrefs) same([href, canonical, route, undefined]);
  for (const own of owns) for (const route of ['about', '']) for (const canonical of ['https://x.test/a/b', undefined]) same(['https://x.test/p/', canonical, route, own]);
  // A route that cannot be text throws as before, and one whose toString throws throws its own error.
  same(['https://x.test/', 'https://x.test/a/b', Symbol('s')]);
  same(['https://x.test/', 'https://x.test/a/b', { toString() { throw new RangeError('no text'); } }]);
  same(['https://x.test/', 'https://x.test/a/b', Object.create(null)]);
  if (rows < 2000) say(`only ${rows} rows compared`);
};
