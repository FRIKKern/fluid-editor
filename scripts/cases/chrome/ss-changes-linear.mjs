// scripts/cases/chrome/ss-changes-linear.mjs: Site Styles' Changes list (ss-changes.js) reads a long style value and a deep
// style in linear time. A value was told a plain number by /^-?\d*\.?\d+$/, whose digits split between \d* and \d+ every
// way when the value is no number: 100,000 digits and an x took about 3.5 s. And the walk copied the whole key path at every
// level it went down, so a style nested n deep cost n * n. Every row reads as before.
import { styleChanges } from '../../../app/src/ss-changes.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`ss-changes linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => (s.length > 40 ? `${s.slice(0, 12)}... (${s.length})` : s);
  const rows = (a, b) => styleChanges(a, b).map((r) => [r.key, r.words, r.from, r.to]);

  // A plain number takes the row's unit; anything else is shown as it is (cut at 40 characters).
  const ARROW = '\u2192', DOTS = '\u2026';
  if (j(rows({ type: { h: { s1: 4 } } }, { type: { h: { s1: '4.5' } } })) !== j([['type.h.s1', `Heading 1 Size: 4 rem ${ARROW} 4.5 rem`, '4 rem', '4.5 rem']])) {
    say(`Heading 1 Size row is ${j(rows({ type: { h: { s1: 4 } } }, { type: { h: { s1: '4.5' } } }))}`);
  }
  for (const v of ['12', '1.5', '.5', '-2', '-.5', ' 7 ', '007', '5.', '1.2.3', '-', '.', '', '1x', '--1', '+1', '1e3', '1 2', '-.', '.-5']) {
    const want = v === '' ? 'default' : v;
    const got = rows({ fooBar: 'a' }, { fooBar: v });
    if (j(got) !== j([['fooBar', `Foo Bar: a ${ARROW} ${want}`, 'a', want]])) say(`value ${j(v)} reads ${j(got)}`);
  }
  // A number on a row with a unit: only a plain number gets the unit.
  for (const [v, want] of [['4.5', '4.5 rem'], ['.5', '.5 rem'], ['-1', '-1 rem'], ['5.', '5.'], ['4.5x', '4.5x'], ['1.2.3', '1.2.3']]) {
    const got = rows({ type: { h: { s1: 4 } } }, { type: { h: { s1: v } } })[0]?.[3];
    if (got !== want) say(`Heading 1 Size ${j(v)} reads ${j(got)}, want ${j(want)}`);
  }
  if (j(rows({}, { a: { b: { c: { d: '1' } } } })) !== j([['a.b.c.d', `A B C D: default ${ARROW} 1`, 'default', '1']])) say(`a.b.c.d reads ${j(rows({}, { a: { b: { c: { d: '1' } } } }))}`);
  if (j(rows({ x: { y: 1, z: 2 } }, { x: { y: 1, z: 3, w: 4 } }).map((r) => r[0])) !== j(['x.z', 'x.w'])) say('two changes under one key are not x.z then x.w');
  if (j(rows({ a: 1 }, { a: 1 })) !== '[]') say('an unchanged style is listed');

  const N = 100000, D = 3000;
  const digits = '1'.repeat(N), cut = `${'1'.repeat(39)}${DOTS}`;
  let deep = '1';
  for (let i = 0; i < D; i++) deep = { k: deep };
  const deepKey = Array(D).fill('k').join('.');
  for (const [what, read, want] of [
    ['100,000 digits and an x', () => rows({ fooBar: 1 }, { fooBar: `${digits}x` })[0]?.[3], cut],
    ['100,000 digits, a dot and an x', () => rows({ fooBar: 1 }, { fooBar: `${digits}.x` })[0]?.[3], cut],
    ['a minus, 100,000 digits and an x', () => rows({ fooBar: 1 }, { fooBar: `-${digits}x` })[0]?.[3], `-${'1'.repeat(38)}${DOTS}`],
    ['100,000 digits and an x on a row with a unit', () => rows({ type: { h: { s1: 4 } } }, { type: { h: { s1: `${digits}x` } } })[0]?.[3], cut],
    ['100,000 digits as a number', () => rows({ fooBar: 1 }, { fooBar: digits })[0]?.[3], digits],
    ['a style 3,000 deep', () => { const r = styleChanges({}, deep); return r.length === 1 && r[0].key === deepKey && r[0].to === '1'; }, true],
  ]) {
    const t = performance.now();
    const got = read();
    const ms = performance.now() - t;
    if (got !== want) say(`${what} reads ${j(short(String(got)))}, want ${j(short(String(want)))}`);
    if (ms > 250) say(`${what} took ${Math.round(ms)} ms`);
  }
};
