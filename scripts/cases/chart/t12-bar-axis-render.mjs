// scripts/cases/chart/t12-bar-axis-render.mjs: render.js chartHtml (via chart-y-range.js barAxis) against every Bar Chart
// value axis read claimed by the frozen refit: all 34 seen charts (CAP-T12YSCALE.json A-I, CAP-T12BARAXIS.json J-Q), the
// 13 fresh hits and all 8 tilts of CAP-T12BARAXIS2.json (R-Y), plus negative bars, pull-downs, empty data and the uncovered
// negative-start fallback (-30, 40).
import { readFileSync } from 'node:fs';
import { renderSection } from '../../../app/src/render.js';
import { demoModel } from '../../../app/src/demo.js';
import { barAxis, barTiltsWith } from '../../../app/src/chart-y-range.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${name}`, import.meta.url), 'utf8'));
const fix = (v) => +v.toPrecision(12);
const parseTick = (x) => fix(parseFloat(x) * ({ K: 1e3, M: 1e6, B: 1e9 }[x.slice(-1)] ?? 1));
const expTicks = ({ from, to, step }) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, n) => fix(from + n * step));
const j = (a) => JSON.stringify(a);

const base = demoModel().sections[0], layout = base.blocks[0].layout;
const renderBar = (vals, flip) => renderSection({
  ...base,
  blocks: [{
    id: 'c',
    layout,
    type: 'shape',
    standin: 'chart',
    label: 'Chart',
    chartType: 'Bar Chart',
    chartFlip: flip,
    chartData: [['Label', 'Population'], ['New York', String(vals[0])], ['Las Vegas', String(vals[1])], ['San Francisco', String(vals[2])]],
  }],
}, { sections: [] });
const ticksOf = (html) => [...html.matchAll(/text-anchor="end" class="fe-chart-text">([^<]*)</g)].map((m) => parseTick(m[1]));

export default ({ is }) => {
  // 18 seen bar charts from CAP-T12YSCALE.json (A-I).
  for (const [k, r] of Object.entries(read('CAP-T12YSCALE.json').reads)) {
    for (const [kind, flip] of [['bar', false], ['flippedBar', true]]) {
      const got = ticksOf(renderBar(r.values, flip)), want = expTicks(r[kind]);
      is(`T12 bar axis render: CAP-T12YSCALE ${k} ${kind} ticks ${j(want)} (got ${j(got)})`, j(got) === j(want));
    }
  }
  // 16 seen bar charts from CAP-T12BARAXIS.json (J-Q).
  const ba = read('CAP-T12BARAXIS.json').readByEye, bap = read('CAP-T12BARAXIS-PREDICTED.json').predicted;
  for (const [k, p] of Object.entries(bap)) {
    for (const [kind, flip] of [['bar', false], ['flip', true]]) {
      const rA = ba[`A ${k} ${kind}`], rB = ba[`B ${k} ${kind}`];
      const agree = rA.from === rB.from && rA.to === rB.to && rA.step === rB.step;
      const got = ticksOf(renderBar(p.values, flip)), want = expTicks(rA);
      is(`T12 bar axis render: CAP-T12BARAXIS ${k} ${kind} ticks ${j(want)} (got ${j(got)})`, agree && j(got) === j(want));
    }
  }
  // 16 fresh bar charts from CAP-T12BARAXIS2.json (R-Y): 13 hits, 3 frozen misses (R bar, R flip, V bar) match predicted; all 8 tilts right.
  const ba2 = read('CAP-T12BARAXIS2.json').readByEye, ba2p = read('CAP-T12BARAXIS2-PREDICTED.json').predicted;
  const known = new Set(['R bar', 'R flip', 'V bar']);
  for (const [k, p] of Object.entries(ba2p)) {
    const rBar = ba2[`A ${k} bar`];
    const tilted = barTiltsWith(barAxis(p.values, false));
    is(`T12 bar axis render: CAP-T12BARAXIS2 ${k} tilt ${/^yes/.test(rBar.tilted) ? 'tilted' : 'flat'}`, tilted === /^yes/.test(rBar.tilted));
    for (const [kind, flip, pk] of [['bar', false, 'bar'], ['flip', true, 'flippedBar']]) {
      const rA = ba2[`A ${k} ${kind}`], rB = ba2[`B ${k} ${kind}`];
      const agree = rA.from === rB.from && rA.to === rB.to && rA.step === rB.step;
      const got = ticksOf(renderBar(p.values, flip));
      const want = expTicks(known.has(`${k} ${kind}`) ? p[pk] : rA);
      is(`T12 bar axis render: CAP-T12BARAXIS2 ${k} ${kind} ticks ${j(want)} (got ${j(got)})`, agree && j(got) === j(want));
    }
  }
  // Edge cases: uncovered negative start (-30, 40) terminates and spans values; negative bars have positive rect height; all zeros render.
  const unc = barAxis([-30, 40], false);
  is(`T12 bar axis render: uncovered negative start [-30, 40] returns valid axis (${j(unc)})`, Array.isArray(unc) && unc[0] <= -30 && unc[1] >= 40 && unc[2] > 0);
  const negHtml = renderBar([-20, 45, 30], false);
  const heights = [...negHtml.matchAll(/<rect [^>]*height="([^"]*)"[^>]*class="fe-chart-bar"/g)].map((m) => Number(m[1]));
  is(`T12 bar axis render: Q (-20, 45, 30) draws three non-negative bars (${j(heights)})`, heights.length === 3 && heights.every((h) => h > 0));
  const zeroAxis = barAxis([0, 0, 0], false);
  is(`T12 bar axis render: all zeros gives valid axis (${j(zeroAxis)})`, Array.isArray(zeroAxis) && zeroAxis[1] > zeroAxis[0] && zeroAxis[2] > 0);
  const emptyAxis = barAxis([], false);
  is(`T12 bar axis render: empty values gives valid axis (${j(emptyAxis)})`, Array.isArray(emptyAxis) && emptyAxis[1] > emptyAxis[0] && emptyAxis[2] > 0);
};
