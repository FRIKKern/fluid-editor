// scripts/cases/chrome/saved-replace-linear.mjs: Keep Both names a saved section in one pass over Saved (saved-replace.js
// nextName). It tried 'Hero 2', 'Hero 3', … and for each number read the whole list again, tidying every saved name, so a
// list holding Hero 2 to Hero 10001 took the square of its length: about 2.5 s. The names are now tidied once into a set,
// so each number is one lookup. A seeded fuzz checks every name, and every error thrown, against the old nextName.
import { nextName, sameName, replaceSaved } from '../../../app/src/saved-replace.js';

const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const oldSame = (list, name) => {
  const n = tidy(name);
  return (n && (Array.isArray(list) ? list : []).find((x) => x && tidy(x.name) === n)) || null;
};
const oldNext = (list, name) => {
  const n = tidy(name);
  let k = 2;
  while (oldSame(list, `${n} ${k}`)) k++;
  return `${n} ${k}`;
};

const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const N = 10000;
const numbered = (n, at) => Array.from({ length: n }, (_, i) => ({ id: i, name: at(i + 2) }));

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`saved replace linear: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fast = (what, list, name, want) => {
    const t = performance.now();
    const got = nextName(list, name);
    const ms = performance.now() - t;
    if (ms > 1000) errors.push(`saved replace linear: ${what} (${list.length} saved) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  fast('Hero 2 to Hero 10001 saved', [{ id: 'h', name: 'Hero' }, ...numbered(N, (k) => `Hero ${k}`)], 'Hero', `Hero ${N + 2}`);
  fast('10,000 untidy names, the name untidy too', numbered(N, (k) => `\t ${'Long  section   name '.repeat(4)}\n ${k} `), `  ${'Long section name '.repeat(4)} `, `${tidy('Long section name '.repeat(4))} ${N + 2}`);
  fast('an empty name and 2 to 10001 saved', numbered(N, (k) => ` ${k}`), '   ', ` ${N + 2}`);
  fast('10,000 saved in reverse order', numbered(N, (k) => `Hero ${N + 3 - k}`), 'Hero', `Hero ${N + 2}`);

  same('the first free number', nextName([{ name: 'Hero' }, { name: 'Hero 2' }, { name: 'Hero 4' }], 'Hero'), 'Hero 3');
  same('spaces read as one', nextName([{ name: ' Hero\t 2 ' }], 'Hero '), 'Hero 3');
  same('an empty name skips the saved 2', nextName([{ name: '2' }], ''), ' 3');
  same('no list', nextName(null, 'Hero'), 'Hero 2');
  same('a missing name', nextName([{ name: 'undefined 2' }], undefined), ' 2');
  same('a String object and a toString name', nextName([{ name: new String('A 2') }, { name: { toString: () => 'A 3' } }], new String('A')), 'A 4');
  same('a Symbol name reads as its text', nextName([{ name: Symbol('x') }], Symbol('x')), 'Symbol(x) 2');
  let threw = '';
  try { nextName([{ name: 'A 2' }, { name: { toString() { throw new RangeError('no name'); } } }], 'A'); } catch (e) { threw = `${e.constructor.name}: ${e.message}`; }
  same('a name that throws still throws', threw, 'RangeError: no name');

  // A name that reads differently each time is read once per number tried, as before: 'Hero 2' first, then a throw.
  const outcome = (f, list) => { try { return `ok ${f(list, 'Hero')}`; } catch (e) { return `threw ${e.constructor.name}: ${e.message}`; } };
  const twice = (make, what) => {
    const got = outcome(nextName, make()), want = outcome(oldNext, make());
    same(`${what}, as the old nextName`, got, want);
    same(`${what} throws on its second read`, got, 'threw Error: read twice');
  };
  const reads = () => { let n = 0; return () => { if (n++) throw new Error('read twice'); return 'Hero 2'; }; };
  twice(() => { const read = reads(); return [{ get name() { return read(); } }]; }, 'a name getter');
  twice(() => { const read = reads(); return [{ name: { toString: read } }]; }, 'a name toString');
  twice(() => { const read = reads(); return [{ id: 1 }, Object.defineProperty({}, 'name', { get: read, enumerable: true })]; }, 'a defined name getter after a plain entry');
  twice(() => { const read = reads(); const list = [{ name: 'Hero 3' }]; Object.defineProperty(list, 1, { get: () => ({ name: read() }), enumerable: true }); return list; }, 'a getter for a list place');
  twice(() => { const read = reads(); return [{ name: 'Hero 3' }, Object.create({ get name() { return read(); } })]; }, 'an inherited name getter');

  const r = mulberry32(88);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const ws = ['', ' ', '  ', '\t', '\n', ' ', ' ', '﻿', '　'];
  const word = () => `${pick(ws)}${pick(['Hero', 'hero', 'A b', '', ' ', '2', 'Hero 2'])}${r() < 0.7 ? `${pick(ws) || ' '}${Math.floor(r() * 8)}` : ''}${pick(ws)}`;
  const throwy = { toString() { throw new TypeError('bad'); } };
  const value = () => (r() < 0.8 ? word() : pick([null, undefined, 0, 5, '', new String(word()), { toString: () => 'Hero 3' }, Symbol('s'), throwy, ['Hero', 2]]));
  const entry = () => (r() < 0.85 ? { id: Math.floor(r() * 5), name: value() } : pick([null, undefined, 0, 'Hero 2', 7, {}, false]));
  const run = (f, ...a) => { try { return JSON.stringify(['ok', f(...a)]); } catch (e) { return JSON.stringify(['threw', e?.constructor?.name, e?.message]); } };
  let off = 0;
  for (let i = 0; i < 20000; i++) {
    let list = Array.from({ length: Math.floor(r() * 9) }, entry);
    if (r() < 0.05) list = pick([null, undefined, 'Hero 2', { length: 1, 0: { name: 'Hero 2' } }, 5]);
    else if (r() < 0.05) list.length += 2;
    const name = r() < 0.9 ? word() : value();
    if (run(nextName, list, name) !== run(oldNext, list, name)) off++;
    if (run(sameName, list, name) !== run(oldSame, list, name)) off++;
  }
  same('fuzzed names and errors that differ from the old nextName', off, 0);
  same('replace keeps the place', JSON.stringify(replaceSaved([{ id: 1 }, { id: 2 }, { id: 3 }], 2, { id: 9 })), '[{"id":1},{"id":9},{"id":3}]');
};
