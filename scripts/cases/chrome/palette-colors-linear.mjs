// scripts/cases/chrome/palette-colors-linear.mjs: a palette colour (palette-colors.js: paletteHslParts for Contrast fix and
// colour-blind preview, paletteRgb for a pasted rgb()/hsl()) reads a value with a long run of spaces in linear time. Both
// split on /\s*,\s*/ or /\s*\/\s*/, which tried \s* from each space of a run with no ',' or '/' after it: '1', 100,000
// spaces and '2' took seconds. They now split on the ',' or '/' and trim the spaces beside it, which \s* and trim() read
// alike. Checked here against the regex split as it was, on seeded random values, every code unit \s or trim() could
// differ on, and values that are not strings.
import { hexToRgb, hslToRgb } from '../../../app/src/color-math.js';
import { paletteHslParts, paletteRgb } from '../../../app/src/palette-colors.js';

// palette-colors.js as it was, with its regex splits: the reference.
const clamp = (n, max) => Math.min(max, Math.max(0, n));
const COMPONENT = /^([+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)(%|deg|grad|rad|turn)?$/i;
const HUE_SCALE = { '': 1, deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };
function component(token) {
  const m = COMPONENT.exec(token);
  if (!m || !Number.isFinite(Number(m[1]))) return null;
  return { n: Number(m[1]), unit: m[2]?.toLowerCase() || '' };
}
function hslParts([h, s, l]) {
  if (!h || !Object.hasOwn(HUE_SCALE, h.unit) || s?.unit !== '%' || l?.unit !== '%') return null;
  const scale = HUE_SCALE[h.unit], degrees = (h.n % (360 / scale)) * scale;
  return [degrees < 0 ? degrees + 360 : degrees, clamp(s.n, 100), clamp(l.n, 100)];
}
const oldHslParts = (value) => {
  const parts = typeof value === 'string' ? value.trim().split(/\s*,\s*/) : [];
  return parts.length === 3 ? hslParts(parts.map(component)) : null;
};
function oldRgb(token) {
  const hex = /^(?:(#[\da-f]{6})(?:[\da-f]{2})?|(#[\da-f]{3})[\da-f]?)$/i.exec(token);
  if (hex) return hexToRgb(hex[1] || hex[2]);
  const fn = /^(rgb|hsl)a?\(([^()]*)\)$/i.exec(token);
  if (!fn) return null;
  const body = fn[2].trim(), comma = body.includes(',');
  const groups = body.split(comma ? /\s*,\s*/ : /\s*\/\s*/);
  const channels = comma ? groups.slice(0, 3) : groups[0].split(/\s+/);
  const alphaAt = comma ? 3 : 1;
  if (channels.length !== 3 || groups.length > alphaAt + 1) return null;
  if (groups.length > alphaAt) {
    const alpha = component(groups[alphaAt]);
    if (!alpha || (alpha.unit !== '' && alpha.unit !== '%')) return null;
  }
  const parts = channels.map(component);
  if (fn[1].toLowerCase() === 'hsl') {
    const hsl = hslParts(parts);
    return hsl && hslToRgb(`${hsl[0]},${hsl[1]}%,${hsl[2]}%`);
  }
  if (parts.some((c) => !c || (c.unit !== '' && c.unit !== '%')) || (comma && parts.some((c) => c.unit !== parts[0].unit))) return null;
  return parts.map(({ n, unit }) => Math.round(unit === '%' ? (clamp(n, 100) / 100) * 255 : clamp(n, 255)));
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default ({ errors }) => {
  const say = (what) => errors.push(`palette colors linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const run = (f, x) => { try { return j(f(x)) ?? 'undefined'; } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };
  const same = (x, label = j(x)) => {
    for (const [name, now, was] of [['paletteHslParts', paletteHslParts, oldHslParts], ['paletteRgb', paletteRgb, oldRgb]]) {
      const got = run(now, x), want = run(was, x);
      if (got !== want) say(`${name}(${label}) reads ${got}, want ${want}`);
    }
  };

  // Known answers, so the reference itself is pinned.
  for (const [f, x, want] of [
    [paletteHslParts, ' 210 , 50% ,40% ', [210, 50, 40]], [paletteHslParts, '1turn,200%,-5%', [0, 100, 0]],
    [paletteHslParts, '1,2%', null], [paletteHslParts, ',,', null], [paletteHslParts, 7, null],
    [paletteRgb, 'rgb( 255 , 0 ,0 )', [255, 0, 0]], [paletteRgb, 'rgba(0 0 0 / 50%)', [0, 0, 0]],
    [paletteRgb, 'rgb(1 2 3 / x)', null], [paletteRgb, 'rgb(1, 2, 3, 4, 5)', null], [paletteRgb, 'rgb(1,2%,3)', null],
    [paletteRgb, 'hsl(0, 100%, 50%)', [255, 0, 0]], [paletteRgb, '#fff', [255, 255, 255]],
  ]) if (j(f(x)) !== j(want)) say(`${f.name}(${j(x)}) reads ${j(f(x))}, want ${j(want)}`);

  // Every code unit, between the parts and at the ends: \s and trim() drop the same ones.
  let unitsSeen = 0;
  for (let c = 0; c < 0x10000; c++) {
    const ch = String.fromCharCode(c);
    if (/\s/.test(ch) !== (ch.trim() === '')) say(`U+${c.toString(16)} is \\s ${/\s/.test(ch)} but trim() ${ch.trim() === ''}`);
    if (/\s/.test(ch) || c < 0x80) { unitsSeen++; same(`${ch}1${ch},${ch}2%${ch},${ch}3%${ch}`, `U+${c.toString(16)} around`); same(`rgb(1${ch}2${ch}3${ch}/${ch}4)`, `U+${c.toString(16)} slash`); }
  }
  if (unitsSeen < 140) say(`only ${unitsSeen} code units tried`);

  // Seeded random values from the pieces a palette value is made of.
  const bits = [' ', '  ', '\t', '\n', ' ', ' ', '﻿', '　', ',', '/', '1', '50', '%', '.5', 'e2', '-', 'deg', 'turn', 'x', '(', ')', ''];
  const rand = mulberry32(107);
  for (let i = 0; i < 20000; i++) {
    let s = '';
    for (let k = Math.floor(rand() * 14); k > 0; k--) s += bits[Math.floor(rand() * bits.length)];
    same(s);
    same(`${['rgb(', 'rgba(', 'hsl(', 'HSLA('][i & 3]}${s})`);
  }

  // Not a string: paletteHslParts reads null, paletteRgb reads as the regex reads it (a Symbol throws as before).
  for (const x of [null, undefined, 0, true, {}, [], ['1,2%,3%'], new String('1, 2%, 3%'), Symbol('rgb'), Object.create(null),
    { toString: () => 'rgb(1 , 2 , 3)' }, { toString() { throw new RangeError('no'); } }, 'rgb(,)', ' , ', 'rgb( / )']) {
    same(x, typeof x === 'symbol' ? 'Symbol' : `${typeof x} ${j(x)}`);
  }

  // A long run of spaces with no ',' or '/' after it reads in linear time and reads as before (each took seconds).
  const spaces = ' '.repeat(100000);
  const long = [
    [paletteHslParts, `1${spaces}2`, null], [paletteHslParts, `1${spaces},2%,3%`, [1, 2, 3]], [paletteHslParts, `0,${spaces}50%${spaces},50%`, [0, 50, 50]],
    [paletteRgb, `rgb(1${spaces}2 3)`, [1, 2, 3]], [paletteRgb, `rgb(1 2 3${spaces}x/ 1)`, null], [paletteRgb, `rgb(1,${spaces}2${spaces},3)`, [1, 2, 3]],
  ];
  const t0 = performance.now();
  for (const [f, x, want] of long) if (j(f(x)) !== j(want)) say(`${f.name} on 100,000 spaces reads ${j(f(x))}, want ${j(want)}`);
  const ms = performance.now() - t0;
  if (ms > 800) say(`six values with 100,000 spaces took ${Math.round(ms)} ms (over 800)`);
};
