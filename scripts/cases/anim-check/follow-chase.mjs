// Follow's chase (CAP-T15CHASE.json): ours, chaser() from animations.js run on a 1 ms frame clock, against every
// traced step. Each trace is normalized by its own start and end (the seen CAP-T15FRESH* steps by the 86.3 px pose,
// as their predictions did, since some still ring at their end; CAP-T15FOLLOW's steps come normalized), and passes
// at rms .03 or less with one start delay from 0 to 400 ms fitted. The misses named below are the reads' own.
import { readFileSync } from 'node:fs';
import * as anim from '../../../app/src/animations.js';

const finding = (name) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${name}.json`, import.meta.url)));
const TOL = 0.03, MAX_DELAY = 400, POSE = 86.3;
const MISSES = {
  'CAP-T15CHASE A out 0.3-0.9': 'the first trace of its run, delay 0 (rms .043 in the finding); its B trace passes',
  'CAP-T15CHASE A out 0.75-0.75': 'the first trace of its run, delay 0 (rms .031 in the finding); its B trace passes',
  'CAP-T15FRESH2 T0.8-0.15 back': 'a 132 ms frame gap where it starts (named in the finding)',
  'CAP-T15FRESH3 T0.2-0.4 out': 'a 59 ms frame gap where it starts',
  'CAP-T15FRESH3 T0.5-0.95 back': 'it starts at 73.9 px, still ringing from the step out, not at rest',
};

// Ours: the drawn Offset X, every ms for 3.4 s after the aim, normalized to the step.
function ours(smoothing, bounce) {
  let frame = null;
  const win = { getComputedStyle: () => ({ transform: 'none', opacity: '1' }), requestAnimationFrame: (f) => { frame = f; return 1; }, cancelAnimationFrame: () => { frame = null; } };
  const el = { ownerDocument: { defaultView: win }, style: {} };
  const a = { ...anim.newAnimation('follow'), end: ['100%', '0°', '100%', '100%', '100px', '0px', '0°', '0°'], motion: 'Attract', smoothing: String(smoothing), bounce: String(bounce) };
  const to = anim.followPose(a, 50, 0, 100), c = anim.chaser(el, a);
  c.aim(to);
  const x = [];
  for (let t = 0; t <= 3000 + MAX_DELAY; t++) { const f = frame; frame = null; f?.(t); x.push(parseFloat(el.style.translate) || 0); }
  return x.map((v) => v / to.xpx);
}
const tx = (m) => Number(/matrix\(([^)]*)\)/.exec(String(m))?.[1].split(',')[4] ?? 0);
const rmsAt = (curve, pts) => {
  let best = Infinity;
  for (let d = 0; d <= MAX_DELAY; d++) {
    const r = Math.sqrt(pts.reduce((n, [t, v]) => { const u = t - d, i = Math.floor(u); return n + ((u <= 0 ? 0 : curve[i] + (curve[i + 1] - curve[i]) * (u - i)) - v) ** 2; }, 0) / pts.length);
    best = Math.min(best, r);
  }
  return best;
};

export default async function ({ add, knownMiss }) {
  if (typeof anim.chaser !== 'function') { add('Follow chase: animations.js exports chaser', false, 'no chaser'); return; }
  const curves = new Map(), curveOf = (s, b) => curves.get(`${s}-${b}`) ?? curves.set(`${s}-${b}`, ours(s, b)).get(`${s}-${b}`);
  const score = (what, s, b, pts) => {
    const rms = rmsAt(curveOf(s, b), pts), ok = rms <= TOL;
    if (!ok && MISSES[what]) knownMiss(`Follow chase: ${what}`, MISSES[what], rms.toFixed(3));
    else add(`Follow chase: ${what}`, ok, rms.toFixed(3));
    return ok;
  };
  // The 32 unseen traces, each by its own start and end, up to 3000 ms after the move.
  let pass = 0, n = 0;
  for (const [name, r] of Object.entries(finding('CAP-T15CHASE').reads)) {
    if (!r.seen) continue;
    const [s, b] = name.split(' ').at(-1).split('-').map(Number), x = r.seen.map(([t, m]) => [t, tx(m)]), x0 = x[0][1], x1 = x.at(-1)[1];
    n++; if (score(`CAP-T15CHASE ${name}`, s, b, x.filter(([t]) => t <= 3000).map(([t, v]) => [t, (v - x0) / (x1 - x0)]))) pass++;
  }
  add(`Follow chase: CAP-T15CHASE ${pass} of ${n}, 30 of 32 or better`, n === 32 && pass >= 30, `${pass} of ${n}`);
  // Seen: CAP-T15FOLLOW's steps, from the move (their times start after their own fitted delay).
  for (const c of finding('CAP-T15FOLLOW').steps) score(`CAP-T15FOLLOW Smoothing ${c.row.smoothing} Bounce ${c.row.bounce} at ${c.delayMs} ms`, +c.row.smoothing, +c.row.bounce, c.at.map(([t, v]) => [t + c.delayMs, v]));
  // Seen: the fresh rounds' Follow steps, out to 300, 0 and back to 900, 900.
  for (const f of ['CAP-T15FRESH', 'CAP-T15FRESH2', 'CAP-T15FRESH3']) for (const [name, r] of Object.entries(finding(f).reads)) {
    if (!name.startsWith('T')) continue;
    const [s, b] = name.slice(1).split('-').map(Number);
    score(`${f} ${name} out`, s, b, r.moves['1:300,0'].map(([t, m]) => [t, tx(m) / POSE]));
    score(`${f} ${name} back`, s, b, r.moves['2:900,900'].map(([t, m]) => [t, (POSE - tx(m)) / POSE]));
  }
}
