// scripts/cases/chrome/export-sitemap-linear.mjs: Export Site's address (siteAddress in export-sitemap.js) drops its
// trailing slashes in linear time. It cut them with /\/+$/, which V8 retried at every / of a run that a letter ends,
// each time reading to the run's end: an address with 40,000 slashes then a letter took about 0.6 s, 80,000 about 2.5 s,
// on every read of the typed address. The slashes are now cut by a walk back; the address reads as before.
import { siteAddress } from '../../../app/src/export-sitemap.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`export sitemap linear: ${what}`);
  const old = (typed) => {
    const t = String(typed || '').trim();
    if (!t) return '';
    try {
      const u = new URL(t);
      if ((u.protocol !== 'http:' && u.protocol !== 'https:') || !u.host) return null;
      return `${u.origin}${u.pathname}`.replace(/\/+$/, '');
    } catch { return null; }
  };
  const fast = (what, typed, want) => {
    const t = performance.now();
    const got = siteAddress(typed);
    const ms = performance.now() - t;
    if (ms > 250) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${JSON.stringify(got?.slice(0, 80))}, want ${JSON.stringify(want?.slice(0, 80))}`);
  };
  const run = '/'.repeat(80000);

  // Long runs of slashes inside the path and at its end: one pass each.
  fast('80,000 slashes then a letter', `https://ex.com${run}x`, `https://ex.com${run}x`);
  fast('80,000 slashes then a letter and a slash', `https://ex.com${run}x/`, `https://ex.com${run}x`);
  fast('a folder, 40,000 slashes, a folder, 40,000 slashes, a letter', `https://ex.com/a${run.slice(40000)}b${run.slice(40000)}c`, `https://ex.com/a${run.slice(40000)}b${run.slice(40000)}c`);
  fast('80,000 slashes then a query', `http://ex.com/x${run}?q=1`, 'http://ex.com/x');
  fast('80,000 slashes only', `https://ex.com${run}`, 'https://ex.com');
  fast('80,000 encoded slashes then a letter', `https://ex.com/${'%2F'.repeat(80000)}x`, `https://ex.com/${'%2F'.repeat(80000)}x`);

  // Short addresses read as before, refusals and empties too.
  for (const [typed, want] of [
    ['', ''], [null, ''], [undefined, ''], ['   ', ''],
    ['https://ex.com', 'https://ex.com'], ['https://ex.com/', 'https://ex.com'], ['https://ex.com///', 'https://ex.com'],
    ['  https://ex.com/a/b//  ', 'https://ex.com/a/b'], ['https://ex.com/a//b', 'https://ex.com/a//b'],
    ['https://ex.com/a/?q=1#h', 'https://ex.com/a'], ['HTTPS://EX.com:443/A/', 'https://ex.com/A'],
    ['http://ex.com:8080/x/', 'http://ex.com:8080/x'], ['https://ex.com/a\\b\\', 'https://ex.com/a/b'],
    ['ftp://ex.com', null], ['ex.com', null], ['https://', null], ['file:///a/', null], ['mailto:a@b.c', null],
  ]) {
    const got = siteAddress(typed);
    if (got !== want) say(`${JSON.stringify(typed)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }

  // Every path of up to 6 pieces from /, a, %2F, ., \ and a space reads as the old /\/+$/ cut did.
  const parts = ['/', 'a', '%2F', '.', '\\', ' '];
  let paths = [''];
  for (let len = 1; len <= 6; len++) {
    paths = paths.flatMap((p) => parts.map((q) => p + q));
    for (const p of paths) {
      for (const typed of [`https://ex.com${p}`, `https://ex.com/x${p}?q#h`]) {
        const got = siteAddress(typed), want = old(typed);
        if (got !== want) { say(`${JSON.stringify(typed)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); return; }
      }
    }
  }
};
