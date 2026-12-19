// scripts/cases/chrome/sitemap-images-linear.mjs: Export Site's image sitemap (sitemap-images.js) reads a long site
// address in linear time. The page's address cut the base's last slashes with /\/+$/, which V8 retries at every slash of
// a run that does not end the address: a site address with 40,000 slashes in its path took about 0.7 s, and that for
// each page of the site; time grew with the square of the run. The last slashes are now cut by a walk back; every address
// reads as before.
import { pageImages } from '../../../app/src/sitemap-images.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`sitemap images linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const page = '<img src="pictures/cat.jpg" alt="Cat"><img src="https://cdn.test/a.png" alt="A">';
  const fast = (what, base, name, want) => {
    const t = performance.now();
    const got = pageImages(base, name, page);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (j(got) !== j(want)) say(`${what}: got ${j(got).slice(0, 200)}, want ${j(want).slice(0, 200)}`);
  };
  const run = '/'.repeat(100000);

  // Long runs of slashes inside the address and at its end: one pass each.
  fast('100,000 slashes inside the path', `https://ex.com/a${run}b`, 'about.html', [`https://ex.com/a${run}b/pictures/cat.jpg`, 'https://cdn.test/a.png']);
  fast('100,000 slashes inside the path, an index page', `https://ex.com/a${run}b`, 'sub/index.html', [`https://ex.com/a${run}b/sub/pictures/cat.jpg`, 'https://cdn.test/a.png']);
  fast('100,000 slashes at the end', `https://ex.com/a${run}`, 'about.html', ['https://ex.com/a/pictures/cat.jpg', 'https://cdn.test/a.png']);
  fast('two runs of 50,000 slashes, one at the end', `https://ex.com/a${run.slice(50000)}b${run.slice(50000)}`, 'about.html', [`https://ex.com/a${run.slice(50000)}b/pictures/cat.jpg`, 'https://cdn.test/a.png']);

  // Short addresses: the last slashes, and only those, are cut.
  for (const [base, name, want] of [
    ['https://ex.com', 'about.html', ['https://ex.com/pictures/cat.jpg', 'https://cdn.test/a.png']],
    ['https://ex.com/', 'about.html', ['https://ex.com/pictures/cat.jpg', 'https://cdn.test/a.png']],
    ['https://ex.com///', 'index.html', ['https://ex.com/pictures/cat.jpg', 'https://cdn.test/a.png']],
    ['https://ex.com//a/b//', 'about.html', ['https://ex.com//a/b/pictures/cat.jpg', 'https://cdn.test/a.png']],
    ['https://ex.com/sub', 'a/b.html', ['https://ex.com/sub/a/pictures/cat.jpg', 'https://cdn.test/a.png']],
  ]) {
    const got = pageImages(base, name, page);
    if (j(got) !== j(want)) say(`${j(name)} under ${j(base)} is ${j(got)}, want ${j(want)}`);
  }

  // Every base of up to 6 characters from slashes, a letter and a colon reads as that base with its last slashes cut by
  // the old /\/+$/ (a base the old cut leaves alone reads the same either way).
  const parts = ['/', 'a', ':'];
  let bases = [''];
  for (let len = 1; len <= 6; len++) {
    bases = bases.flatMap((b) => parts.map((p) => b + p));
    for (const b of bases) {
      const read = (x) => { try { return j(pageImages(x, 'about.html', page)); } catch (e) { return `throws ${e?.name}`; } };
      const got = read(`https://ex.com/${b}`), want = read(`https://ex.com/${b}`.replace(/\/+$/, ''));
      if (got !== want) { say(`${j(b)} reads ${got}, want ${want}`); return; }
    }
  }
};
