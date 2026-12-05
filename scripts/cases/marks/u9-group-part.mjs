// U9: a group partly out of view (CAP-U9PART.json, runs A and B alike, predictions pushed first). CAP-U9OFF's group, a Button
// and a Shape on row 1 of the first section, scrolled up 100 px at a time with no pointer event: it stays selected while any
// member is partly in view (at 500 the Button wholly above, the Shape partly in) and is let go at 600, when both are above.
// Each step puts our Shape's top where the oracle read it, then scores both members' selection against the read; our boxes
// must show the same in-or-above split, so a step that would test nothing fails instead.
import { readFileSync } from 'node:fs';

export default async function ({ S, evalJs, goto, viewport, pause, mouse, add, BASE }) {
  const R = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-U9PART.json', import.meta.url))).reads;
  viewport(S, 1600, 1400); goto(S, `${BASE}/index.html`); await pause(1500);
  evalJs(S, `(() => { const lay = (r, c, w, hh) => ({ desktop: { area: [r, c, r + hh, c + w], z: 1 }, mobile: { area: [1, 2, 7, 10], z: 1 } });
    const sec = (id, bl) => ({ id, theme: '', height: 'medium', valign: 'middle', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 }, blocks: bl });
    const B = { 0: [['u9pb', 'button', 1, 2, 6, 2], ['u9ph', 'shape', 1, 14, 6, 6]], 1: [['u9pc', 'button', 1, 2, 6, 2]] };
    fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [0, 1, 2, 3, 4].map((i) => sec('u9p' + i, (B[i] || []).map(([id, type, r, c, w, hh]) => ({ id, type, label: id, ...(type === 'shape' ? { fill: '#999' } : { text: 'B' }), layout: lay(r, c, w, hh) })))) }); return 'true'; })()`);
  await pause(500);
  const read = (id) => evalJs(S, `(() => { const q = document.querySelector('iframe').contentDocument.getElementById('block-${id}').closest('.fe-block'), r = q.getBoundingClientRect(); return JSON.stringify([q.dataset.isSelected === 'true', Math.round(r.top * 10) / 10, Math.round(r.bottom * 10) / 10]); })()`);
  const docTop = evalJs(S, `(() => { const f = document.querySelector('iframe'); return JSON.stringify(f.contentDocument.getElementById('block-u9ph').closest('.fe-block').getBoundingClientRect().top + f.contentWindow.scrollY); })()`);
  const frameTo = async (f) => { evalJs(S, `(() => { document.querySelector('iframe').contentWindow.scrollTo({ left: 0, top: ${Math.max(0, docTop - R[`A f${f} Shape`].block.box[1])}, behavior: 'instant' }); return 'true'; })()`); await pause(400); };
  const hit = async (id, mods = []) => {
    const p = evalJs(S, `(() => { const f = document.querySelector('iframe'), o = f.getBoundingClientRect(), q = f.contentDocument.getElementById('block-${id}').getBoundingClientRect(); return JSON.stringify([o.left + q.left + q.width / 2, o.top + q.top + q.height / 2]); })()`);
    mouse(S, 'move', p[0], p[1], { mods }); await pause(150); mouse(S, 'down', p[0], p[1], { buttons: 1, mods }); mouse(S, 'up', p[0], p[1], { mods }); await pause(600);
  };
  // The Button pressed, the Shape Shift pressed, as read; from here no pointer event, only the frame.
  await frameTo(0); await hit('u9pb'); await hit('u9ph', ['Shift']);
  const inView = (b) => b[1] + b[3] > 0;
  const miss = [];
  let partly = 0;
  for (let f = 0; f <= 1000; f += 100) {
    await frameTo(f);
    const ours = { Button: read('u9pb'), Shape: read('u9ph') };
    for (const m of ['Button', 'Shape']) {
      const a = R[`A f${f} ${m}`].block, b = R[`B f${f} ${m}`].block, sel = a.data['data-is-selected'] === 'true';
      if (sel !== (b.data['data-is-selected'] === 'true')) miss.push(`f${f} ${m}: runs A and B differ`);
      if (ours[m][2] > 0 !== inView(a.box)) miss.push(`f${f} ${m}: ours ${ours[m][2] > 0 ? 'in view' : 'above'}, the oracle's ${inView(a.box) ? 'in view' : 'above'} (bottom ${ours[m][2]})`);
      if (ours[m][0] !== sel) miss.push(`f${f} ${m}: ours ${ours[m][0] ? 'selected' : 'let go'}, read ${sel ? 'selected' : 'let go'}`);
    }
    if (ours.Button[2] <= 0 && ours.Shape[2] > 0 && ours.Button[0] && ours.Shape[0]) partly++;
  }
  add('a group scrolled up: kept while a member is partly in view, let go once both are above (CAP-U9PART, 22 of 22)', miss.length === 0 && partly >= 1, JSON.stringify({ partly, miss: miss.slice(0, 4) }));
  viewport(S, 1600, 1000); await pause(300);
}
