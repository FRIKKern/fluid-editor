// X8: Move Backward on a group with a block between its members (CAP-GROUPBACKWARD.json, A and B agree, predictions first).
// Shapes P 1/2/7/8, Q 1/5/7/11, R 1/9/7/15 at z 1 2 3; R selected, P shift-pressed near its left edge (clear of Q). Backward
// once: 1 3 2, the DOM order kept, Backward off. Twice: nothing changes. Forward then: 2 1 3. zs are the desktop z in DOM order.
// The oracle marks off with the plain disabled attribute, ours with aria-disabled: each is read as off.
import { readFileSync } from 'node:fs';

export default async function ({ S, evalJs, groupCases }) {
  const F = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-GROUPBACKWARD.json', import.meta.url)));
  const areas = F.reads['A before'].stack.map((b) => b.desktop.split('/').map(Number));
  const bl = (id, area, z) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area, z, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1 + 6 * (z - 1), 2, 7 + 6 * (z - 1), 10], z, justify: 'flex-start', align: 'flex-start' } } });
  const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 20 }, blocks: ${JSON.stringify(['p', 'q', 'r'].map((id, i) => bl(id, areas[i], i + 1)))} }] }); await sleep(150);
    const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
    const block = (id) => d.querySelector('.fe-block[data-block-id="' + id + '"]');
    const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 };
    const click = (id, shiftKey, fx) => { const r = block(id).getBoundingClientRect(); const c = { ...o, shiftKey, clientX: r.left + r.width * fx, clientY: r.top + r.height / 2 }; block(id).dispatchEvent(new W.PointerEvent('pointerdown', { ...c, buttons: 1 })); d.dispatchEvent(new W.PointerEvent('pointerup', { ...c, buttons: 0 })); };
    const btn = (a) => document.querySelector('[data-tb="' + a + '"]');
    const on = (a) => !!btn(a) && btn(a).getAttribute('aria-disabled') !== 'true' && !btn(a).disabled;
    const read = () => ({ zs: [...d.querySelectorAll('.fe-block[data-block-id]')].map((el) => fe.model.sections[0].blocks.find((b) => b.id === el.dataset.blockId)).filter(Boolean).map((b) => String(b.layout.desktop.z)), order: [...d.querySelectorAll('.fe-block[data-block-id]')].map((el) => el.dataset.blockId).join(), fwd: on('z+'), back: on('z-') });
    const out = { before: read() };
    fe.select('s', 'r'); await sleep(50); click('p', true, 0.15); await sleep(80);
    out.group = read();
    btn('z-')?.click(); await sleep(80); out.once = read();
    btn('z-')?.click(); await sleep(80); out.twice = read();
    btn('z+')?.click(); await sleep(80); out.forward = read();
    fe.select(null);
    return JSON.stringify(out); })()`);
  const READS = [['before', 'before'], ['group', 'group'], ['backward once', 'once'], ['backward twice', 'twice'], ['forward once', 'forward']];
  for (const run of ['A', 'B']) for (const [read, k] of READS) {
    const want = F.reads[`${run} ${read}`], g = got[k], diffs = [];
    if (g.zs.join(' ') !== want.zs.join(' ')) diffs.push(`zs: oracle ${want.zs.join(' ')}, ours ${g.zs.join(' ')}`);
    if (g.order !== 'p,q,r') diffs.push(`the DOM order: ours ${g.order}, the oracle keeps P Q R`);
    if (want.btnState) for (const [a, name] of [['fwd', 'Move Forward'], ['back', 'Move Backward']]) {
      const w = !want.btnState[name].disabled;
      if (g[a] !== w) diffs.push(`${name}: oracle ${w ? 'on' : 'off'}, ours ${g[a] ? 'on' : 'off'}`);
    }
    groupCases.push({ name: `X8 group Move Backward ${run} ${read}`, diffs });
  }
}
