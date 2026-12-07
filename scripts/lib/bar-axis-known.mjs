// Frozen Bar Chart value-axis known misses (docs/decisions/0008): each entry records the exact frozen-rule
// output (`expected`) so any unrelated failure (empty ticks, upright: false, or a different tick list) fails
// as DIFF instead of matching a known miss.
const fix = (v) => +v.toPrecision(12);
export const expTicksOf = (r) => Array.from({ length: Math.round((r.to - r.from) / r.step) + 1 }, (_, n) => fix(r.from + n * r.step));

export const BAR_AXIS_KNOWN = {
  'R bar': {
    what: 'CAP-T12BARAXIS2 R bar (320, 380, 350): read 0 to 400 by 80, frozen rule gives 0 to 400 by 100',
    size: '1 step (step 100 vs 80, 4 steps vs 5; 1 of 16 fresh cases)',
    kind: 'a',
    read: 'parity/findings/CAP-T12BARAXIS2.json',
    expected: { ticks: [0, 100, 200, 300, 400], upright: true },
  },
  'R flip': {
    what: 'CAP-T12BARAXIS2 R flip (320, 380, 350): read 0 to 400 by 80, frozen rule gives 0 to 400 by 100',
    size: '1 step (step 100 vs 80, 4 steps vs 5; 1 of 16 fresh cases)',
    kind: 'a',
    read: 'parity/findings/CAP-T12BARAXIS2.json',
    expected: { ticks: [0, 100, 200, 300, 400], upright: true },
  },
  'V bar': {
    what: 'CAP-T12BARAXIS2 V bar (520, 560, 540): read 0 to 640 by 160, tilted; frozen rule gives 0 to 600 by 100',
    size: '2 steps (6 steps vs 4, top 600 vs 640; 1 of 16 fresh cases)',
    kind: 'a',
    read: 'parity/findings/CAP-T12BARAXIS2.json',
    expected: { ticks: [0, 100, 200, 300, 400, 500, 600], upright: true },
  },
  bar3: {
    what: 'CAP-T12CHARTSERIES bar3 (3 series: 150/250/150, 200/100/300, 50/120/220): read 0 to 300 by 100, frozen rule gives 0 to 300 by 50',
    size: '3 steps (step 50 vs 100, 6 steps vs 3; 1 seen 3-series case)',
    kind: 'a',
    read: 'parity/findings/CAP-T12CHARTSERIES.json',
    expected: { ticks: [0, 50, 100, 150, 200, 250, 300], upright: true },
  },
};

export function classifyBarAxis(key, got, want, known = BAR_AXIS_KNOWN) {
  const exp = expTicksOf(want);
  const upright = got?.upright === true;
  const ticks = Array.isArray(got?.ticks) ? got.ticks : null;
  if (upright && JSON.stringify(ticks) === JSON.stringify(exp)) return { status: 'pass' };
  const entry = known[key];
  if (entry && got?.upright === entry.expected.upright && JSON.stringify(ticks) === JSON.stringify(entry.expected.ticks)) {
    const { what, size, kind, read } = entry;
    return { status: 'known', entry: { what, size, kind, read } };
  }
  return { status: 'diff' };
}
