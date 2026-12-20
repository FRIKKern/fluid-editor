// Gate B scores one width after measurement. Callers supply any named vertical deviations.
// This module has no browser dependencies.
export function scoreBoxes(a, b, map, tol, listed) {
  const sameX = (a, b) => Math.abs(a[0] - b[0]) <= tol && Math.abs(a[2] - b[2]) <= tol;
  const fails = [], kept = [];
  let n = 0;
  for (const [key, ba] of Object.entries(a.boxes)) {
    n++;
    const bb = b.boxes[key];
    if (!bb) fails.push({ block: key, reason: 'missing on ours' });
    else if (ba.some((v, i) => Math.abs(v - bb[i]) > tol)) {
      const target = listed.has(key) && sameX(ba, bb) ? kept : fails;
      target.push({ block: key, oracle: ba, ours: bb });
    }
  }
  // A block only ours draws is a miss too, and a width where the oracle measured nothing has nothing to pass.
  for (const key of Object.keys(b.boxes)) if (!(key in a.boxes)) {
    n++;
    fails.push({ block: key, reason: 'only on ours' });
  }
  if (!Object.keys(a.boxes).length) {
    n++;
    fails.push({ block: '(none)', reason: 'no blocks measured on the oracle at this width' });
  }
  // --swap with no section swapped measures the oracle against itself: a skip-pass, so a fail.
  if (map && !b.swapped) { n++; fails.push({ block: '(none)', reason: 'no section swapped' }); }
  return { n, fails, kept };
}
