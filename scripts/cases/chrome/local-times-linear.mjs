// scripts/cases/chrome/local-times-linear.mjs: findTimes (local-times.js) reads a text with many dates and times in linear
// time. Each date was compared with every date kept before it, and each time tried every date for the one written right
// before it, so 40,000 dates took about 3 s and 15,000 dates followed by 15,000 times about 4 s, growing with the square of
// the count. A kind's dates now walk the earlier kinds' once, a time's date is looked up by where it ends, and a date inside
// a time is found by a binary search; the hits read as before.
import { findTimes } from '../../../app/src/local-times.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`local times linear: ${what}`);
  const fast = (what, text, check) => {
    const t = performance.now();
    const got = findTimes(text);
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    const bad = check(got);
    if (bad) say(`${what}: ${bad}`);
  };
  const every = (got, n, want) => {
    if (got.length !== n) return `got ${got.length} hits, want ${n}`;
    const i = got.findIndex((h, k) => JSON.stringify(h) !== JSON.stringify(want(k)));
    return i < 0 ? '' : `hit ${i} is ${JSON.stringify(got[i])}, want ${JSON.stringify(want(i))}`;
  };

  fast('40,000 ISO dates', '2026-12-24 '.repeat(40000), (got) => every(got, 40000, (k) => ({ start: k * 11, end: k * 11 + 10, text: '2026-12-24', date: '2026-12-24' })));
  fast('20,000 written dates over ISO ones', '24 December 2026 2026-12-24 '.repeat(20000), (got) => every(got, 40000, (k) => (k % 2
    ? { start: (k >> 1) * 28 + 17, end: (k >> 1) * 28 + 27, text: '2026-12-24', date: '2026-12-24' }
    : { start: (k >> 1) * 28, end: (k >> 1) * 28 + 16, text: '24 December 2026', date: '2026-12-24' })));
  const lead = 'Dec 24, 2026 x '.repeat(15000);
  fast('15,000 dates, then 15,000 times', lead + '18:00 CET '.repeat(15000), (got) => every(got, 30000, (k) => (k < 15000
    ? { start: k * 15, end: k * 15 + 12, text: 'Dec 24, 2026', date: '2026-12-24' }
    : { start: lead.length + (k - 15000) * 10, end: lead.length + (k - 15000) * 10 + 9, text: '18:00 CET', h: 18, m: 0, zone: 'CET' })));
  fast('30,000 dates with their times', '2026-12-24 at 18:00 CET; '.repeat(30000), (got) => every(got, 30000, (k) => ({ start: k * 25, end: k * 25 + 23, text: '2026-12-24 at 18:00 CET', h: 18, m: 0, zone: 'CET', date: '2026-12-24' })));

  // Short texts read as before: a date joins only the time right after it, once; a date inside a time or before a T goes.
  for (const [text, want] of [
    ['2026-12-24 18:00 CET', [{ start: 0, end: 20, text: '2026-12-24 18:00 CET', h: 18, m: 0, zone: 'CET', date: '2026-12-24' }]],
    ['Dec 24, 2026, at 6pm EST and 7pm EST', [{ start: 0, end: 24, text: 'Dec 24, 2026, at 6pm EST', h: 18, m: 0, zone: 'EST', date: '2026-12-24' }, { start: 29, end: 36, text: '7pm EST', h: 19, m: 0, zone: 'EST' }]],
    ['24 December 2026 kl. 10:00 Europe/Oslo', [{ start: 0, end: 38, text: '24 December 2026 kl. 10:00 Europe/Oslo', h: 10, m: 0, zone: 'Europe/Oslo', date: '2026-12-24' }]],
    ['2026-12-24T18:00 UTC', [{ start: 0, end: 20, text: '2026-12-24T18:00 UTC', h: 18, m: 0, zone: 'UTC', date: '2026-12-24' }]],
    ['2026-12-24T18:00Z', []],
    ['2026-12-24 x 18:00 CET', [{ start: 0, end: 10, text: '2026-12-24', date: '2026-12-24' }, { start: 13, end: 22, text: '18:00 CET', h: 18, m: 0, zone: 'CET' }]],
    ['31 Feb 2026 18:00 CET, 1 May 2027', [{ start: 12, end: 21, text: '18:00 CET', h: 18, m: 0, zone: 'CET' }, { start: 23, end: 33, text: '1 May 2027', date: '2027-05-01' }]],
    ['18 CET 6 pm est', []],
    ['', []],
  ]) {
    const got = JSON.stringify(findTimes(text));
    if (got !== JSON.stringify(want)) say(`${JSON.stringify(text)}: got ${got}, want ${JSON.stringify(want)}`);
  }
};
