// X8: a Quote the gesture does not drag (CAP-X8OTHERQUOTE.json, R1 and R2 agree, predictions first). v5's build (a Quote, a
// written Text, a Shape; the group of all three 520 px narrower), then the Shape, not the Quote, dragged 2 rows (82 px) down.
// o1: the Quote keeps its rows. o2: the Text grows to its content. o3, a named miss: the Shape under the Text's line reads
// 15/9/21/12 on the oracle, ours pushes it by the Text's growth as well and gives 16.
import { readFileSync } from 'node:fs';

export default async function ({ S, evalJs, groupCases }) {
  const F = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-X8OTHERQUOTE.json', import.meta.url)));
  const text = F.steps.find((x) => x[0] === 'keysFast')[1], start = F.reads['R1 start'].areas.map((a) => a[0]);
  const got = evalJs(S, `(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const start = ${JSON.stringify(start)}, text = ${JSON.stringify(text)};
    fe.setBp('desktop');
    fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 30, mobile: 40 }, blocks: [] }] }); await sleep(150);
    for (const k of ['Quote', 'Text', 'Shape']) fe.addBlock('s', k); await sleep(200);
    const next = JSON.parse(JSON.stringify(fe.model));
    next.sections[0].blocks.forEach((b, i) => { b.id += '-' + i; b.layout.desktop.area = start[i].split('/').map(Number); b.layout.desktop.z = i + 1; if (b.type === 'text') b.html = '<p>' + text + '</p>'; });
    fe.load(next); await sleep(250);
    const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, ids = fe.model.sections[0].blocks.map((b) => b.id), block = (i) => d.querySelector('.fe-block[data-block-id="' + ids[i] + '"]');
    const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 }, at = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const down = (el, x, y, more = {}) => el.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, ...more, clientX: x, clientY: y, buttons: 1 }));
    const move = (x, y) => d.dispatchEvent(new W.PointerEvent('pointermove', { ...o, clientX: x, clientY: y, buttons: 1 }));
    const up = (x, y, more = {}) => d.dispatchEvent(new W.PointerEvent('pointerup', { ...o, ...more, clientX: x, clientY: y, buttons: 0 }));
    const pull = async (h, dx, dy) => { const [x, y] = at(h); down(h, x, y); move(x + 14, y); await sleep(15); move(x, y); await sleep(15); for (let k = 1; k <= 8; k++) { move(x + k * dx / 8, y + k * dy / 8); await sleep(15); } up(x + dx, y + dy); await sleep(100); };
    const group = () => d.querySelector('.fe-indicator.is-group .fe-handle[data-dir="e"]');
    // The group by shift presses; it must hold all three before the drop.
    const all = () => { const g = group()?.closest('.fe-indicator')?.getBoundingClientRect(); if (!g) return false; const r = ids.map((_, i) => block(i).getBoundingClientRect()); return g.top <= Math.min(...r.map((q) => q.top)) + 2 && g.bottom >= Math.max(...r.map((q) => q.bottom)) - 2 && g.right >= Math.max(...r.map((q) => q.right)) - 2 && g.right <= Math.max(...r.map((q) => q.right)) + 2; };
    fe.select('s', ids[0]); await sleep(60);
    for (const i of [1, 2]) { const [x, y] = at(block(i)); down(block(i), x, y, { shiftKey: true }); up(x, y, { shiftKey: true }); await sleep(60); }
    if (!all()) return JSON.stringify(['no group of all three']);
    await pull(group(), -520, 0);
    fe.select(null); await sleep(30);
    // The Shape, not the Quote, dragged 2 rows down.
    const [x, y] = at(block(2)); down(block(2), x, y); for (let k = 1; k <= 8; k++) { move(x, y + k * 82 / 8); await sleep(15); } up(x, y + 82); await sleep(100);
    fe.select(null);
    // In the read's order: a drop can reorder the model's list.
    return JSON.stringify(ids.map((id) => fe.model.sections[0].blocks.find((b) => b.id === id).layout.desktop.area.join('/'))); })()`);
  const NAMES = ['o1 the Quote keeps its rows', 'o2 the Text grows to its need', 'o3 the Shape under the Text moves by the drag only'];
  for (const run of ['R1', 'R2']) {
    const want = F.reads[`${run} next`].areas.map((a) => a[0]), after = F.reads[`${run} next let go`].areas.map((a) => a[0]);
    NAMES.forEach((name, i) => groupCases.push({
      name: `X8 other Quote ${run} ${name}`,
      diffs: [got[i] !== want[i] && `${['Quote', 'Text', 'Shape'][i]}: oracle ${want[i]}, ours ${got[i]}`, after[i] !== want[i] && `the oracle's let go reads ${after[i]}, not ${want[i]}`].filter(Boolean),
      // Named miss, not built: the push rule plus the drag gives the Shape 16/9/22/12.
      known: i === 2,
    }));
  }
}
