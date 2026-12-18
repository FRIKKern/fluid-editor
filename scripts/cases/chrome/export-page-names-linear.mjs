// scripts/cases/chrome/export-page-names-linear.mjs: Export Site's page file names (pageNames in export-page-links.js)
// take a time that grows with the page count, not its square. A clash counted from 2 again for every page of one title,
// so the k-th "Page" tried k names before page-k.html: 8,000 pages titled Page took about 3 s, 12,000 about 7 s. A title's
// next clash now counts on from its last number. Every name comes out as before, in the same order, and bad input throws
// the same error.
import { pageNames } from '../../../app/src/export-page-links.js';
import { fileName } from '../../../app/src/page-file.js';
import { exportPathKey } from '../../../app/src/export-paths.js';

// main's naming for pages with no file of their own and no home page: each title counts its clashes from 2.
const mainNames = (models) => {
  const seen = new Set();
  return models.map((m) => {
    const base = fileName(m.title, 'html').replace(/\.html$/, '');
    let name = `${base}.html`;
    for (let n = 2; seen.has(exportPathKey(name)); n++) name = `${base}-${n}.html`;
    seen.add(exportPathKey(name));
    return name;
  });
};

export default ({ errors }) => {
  const say = (what) => errors.push(`export page names linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const got = (models, opts) => { try { return j(pageNames(models, opts)); } catch (e) { return `${e.constructor.name}: ${e.message}`; } };

  // Set names, as main gives them: own files, a home page, Page Not Found, case variants and a title that reads as a number.
  for (const [models, opts, want] of [
    [[{ title: 'Page' }, { title: 'page' }, { title: 'PAGE' }, { title: 'Page 2' }, { title: 'Page' }], undefined,
      '["page.html","page-2.html","page-3.html","page-2-2.html","page-4.html"]'],
    [[{ title: 'Page 2' }, { title: 'Page' }, { title: 'Page' }, { title: 'Page' }], undefined, '["page-2.html","page.html","page-3.html","page-4.html"]'],
    [[{ title: 'A', file: 'Page.HTML' }, { title: 'Page' }, { title: 'page' }, { title: 'x', file: 'page-3.html' }], undefined,
      '["Page.html","page-2.html","page-4.html","page-3.html"]'],
    [[{ title: 'Home' }, { title: 'Index' }, { title: 'Index' }, { title: '404' }, { title: 'Page Not Found', file: '404.html' }], { home: 0 },
      '["index.html","index-2.html","index-3.html","404-2.html","404.html"]'],
    [[{ title: '' }, { title: null }, { title: '!!' }, { title: 'Page' }], undefined, '["page.html","page-2.html","page-3.html","page-4.html"]'],
    [[{ title: 'Ünï' }, { title: 'Ünı̈' }, { title: 'ünï' }], undefined, '["ünï.html","ünı̈.html","ünï-2.html"]'],
    [null, undefined, "TypeError: Cannot read properties of null (reading 'map')"],
    [[{ title: { toString() { throw new RangeError('title'); } } }], undefined, 'RangeError: title'],
  ]) {
    const g = got(models, opts);
    if (g !== want) say(`pageNames(${j(models)?.slice(0, 80)}) is ${g}, want ${want}`);
  }

  // Pages of a few titles in a seeded order, held to main's naming.
  let seed = 7;
  const pick = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const titles = ['Page', 'page', 'Page 2', 'page-2', 'Page 2 2', 'About', 'about-2', '', '404', 'Index'];
  for (let round = 0; round < 200; round++) {
    const models = Array.from({ length: 1 + pick(40) }, () => ({ title: titles[pick(titles.length)] }));
    if (j(pageNames(models)) !== j(mainNames(models))) { say(`${j(models.map((m) => m.title))} names differ from main`); break; }
  }

  // 12,000 pages titled Page, and 12,000 more in three titles that clash with each other's numbers.
  const N = 12000, same = Array.from({ length: N }, () => ({ title: 'Page' }));
  const mixed = Array.from({ length: N }, (_, i) => ({ title: ['Page', 'Page 2', 'page-3'][i % 3] }));
  for (const [what, models] of [['12,000 pages titled Page', same], ['12,000 pages in three clashing titles', mixed]]) {
    const t = performance.now(), names = pageNames(models), ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms (budget 1000)`);
    if (new Set(names.map(exportPathKey)).size !== N) say(`${what}: names are not all different`);
  }
  if (pageNames(same)[N - 1] !== `page-${N}.html`) say(`the last of ${N} pages titled Page is ${pageNames(same)[N - 1]}, want page-${N}.html`);
};
