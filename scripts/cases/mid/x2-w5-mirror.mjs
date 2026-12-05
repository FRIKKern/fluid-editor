// X2: a 5 wide Shape on the right margin track at 1600 (1/22/7/27) takes the mirror, the right edge leading, as 4, 7, 8 and
// 10 wide do: held 10% in from its left and moved left, a step at about -51 to -57, -135, -194 to -200 and -253 to -258
// (CAP-X2W5.json, R1 and R2 agree, predictions pushed first in CAP-X2W5-PREDICTED.json). The capture's hold moves 14px first.
import { readFileSync } from 'node:fs';

export default async function ({ S, evalJs, pause, viewport, groupCases }) {
  const F = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-X2W5.json', import.meta.url))).reads;
  viewport(S, 1600, 945); await pause(250);
  for (const run of ['R1', 'R2']) {
    const start = F[`${run} w5 start`].areas[0][0].split('/').map(Number), rings = Object.entries(F).filter(([k, v]) => k.startsWith(`${run} w5 `) && v.ring !== undefined);
    const ly = { area: start, z: 1, justify: 'flex-start', align: 'flex-start' };
    const model = { version: 1, title: 'hold', sections: [{ id: 'hold', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 6 }, blocks: [{ id: 'held', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'held', layout: { desktop: ly, mobile: { ...ly, area: [1, 2, 7, 10] } } }] }] };
    const out = evalJs(S, `(async () => { const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow; const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      fe.load(${JSON.stringify(model)}); fe.setBp('desktop'); await sleep(120); W.scrollTo(0, 0); await sleep(30);
      const b = d.querySelector('.fe-block[data-block-id="held"]'), o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 };
      fe.select('hold', 'held'); await sleep(30);
      const q = b.getBoundingClientRect(), x = q.left + q.width * 0.1, y = q.top + q.height / 2;
      b.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, clientX: x, clientY: y, buttons: 1 }));
      const go = (m) => d.dispatchEvent(new W.PointerEvent('pointermove', { ...o, clientX: x + m[0], clientY: y + m[1], buttons: 1 }));
      go([14, 0]); await sleep(15);
      const got = [];
      for (const m of ${JSON.stringify(rings.map(([, v]) => v.at))}) { go(m); await sleep(25); const ring = d.querySelector('.fe-transform-indicator'); got.push(ring ? W.getComputedStyle(ring).gridArea : null); }
      d.dispatchEvent(new W.PointerEvent('pointercancel', { ...o, buttons: 0 })); await sleep(30);
      return JSON.stringify(got); })()`);
    rings.forEach(([k, v], i) => groupCases.push({ name: `hold CAP-X2W5 ${k}`, diffs: out[i] !== v.ring ? [`ring: oracle ${v.ring}, ours ${out[i]}`] : [] }));
  }
  viewport(S, 1600, 1000); await pause(120);
}
