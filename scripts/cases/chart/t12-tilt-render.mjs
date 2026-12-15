// Compare the actual SVG with the two sets of measured angles, including the five misses
// of the original width prediction. The predictions supply inputs only.
import { readFileSync } from 'node:fs';
import { demoModel } from '../../../app/src/demo.js';
import { renderSection } from '../../../app/src/render.js';
import { SEEN_SETS, TOLERANCE } from './t12-tilt-width-fit.mjs';

const read = (file) => JSON.parse(readFileSync(new URL(`../../../parity/findings/CAP-T12${file}.json`, import.meta.url)));
const base = demoModel().sections[0];
const render = (chartData) => renderSection({ ...base, blocks: [{
  id: 'c', type: 'shape', layout: base.blocks[0].layout, standin: 'chart', label: 'Chart',
  chartData,
}] }, { sections: [] });

export default ({ is }) => {
  for (const data of [[], 'bad', [null], [['Name', 'Value'], ['A', 'invalid']]]) {
    const html = render(data);
    is(`T12 tilt: finite SVG for ${JSON.stringify(data)}`, html.includes('data-value-axis=') && !/NaN|Infinity/.test(html));
  }
  const seen = Object.entries(read('TILT-SCORE').reads).map(([key, r]) => {
    const name = key.split(' ')[0];
    return [name, SEEN_SETS[name], r];
  });
  const inputs = read('TILT4-PREDICTED').predicted;
  const next = Object.entries(read('TILT4').readByMeasure).map(([key, r]) => [key, inputs[key].labels, r]);
  is('T12 tilt: eight early sets and all P-W sets', seen.length === 8 && next.map(([k]) => k).join('') === 'PQRSTUVW');
  for (const [key, labels, r] of [...seen, ...next]) {
    const html = render([['Label', 'Population'], ...labels.map((s, i) => [s, i === 1 ? '250' : '150'])]);
    const angle = parseFloat(r.angle);
    const bars = [...html.matchAll(/<rect x="([^"]+)" y="[^"]+" width="([^"]+)" [^>]*class="fe-chart-bar"/g)];
    const words = [...html.matchAll(/<text ([^>]*text-anchor="(?:middle|end)" class="fe-chart-text fe-chart-category")>([^<]*)<\/text>/g)];
    const band = Number(bars[1]?.[1]) - Number(bars[0]?.[1]);
    if (key === 'R') {
      const left = Number(bars[0]?.[1]) - band * 0.055;
      is(`T12 TILT4 R: Narvik first keeps left margin 54 and band width 132.1667 (got ${left}, ${band})`,
        Math.abs(left - 54) < 0.001 && Math.abs(band - (450.5 - 54) / 3) < 0.001);
    }
    if (r.band) {
      is(`T12 tilt ${key}: band width ${r.band} (got ${band.toFixed(1)})`, Math.abs(band - r.band) <= 1);
    }
    const angles = words.map(([, attrs]) => Number(/rotate:-([\d.]+)deg/.exec(attrs)?.[1] ?? 0));
    is(`T12 tilt ${key}: ${angle} degrees (got ${angles.join(', ')})`, words.length === 3 && angles.every((a) =>
      angle === 0 ? a === 0 : a > 0 && Math.abs(a - angle) <= TOLERANCE));
    is(`T12 tilt ${key}: ${angle ? 'ends' : 'centres'} on bars, ellipses only on cut labels`,
      bars.length === 3 && words.length === 3 && words.every(([, attrs, text], i) => {
        const x = Number(/x="([^"]+)"/.exec(attrs)[1]);
        return Math.abs(x - Number(bars[i][1]) - bars[i][2] / 2) < 1
          && attrs.includes('text-anchor="end"') === (angle > 0)
          && (r.cut ? text.endsWith('…') && text.length > 1 && labels[i].startsWith(text.slice(0, -1)) : text === labels[i]);
      }));
  }
};
