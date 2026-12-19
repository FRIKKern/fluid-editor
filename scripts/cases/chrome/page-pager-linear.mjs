// scripts/cases/chrome/page-pager-linear.mjs: Page Links (page-pager.js pagerLinks) read the header's nav in linear time.
// Each link looked through every page kept before it for its slug, so time grew with the square of the header's pages:
// 20,000 links took about 0.9 s, 40,000 about 4.5 s, on every page a site export draws. The kept slugs now sit in a Set;
// every nav gives the same links, reads each link's fields the same times in the same order, and throws as before.
import { isDeepStrictEqual } from 'node:util';
import { pagerLinks } from '../../../app/src/page-pager.js';

// page-pager.js pagerLinks as main has it: what the Set must give.
const pageOf = (href) => { const m = /^\/([a-z0-9-]*)\/?$/.exec(href || ''); return m ? m[1] || 'home' : null; };
function oldLinks(nav, current, pages = [], hrefOf = null) {
  const order = [];
  for (const n of nav || []) {
    const slug = pageOf(n?.href);
    if (slug && !order.some((p) => p.slug === slug)) order.push({ slug, label: n.label, href: n.href });
  }
  const at = current ? order.findIndex((p) => p.slug === current) : -1;
  if (at < 0) return { prev: null, next: null };
  const link = (p) => {
    if (!p) return null;
    const info = (pages || []).find((q) => q.slug === p.slug) || {};
    return { slug: p.slug, title: info.title || p.label || p.slug, description: info.description || '', href: hrefOf?.(p.slug) || p.href };
  };
  return { prev: link(order[at - 1]), next: link(order[at + 1]) };
}
const outcome = (fn) => { try { return { ok: fn() }; } catch (e) { return { throws: `${e?.constructor?.name}: ${e?.message}` }; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`page pager linear: ${what}`);

  // 50,000 header links to 50,000 pages, the shown page last; and 50,000 links that all open one page.
  const N = 50000;
  const fast = (what, nav, current, want) => {
    const t = performance.now();
    const got = pagerLinks(nav, current);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (!isDeepStrictEqual(got, want)) say(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  };
  fast('50,000 pages', Array.from({ length: N }, (_, i) => ({ label: `P${i}`, href: `/p${i}` })), `p${N - 1}`,
    { prev: { slug: `p${N - 2}`, title: `P${N - 2}`, description: '', href: `/p${N - 2}` }, next: null });
  fast('50,000 links to one page', Array.from({ length: N }, (_, i) => ({ label: `A${i}`, href: i % 2 ? '/about' : '/about/' })), 'about',
    { prev: null, next: null });

  // Drawn navs: links to pages, to home in its spellings, outside links, #section and ?query links, odd hrefs (numbers,
  // objects whose toString counts or throws), null links, holes, a nav that is a one-pass generator, pages and hrefOf of
  // every kind. Each link's label and href are getters that log each read, so the reads must match too, and the result,
  // or the error, must be main's.
  let seed = 11;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 15) % n; };
  const SLUGS = ['about', 'contact', 'a-b', 'home', '0', 'blog', 'x'];
  const HREFS = ['/', '', '/about', '/about/', '/About', '/contact', '/a-b', '/home', '/0', '/blog', '/x', '/x?y', '/x#s', '//', 'about',
    'http://e.com/about', null, undefined, 7, 'str', 'boom', '/blog/'];
  // Objects as hrefs share one prototype, so the two runs' results compare equal; toString logs to the running log.
  let log = [];
  const ASKED = { toString() { log.push(`toString ${this.s}`); if (this.s === 'boom') throw new TypeError('no string'); return this.s; } };
  let counted = 0, thrown = 0, both = 0;
  for (let k = 0; k < 4000; k++) {
    const draw = seed;
    const run = (fn) => {
      seed = draw;
      log = [];
      const href = () => {
        const h = HREFS[rnd(HREFS.length)];
        if (h === 'str') return Object.assign(Object.create(ASKED), { s: `/${SLUGS[rnd(SLUGS.length)]}` });
        if (h === 'boom') return Object.assign(Object.create(ASKED), { s: 'boom' });
        return h;
      };
      const item = (i) => {
        const r = rnd(20);
        if (r === 0) return null;
        if (r === 1) return 5;
        const h = href(), label = rnd(4) ? `L${i}` : '';
        return { get href() { log.push(`href ${i}`); return h; }, get label() { log.push(`label ${i}`); return label; } };
      };
      const list = Array.from({ length: rnd(14) }, (_, i) => item(i));
      if (rnd(6) === 0 && list.length) delete list[rnd(list.length)];
      const kind = rnd(10);
      const nav = kind === 0 ? null : kind === 1 ? (function* () { for (const x of list) yield x; })() : list;
      const current = rnd(8) === 0 ? ['', null, undefined, 'missing'][rnd(4)] : SLUGS[rnd(SLUGS.length)];
      const pages = rnd(5) === 0 ? null : Array.from({ length: rnd(5) }, () => (rnd(30) === 0 ? null
        : { slug: SLUGS[rnd(SLUGS.length)], title: rnd(3) ? `T${rnd(9)}` : '', description: rnd(2) ? `D${rnd(9)}` : '' }));
      const h = rnd(4);
      const hrefOf = h === 0 ? null : h === 1 ? (s) => `${s}.html` : h === 2 ? () => '' : (s) => { if (s === 'x') throw new RangeError('no file'); return `${s}/`; };
      return { out: outcome(() => fn(nav, current, pages, hrefOf)), log };
    };
    const got = run(pagerLinks), want = run(oldLinks);
    if (want.out.throws) thrown++;
    else if (want.out.ok.prev && want.out.ok.next) both++;
    if (want.log.length > 3) counted++;
    if (!isDeepStrictEqual(got, want)) { say(`drawn nav ${k}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); return; }
  }
  if (thrown < 100 || both < 100 || counted < 1000) say(`the drawn navs met too few cases: ${thrown} that throw, ${both} with both links, ${counted} with reads`);
};
