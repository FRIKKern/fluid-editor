// Grade supplied observations only. Capture, browser lifetime and reporting belong to feel-scorecard.mjs.
import { diffStates } from './trace.mjs';

// The keys that carry an area to another: plain arrows when the size holds, else the edges one by one; an end edge
// that moves out goes first, so the start edge has room to follow it.
export function keyPath([r0, c0, r1, c1], [R0, C0, R1, C1]) {
  const rep = (n, pos, neg, mods) => Array.from({ length: Math.abs(n) }, () => ({ key: n > 0 ? pos : neg, ...mods }));
  if (R1 - R0 === r1 - r0 && C1 - C0 === c1 - c0) {
    return [...rep(C0 - c0, 'ArrowRight', 'ArrowLeft', {}), ...rep(R0 - r0, 'ArrowDown', 'ArrowUp', {})];
  }
  const end = [
    ...rep(C1 - c1, 'ArrowRight', 'ArrowLeft', { meta: true }),
    ...rep(R1 - r1, 'ArrowDown', 'ArrowUp', { meta: true }),
  ];
  const start = [
    ...rep(C0 - c0, 'ArrowRight', 'ArrowLeft', { meta: true, shift: true }),
    ...rep(R0 - r0, 'ArrowDown', 'ArrowUp', { meta: true, shift: true }),
  ];
  return R1 > r1 || C1 > c1 ? [...end, ...start] : [...start, ...end];
}

function pct(xs, q) {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.max(0, Math.ceil(q * s.length) - 1)] : null;
}

export function scoreUndo(t, steps, afterUndo, afterRedo) {
  const u = diffStates(t.undo.afterUndo, afterUndo);
  const r = diffStates(t.after, afterRedo);
  const why = [...(steps === 1 ? [] : [`${steps} undo steps`]),
    ...u.map((x) => `undo: ${x}`), ...r.map((x) => `redo: ${x}`)];
  return { trace: t.id, pass: !why.length, why };
}

export function scoreKeys(t, path, actual) {
  const why = diffStates(t.after, actual);
  const keys = path.map((k) => `${k.meta ? 'Cmd+' : ''}${k.shift ? 'Shift+' : ''}${k.key}`).join(' ');
  return { trace: t.id, keys, pass: !why.length, why };
}

export function scoreFeel({ undo, keys, trivial, drag, typing, held, blockCount, commit }) {
  const LAT = { p95: 1, p99: 2 };
  const lat = (law, xs, what) => {
    const value = { p95: pct(xs, 0.95), p99: pct(xs, 0.99) };
    return { law, value, n: xs.length, threshold: LAT,
      pass: held && xs.length > 0 && value.p95 <= LAT.p95 && value.p99 <= LAT.p99,
      method: `frames missed per ${what} at 4x CPU (Emulation.setCPUThrottlingRate`
        + `${held ? '' : ', lost before the end'}) on a ${blockCount}-block page, desktop 1600px: `
        + `the input's trusted event timestamp and the rAF frame after the first canvas change it caused, `
        + `on the rAF clock; missed = present - input - 1, at least 0` };
  };
  const okUndo = undo.filter((r) => r.pass).length, okKeys = keys.filter((r) => r.pass).length;
  return [
    { law: 'UNDO-1', value: `${okUndo}/${undo.length}`, n: undo.length, threshold: 'every trace',
      pass: okUndo === undo.length,
      method: 'per trace: the gesture adds one fe.undoDepth step; one Cmd+Z reads as undo.afterUndo, '
        + 'Cmd+Shift+Z as after (diffStates)',
      failures: undo.filter((r) => !r.pass) },
    { law: 'KEY-1', value: `${okKeys}/${keys.length}`, n: keys.length, threshold: 'every non-trivial pointer trace',
      pass: keys.length > 0 && okKeys === keys.length,
      method: 'per drag or resize trace, from before: Arrow, Cmd+Arrow (end edges) and Cmd+Shift+Arrow '
        + '(start edges) for the target\'s area delta, then diffStates with after',
      trivial, failures: keys.filter((r) => !r.pass) },
    lat('LAT-1', drag, 'pointer move during a drag'),
    lat('LAT-2', typing, 'keystroke in a Text'),
  ].map((row) => ({ ...row, commit }));
}
