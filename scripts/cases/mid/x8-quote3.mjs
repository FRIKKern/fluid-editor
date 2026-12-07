// X8: a Quote running over more than a short Text, and a block ending on the line below the top (CAP-X8QUOTE3.json, A and B
// agree, predictions first). Each case's start read built, the group of all three pulled 600 px narrower, then the Quote dragged
// 2 rows (82 px) down. q1 (a Quote, a written Text, a Shape): the Text over 0.99 rows keeps its top and grows 1. q2 (a Quote,
// two Shapes, the Quote 2.57 rows short): the Shape ending on the line below the Quote's top moves 3, as the one under it does.
import { readFileSync } from 'node:fs';

export default async function ({ S, evalJs, groupCases }) {
  const F = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-X8QUOTE3.json', import.meta.url)));
  const text = F.steps.find((x) => x[0] === 'keysFast')[1];
  const CASES = [['q1', ['Quote', 'Text', 'Shape']], ['q2', ['Quote', 'Shape', 'Shape']]];
  for (const [q, kinds] of CASES) {
    const start = F.reads[`A ${q} start`].areas.map((a) => a[0]);
    const got = evalJs(S, `(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const start = ${JSON.stringify(start)}, text = ${JSON.stringify(text)};
      fe.setBp('desktop');
      fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 30, mobile: 40 }, blocks: [] }] }); await sleep(150);
      for (const k of ${JSON.stringify(kinds)}) fe.addBlock('s', k); await sleep(200);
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
      // In the read's order: a drop can reorder the model's list.
      const areas = () => ids.map((id) => fe.model.sections[0].blocks.find((b) => b.id === id).layout.desktop.area.join('/'));
      const all = () => { const g = group()?.closest('.fe-indicator')?.getBoundingClientRect(); if (!g) return false; const r = ids.map((_, i) => block(i).getBoundingClientRect()); return g.top <= Math.min(...r.map((q) => q.top)) + 2 && g.bottom >= Math.max(...r.map((q) => q.bottom)) - 2 && g.right >= Math.max(...r.map((q) => q.right)) - 2 && g.right <= Math.max(...r.map((q) => q.right)) + 2; };
      fe.select('s', ids[0]); await sleep(60);
      for (const i of [1, 2]) { const [x, y] = at(block(i)); down(block(i), x, y, { shiftKey: true }); up(x, y, { shiftKey: true }); await sleep(60); }
      if (!all()) return JSON.stringify({ dropped: ['no group of all three'], next: [], letGo: [] });
      await pull(group(), -600, 0);
      const dropped = areas();
      fe.select(null); await sleep(30);
      // The Quote dragged 2 rows down by its middle.
      const [x, y] = at(block(0)); down(block(0), x, y); for (let k = 1; k <= 8; k++) { move(x, y + k * 82 / 8); await sleep(15); } up(x, y + 82); await sleep(100);
      const nextAreas = areas();
      fe.select(null); await sleep(150);
      return JSON.stringify({ dropped, next: nextAreas, letGo: areas() }); })()`);
    for (const run of ['A', 'B']) {
      const drop = F.reads[`${run} ${q} dropped`].areas.map((a) => a[0]), want = F.reads[`${run} ${q} next`].areas.map((a) => a[0]), after = F.reads[`${run} ${q} next let go`].areas.map((a) => a[0]);
      const setup = drop.map((w, i) => got.dropped[i] !== w && `setup, ${kinds[i]} dropped: oracle ${w}, ours ${got.dropped[i]}`).filter(Boolean);
      for (const [read, key, wanted] of [['next', 'next', want], ['next let go', 'letGo', after]]) groupCases.push({
        name: `X8 Quote3 ${run} ${q} ${read}`,
        diffs: [...setup, ...wanted.map((w, i) => got[key][i] !== w && `${kinds[i]}: oracle ${w}, ours ${got[key][i]}`)].filter(Boolean),
      });
    }
  }
}
