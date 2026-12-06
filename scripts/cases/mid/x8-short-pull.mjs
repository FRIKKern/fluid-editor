// X8: the block pulled after a group narrowing does not take the stored rows (CAP-SHORTPULL.json, shape and image). A written
// Text at 1/2/6/12 and a Shape (or an Image) at 2/14/9/20; the group narrowed 353 px by its south-east corner, which leaves the
// Text short; then the Shape pulled 1 row taller by its south side, the Image by its south-east corner straight down. The Text
// takes the stored rows; the pulled block ends 1 row taller, 2/10/10/14, not 2/10/11/14.
import { readFileSync } from 'node:fs';

export default async function ({ S, evalJs, groupCases }) {
  const F = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-SHORTPULL.json', import.meta.url)));
  const text = F.steps.find((x) => x[0] === 'keysFast')[1];
  for (const [run, kind, dir] of [['shape', 'Shape', 's'], ['image', 'Image', 'se']]) {
    const start = F.reads[`${run} start`].areas.map((a) => a[0]);
    const got = evalJs(S, `(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const start = ${JSON.stringify(start)}, text = ${JSON.stringify(text)};
      fe.setBp('desktop');
      fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 30, mobile: 40 }, blocks: [] }] }); await sleep(150);
      for (const k of ['Text', ${JSON.stringify(kind)}]) fe.addBlock('s', k); await sleep(200);
      const next = JSON.parse(JSON.stringify(fe.model));
      next.sections[0].blocks.forEach((b, i) => { b.id += '-' + i; b.layout.desktop.area = start[i].split('/').map(Number); b.layout.desktop.z = i + 1; if (b.type === 'text') b.html = '<p>' + text + '</p>'; });
      fe.load(next); await sleep(250);
      const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, ids = fe.model.sections[0].blocks.map((b) => b.id), block = (i) => d.querySelector('.fe-block[data-block-id="' + ids[i] + '"]');
      const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 }, at = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const down = (el, x, y, more = {}) => el.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, ...more, clientX: x, clientY: y, buttons: 1 }));
      const move = (x, y) => d.dispatchEvent(new W.PointerEvent('pointermove', { ...o, clientX: x, clientY: y, buttons: 1 }));
      const up = (x, y, more = {}) => d.dispatchEvent(new W.PointerEvent('pointerup', { ...o, ...more, clientX: x, clientY: y, buttons: 0 }));
      const pull = async (h, dx, dy) => { const [x, y] = at(h); down(h, x, y); move(x + 14, y); await sleep(15); move(x, y); await sleep(15); for (let k = 1; k <= 8; k++) { move(x + k * dx / 8, y + k * dy / 8); await sleep(15); } up(x + dx, y + dy); await sleep(100); };
      const areas = () => ids.map((id) => fe.model.sections[0].blocks.find((b) => b.id === id).layout.desktop.area.join('/'));
      // The group: the Text selected, the other block shift-pressed near its top-left corner (the oracle held the Image there).
      fe.select('s', ids[0]); await sleep(60);
      { const r = block(1).getBoundingClientRect(), x = r.left + r.width * 0.05, y = r.top + r.height * 0.05; down(block(1), x, y, { shiftKey: true }); up(x, y, { shiftKey: true }); await sleep(60); }
      const corner = d.querySelector('.fe-indicator.is-group .fe-handle[data-dir="se"]');
      if (!corner || fe.selIds.length !== 2) return JSON.stringify({ error: 'no group of both blocks' });
      await pull(corner, -353, 0);
      const dropped = areas();
      fe.select(null); await sleep(30);
      fe.select('s', ids[1]); await sleep(60);
      const h = d.querySelector('.fe-handle[data-dir="${dir}"]');
      if (!h) return JSON.stringify({ error: 'no ${dir} handle on the ${kind}' });
      await pull(h, 0, 41);
      const nextAreas = areas();
      fe.select(null); await sleep(150);
      return JSON.stringify({ dropped, next: nextAreas, letGo: areas() }); })()`);
    for (const [key, read] of [['dropped', 'dropped'], ['next', 'next'], ['letGo', 'next let go']]) {
      const want = F.reads[`${run} ${read}`].areas.map((a) => a[0]);
      groupCases.push({
        name: `X8 short pull ${run} ${read}`,
        diffs: got.error ? [got.error] : want.map((w, i) => got[key][i] !== w && `${['Text', kind][i]}: oracle ${w}, ours ${got[key][i]}`).filter(Boolean),
      });
    }
  }
}
