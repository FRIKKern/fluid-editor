// R2: a written Text widened from 1/2/6/10 to line 18 falls to 1/2/4/18 when let go; a Shape starting in its old rows with no
// shared column (5/18/11/24) and a Shape under its old end (12/2/18/8) each rise by the fall, 2 (CAP-R2OLDROWS.json, R1 and R2
// agree, predictions first). The real mouse on the east handle, then Escape lets it go.
import { readFileSync } from 'node:fs';

export default async function ({ S, evalJs, pause, mouse, viewport, browser, groupCases }) {
  const F = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-R2OLDROWS.json', import.meta.url)));
  const text = F.steps.find((x) => x[0] === 'keysFast')[1], area = (t) => t.split('/').map(Number);
  const ly = (a) => ({ desktop: { area: area(a), z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } });
  for (const run of ['R1', 'R2']) {
    const was = F.reads[`${run} start`].areas.map((x) => x[0]), want = F.reads[`${run} let go`].areas.map((x) => x[0]);
    const drop = F.reads[`${run} dropped`].areas.map((x) => x[0]);
    viewport(S, 1600, 945); await pause(150);
    const blocks = was.map((a, k) => (k ? { id: `o${k}`, type: 'shape', fill: '#ccc', label: `o${k}`, layout: ly(a) } : { id: 't', type: 'text', label: 't', html: `<p>${text}</p>`, layout: ly(a) }));
    const rows = Math.max(...was.map((a) => area(a)[2])) - 1;
    evalJs(S, `(async () => { fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: ${rows}, mobile: 6 }, blocks: ${JSON.stringify(blocks)} }] }); await new Promise((r) => setTimeout(r, 200)); fe.select('s', 't'); return 1; })()`); await pause(200);
    const p = evalJs(S, `(() => { const f = document.getElementById('site-frame'), q = f.getBoundingClientRect(), h = f.contentDocument.querySelector('.fe-handle[data-dir="e"]').getBoundingClientRect(); return JSON.stringify([q.left + h.left + h.width / 2, q.top + h.top + h.height / 2]); })()`);
    const dx = F.steps.find(x => x[0] === 'drag' && x[3] === 'e')[4];
    mouse(S, 'move', p[0], p[1]); await pause(30); mouse(S, 'down', p[0], p[1], { buttons: 1 }); await pause(30);
    for (let n = 1; n <= 12; n++) { mouse(S, 'move', p[0] + (dx * n) / 12, p[1], { buttons: 1 }); await pause(12); }
    mouse(S, 'up', p[0] + dx, p[1]); await pause(80);
    const read = () => evalJs(S, `JSON.stringify(fe.model.sections[0].blocks.map((x) => x.layout.desktop.area.join('/')))`);
    const held = read();
    groupCases.push({ name: `R2 ${run} CAP-R2OLDROWS at the drop`, diffs: drop.map((w, k) => held[k] !== w && `block ${k}: oracle ${w}, ours ${held[k]}`).filter(Boolean) });
    browser(S, 'press', 'Escape'); await pause(150);
    const got = read();
    groupCases.push({ name: `R2 ${run} a Text that falls on widening lifts blocks in its old rows by the fall`, diffs: want.map((w, k) => got[k] !== w && `${k ? `Shape ${k}` : 'text'}: oracle ${w}, ours ${got[k]}`).filter(Boolean) });
  }
  viewport(S, 1600, 1000); await pause(120);
}
