// scripts/cases/chrome/pin-offset-linear.mjs: the Pin popover's Offset field (PIN_VALUE, editor.js) reads a typed number
// and unit in linear time. Main's /^(-?\d*\.?\d+)(px|em|rem|vh|vw|%)$/ let \d* and \d+ split a run of digits at every
// place, so a pasted run of 40,000 digits with no unit took about 2.5 s on Enter or leaving the field (20,000 about
// 0.6 s). PIN_VALUE is read out of editor.js as it stands; it must take exactly the strings main's took, with the same
// groups, index and legacy RegExp.$1/$2, on every string of up to 5 characters from the field's own letters and on
// made-up longer ones, and stay fast on long runs. Nothing global is changed here.
import { readFileSync } from 'node:fs';

const EDITOR = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
const MAIN = /^(-?\d*\.?\d+)(px|em|rem|vh|vw|%)$/;

export default ({ errors }) => {
  const lit = /^const PIN_VALUE = (\/.+\/[a-z]*);$/m.exec(EDITOR)?.[1];
  if (!lit) { errors.push('pin offset linear: editor.js has no line const PIN_VALUE = /.../;'); return; }
  const NOW = new Function(`return ${lit};`)();
  if (NOW.flags !== MAIN.flags) errors.push(`pin offset linear: PIN_VALUE's flags are ${NOW.flags}, main's ${MAIN.flags}`);
  const seen = (re, s) => { const m = s.match(re); return JSON.stringify([m && [...m], m?.index, m?.input, m?.groups, RegExp.$1, RegExp.$2, RegExp.lastMatch]); };
  let bad = 0, tried = 0, taken = 0;
  const check = (s) => {
    tried++;
    const want = seen(MAIN, s), got = seen(NOW, s);
    if (MAIN.test(s)) taken++;
    if (got !== want && bad++ < 5) errors.push(`pin offset linear: ${JSON.stringify(s.slice(0, 40))}: got ${got.slice(0, 160)}, want ${want.slice(0, 160)}`);
  };
  // Every string of up to 5 characters from these 15.
  const A = ['-', '0', '7', '.', 'p', 'x', 'e', 'm', 'r', 'v', 'h', 'w', '%', ' ', '+'];
  const walk = (s, n) => { check(s); if (n) for (const c of A) walk(s + c, n - 1); };
  walk('', 5);
  // Made-up longer ones, from pieces a typed offset is made of (a fixed seed, so every run tries the same).
  const P = ['-', '12', '0', '.', '.5', 'px', 'em', 'rem', 'vh', 'vw', '%', 'r', 'e', 'p', ' ', '1'];
  let seed = 178;
  const rnd = (k) => { seed = (seed * 1103515245 + 12345) >>> 0; return seed % k; };
  for (let i = 0; i < 200000; i++) { let s = ''; for (let k = 1 + rnd(12); k > 0; k--) s += P[rnd(P.length)]; check(s); }
  // And ones shaped like an offset (a sign, number pieces, a unit or near one), so many are taken.
  const N = ['7', '0', '12', '.', '.5'], U = ['px', 'em', 'rem', 'vh', 'vw', '%', 'pz', 'r', '', ' '];
  for (let i = 0; i < 100000; i++) {
    let s = rnd(3) ? '' : '-';
    for (let k = rnd(5); k >= 0; k--) s += N[rnd(N.length)];
    s += U[rnd(U.length)] + (rnd(6) ? '' : P[rnd(P.length)]);
    check(s);
  }
  if (tried < 1100000 || taken < 20000) errors.push(`pin offset linear: only ${tried} strings tried, ${taken} of them taken`);

  // A slow row ends the runs, so main's regex fails here in seconds, not minutes.
  let slow = false;
  const fast = (what, s, ok) => {
    if (slow) return;
    const t = performance.now(), m = NOW.exec(s), ms = performance.now() - t;
    if (ms > 100) { slow = true; errors.push(`pin offset linear: ${what} (${s.length} characters) took ${Math.round(ms)} ms`); }
    if (!!m !== ok) errors.push(`pin offset linear: ${what}: ${ok ? 'not taken' : 'taken'}`);
  };
  for (const n of [40000, 400000]) {
    const d = '7'.repeat(n);
    fast(`${n} digits and an x`, `${d}x`, false);
    fast(`${n} digits and a point`, `-${d}.`, false);
    fast(`${n} digits, px and a space`, `${d}px `, false);
    fast(`a point, ${n} digits and pz`, `.${d}pz`, false);
    fast(`${n} digits, a point and ${n} digits, then x`, `${d}.${d}x`, false);
    fast(`${n} digits and rem`, `${d}rem`, true);
    fast(`-${n} digits, a point, digits and %`, `-${d}.5%`, true);
  }
};
