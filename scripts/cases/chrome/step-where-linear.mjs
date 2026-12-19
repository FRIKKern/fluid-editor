// scripts/cases/chrome/step-where-linear.mjs: Undo's 'in N sections' (step-where.js placeWords) reads the page's
// sections once. Each id the step touched was looked up with model.sections.some, a scan of every section per id, so a
// step on many sections of a long page took the square of their count: 40,000 ids against 40,000 sections took about
// 3 s. The ids are now read into a set in one pass. A page that could read differently on a second look (sections or an
// id behind a getter, a hole a prototype fills, a section that is not an object) is still read the old way, so every
// place, count and thrown error stays as it was.
import { placeWords, stepSections } from '../../../app/src/step-where.js';
import { cut, sectionPlace } from '../../../app/src/step-words.js';
import { firstWords } from '../../../app/src/page-sections.js';

// placeWords before, as the oracle.
const beforePlace = (sids, model, inView) => {
  const list = [...new Set(sids || [])].filter((id) => (model?.sections || []).some((s) => s.id === id));
  if (list.length > 1) return ` in ${list.length} sections`;
  if (!list.length || list[0] === inView || model.sections.length < 2) return '';
  const i = model.sections.findIndex((s) => s.id === list[0]), s = model.sections[i], said = firstWords(s);
  return ` in ${s.name || said !== 'Blank section' ? cut(said) : sectionPlace(i)}`;
};
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`step where linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const run = (f) => { try { return { out: f() }; } catch (e) { return { threw: `${e?.constructor?.name}: ${e?.message}` }; } };

  // Places as before.
  const text = (id, words) => ({ id, blocks: [{ id: 't1', type: 'text', html: `<p>${words}</p>` }] });
  const page = { sections: [{ id: 'a', name: 'About', blocks: [] }, text('b', 'Hello there friends of the site'), { id: 'c', blocks: [] }] };
  for (const [what, args, want] of [
    ['one named section', [['a'], page, null], ' in About'],
    ['one section by its words', [['b'], page, null], ' in Hello there friends of…'],
    ['one blank section by its place', [['c'], page, null], ' in the third section'],
    ['the section in view', [['a'], page, 'a'], ''],
    ['two sections, one twice', [['a', 'b', 'a'], page, null], ' in 2 sections'],
    ['an id not on the page', [['x'], page, null], ''],
    ['no ids', [[], page, null], ''],
    ['no sids', [null, page, null], ''],
    ['no model', [['a'], null, null], ''],
    ['a page of one section', [['a'], { sections: [{ id: 'a', name: 'A' }] }, null], ''],
    ['NaN is no id', [[NaN], { sections: [{ id: NaN }, { id: 'b' }] }, null], ''],
    ['-0 is 0', [[-0, 'b'], { sections: [{ id: 0 }, { id: 'b' }] }, null], ' in 2 sections'],
  ]) {
    const got = run(() => placeWords(...args)), was = run(() => beforePlace(...args));
    if (j(got) !== j({ out: want })) say(`${what}: ${j(got)}, want ${j(want)}`);
    if (j(got) !== j(was)) say(`${what}: ${j(got)}, before ${j(was)}`);
  }

  // Odd pages and ids throw, or read, as before, with every getter read as often as before.
  const counted = (make) => { const seen = { reads: 0 }; return [make(seen), seen]; };
  const odd = [
    ['sections a string', () => [['a'], { sections: 'abc' }]],
    ['sections an object', () => [['a'], { sections: { length: 1, 0: { id: 'a' } } }]],
    ['sections 0', () => [['a'], { sections: 0 }]],
    ['model a string', () => [['a'], 'abc']],
    ['model a number', () => [['a'], 5]],
    ['sids a number', () => [5, page]],
    ['sids a string', () => ['ab', { sections: [{ id: 'a' }, { id: 'b' }] }]],
    ['sids a Symbol', () => [Symbol('s'), page]],
    ['a null section before the match', () => [['b'], { sections: [null, { id: 'b' }] }]],
    ['a null section after the match', () => [['a'], { sections: [{ id: 'a' }, null] }]],
    ['an undefined section', () => [['z'], { sections: [{ id: 'a' }, undefined] }]],
    ['a string section', () => [['z', 'a'], { sections: ['a', { id: 'a' }] }]],
    ['a hole', () => [['a', 'b'], { sections: [, { id: 'a' }, , { id: 'b' }] }]], // eslint-disable-line no-sparse-arrays
    ['a Symbol id', () => { const k = Symbol('k'); return [[k, 'b'], { sections: [{ id: k }, { id: 'b' }] }]; }],
    ['a String object id', () => [[new String('a'), 'a'], { sections: [{ id: 'a' }, { id: 'b' }] }]],
    ['an id with its own toString', () => { const o = { toString: () => 'a' }; return [[o, 'a'], { sections: [{ id: o }, { id: 'b' }] }]; }],
    ['a frozen page', () => [['a', 'c'], Object.freeze({ sections: Object.freeze([{ id: 'a' }, Object.freeze({ id: 'c' })]) })]],
    ['a page from a prototype', () => [['a', 'b'], Object.create({ sections: [{ id: 'a' }, { id: 'b' }] })]],
    ['an Array subclass', () => { class L extends Array {} return [['a', 'b'], { sections: L.from([{ id: 'a' }, { id: 'b' }]) }]; }],
    ['a section from a class', () => { class S { get id() { return 'a'; } } return [['a', 'b'], { sections: [new S(), { id: 'b' }] }]; }],
    ['a function section', () => { const f = () => {}; f.id = 'a'; return [['a', 'b'], { sections: [f, { id: 'b' }] }]; }],
  ];
  for (const [what, make] of odd) {
    const got = run(() => placeWords(...make())), was = run(() => beforePlace(...make()));
    if (j(got) !== j(was)) say(`${what}: ${j(got)}, before ${j(was)}`);
  }
  const getters = [
    ['sections behind a getter', (seen) => [['a', 'b', 'x'], { get sections() { seen.reads++; return [{ id: 'a' }, { id: 'b' }]; } }]],
    ['sections that change at each read', (seen) => [['a', 'b'], { get sections() { return seen.reads++ % 2 ? [{ id: 'b' }, { id: 'c' }] : [{ id: 'a' }, { id: 'c' }]; } }]],
    ['an id behind a getter', (seen) => [['a', 'b', 'z'], { sections: [{ get id() { seen.reads++; return 'a'; } }, { id: 'b' }] }]],
    ['an index behind a getter', (seen) => { const l = [{ id: 'a' }, { id: 'b' }]; Object.defineProperty(l, 0, { get() { seen.reads++; return { id: 'a' }; } }); return [['a', 'b'], { sections: l }]; }],
    ['a hole a prototype fills', (seen) => { const l = [, { id: 'b' }]; const p = Object.create(Array.prototype, { 0: { get() { seen.reads++; return { id: 'a' }; } } }); Object.setPrototypeOf(l, p); return [['a', 'b'], { sections: l }]; }], // eslint-disable-line no-sparse-arrays
    ['its own some', (seen) => { const l = [{ id: 'a' }, { id: 'b' }]; l.some = (f) => { seen.reads++; return Array.prototype.some.call(l, f); }; return [['a', 'b'], { sections: l }]; }],
  ];
  for (const [what, make] of getters) {
    const [a, now] = counted(make), [b, then] = counted(make);
    const got = run(() => placeWords(...a)), was = run(() => beforePlace(...b));
    if (j(got) !== j(was) || now.reads !== then.reads) say(`${what}: ${j(got)} after ${now.reads} reads, before ${j(was)} after ${then.reads}`);
  }

  // Random pages and ids read exactly as before.
  const rnd = mulberry32(90);
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const sym = Symbol('s'), box = new String('a'), obj = { toString: () => 'a' };
  const idAtoms = ['a', 'b', 'c', 'd', 0, -0, 1, NaN, '', null, undefined, sym, box, obj, '0', 'a '];
  const sectionAtoms = [
    () => ({ id: pick(idAtoms), name: pick(['', 'Named', undefined]), blocks: [] }),
    () => text(pick(idAtoms), pick(['Some words here', '', 'One'])),
    () => ({ id: pick(idAtoms) }),
    () => ({}),
    () => null,
    () => undefined,
    () => pick(['a', 7]),
  ];
  let differ = 0;
  for (let i = 0; i < 20000; i++) {
    const sections = [];
    for (let n = Math.floor(rnd() * 7); n > 0; n--) {
      if (rnd() < 0.08) sections.length++; // a hole
      else sections.push(rnd() < 0.85 ? sectionAtoms[Math.floor(rnd() * 3)]() : pick(sectionAtoms)());
    }
    const sids = [];
    for (let n = Math.floor(rnd() * 5); n > 0; n--) sids.push(pick(idAtoms));
    const model = rnd() < 0.05 ? pick([null, undefined, {}, { sections: null }]) : { sections };
    const inView = rnd() < 0.3 ? pick(idAtoms) : null;
    const got = run(() => placeWords(sids, model, inView)), was = run(() => beforePlace(sids, model, inView));
    if (j(got) !== j(was) && differ++ < 5) say(`random page ${i}: ${j(got)}, before ${j(was)}`);
  }
  if (differ) say(`${differ} random pages read differently`);

  // Many ids against many sections, in one pass.
  const N = 40000;
  const many = { sections: Array.from({ length: N }, (_, i) => ({ id: `s${i}`, name: '', blocks: [] })) };
  const ids = many.sections.map((s) => s.id);
  for (const [what, f, want] of [
    ['40,000 ids none of them on a page of 40,000 sections', () => placeWords(ids.map((id) => `x${id}`), many, null), ''],
    ['40,000 ids in reverse page order', () => placeWords([...ids].reverse(), many, null), ` in ${N} sections`],
    ['a stored label naming 40,000 sections', () => placeWords(stepSections(`Removed ${ids.join(', ')}`, many), many, null), ` in ${N} sections`],
  ]) {
    const t = performance.now();
    const got = f();
    const ms = performance.now() - t;
    if (got !== want) say(`${what} reads ${j(got)}, want ${j(want)}`);
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
  }
};
