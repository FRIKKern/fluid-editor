// J12 focus hover (focus-hover.js; ours, the oracle's canvas keeps the browser's focus outline): a block reached by
// Tab draws one .fe-indicator.is-hover on it with its pill, boxes equal to a pointer hover's on the same block; Tab
// away and Escape clear it; a pointer hover on another block wins, and the focused one comes back on leaving.
// Real key presses and real pointer moves. add(name, ok, detail) counts one row.
import { evalJs, pause, mouse, browser } from './lib/cmux.mjs';
import { near } from './lib/near.mjs';

export async function j12FocusHover(S, add) {
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
    const shape = (id, c) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, c, 7, c + 4], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } });
    fe.load({ version: 1, title: 't', sections: [sec('s', [shape('a', 15), shape('b', 20)]), sec('t', [shape('c', 15)])] }); await sleep(250);
    fe.select(null); document.getElementById('site-frame').contentWindow.scrollTo(0, 0); await sleep(200); return 1; })()`);
  // Away from the canvas: on the top bar, which takes no ring.
  const away = evalJs(S, `(() => { const q = document.querySelector('.bar').getBoundingClientRect(); return JSON.stringify([Math.round(q.left + 8), Math.round(q.top + q.height / 2)]); })()`);
  const centre = (id) => evalJs(S, `(() => { const f = document.getElementById('site-frame'), fr = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]').getBoundingClientRect();
    return JSON.stringify([Math.round(fr.left + q.left + q.width / 2), Math.round(fr.top + q.top + q.height / 2)]); })()`);
  const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument;
    const box = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((v) => Math.round(v * 10) / 10); };
    const rings = [...d.querySelectorAll('.fe-indicator.is-hover')], pills = [...d.querySelectorAll('.fe-label.is-on')];
    return JSON.stringify({ focus: d.activeElement?.dataset?.blockId || null, rings: rings.length, ring: box(rings[0]), pills: pills.map((p) => p.dataset.for), pill: box(pills[0]?.querySelector('.fe-label-tag')),
      block: Object.fromEntries([...d.querySelectorAll('.fe-block[data-block-id]')].map((e) => [e.dataset.blockId, box(e)])) }); })()`);
  const focus = (id) => evalJs(S, `(async () => { const f = document.getElementById('site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]').focus(); await new Promise((r) => setTimeout(r, 100)); return 1; })()`);
  const on = (r, id) => r.rings === 1 && r.pills.length === 1 && r.pills[0] === id && !!r.ring && near(r.ring, r.block[id], 1);

  mouse(S, 'move', ...away); await pause(100);
  const none = read();
  add('nothing drawn before', none.rings === 0 && none.pills.length === 0, JSON.stringify(none));
  focus('a'); browser(S, 'press', 'Tab'); await pause(150);
  const tabB = read();
  add('Tab onto a block draws one ring on it with its pill', tabB.focus === 'b' && on(tabB, 'b'), JSON.stringify(tabB));
  browser(S, 'press', 'Shift+Tab'); await pause(150);
  const tabA = read();
  add('Tab away moves it: one ring, on the newly focused block only', tabA.focus === 'a' && on(tabA, 'a'), JSON.stringify(tabA));
  browser(S, 'press', 'Escape'); await pause(150);
  const esc = read();
  add('Escape clears it', esc.rings === 0 && esc.pills.length === 0, JSON.stringify(esc));
  mouse(S, 'move', ...centre('a')); await pause(150);
  const hov = read();
  add('pointer hover on the same block: one ring with its pill', on(hov, 'a'), JSON.stringify(hov));
  add('ring box equal to the pointer hover\'s', !!tabA.ring && !!hov.ring && near(tabA.ring, hov.ring, 1), `focus ${tabA.ring} pointer ${hov.ring}`);
  add('pill box equal to the pointer hover\'s', !!tabA.pill && !!hov.pill && near(tabA.pill, hov.pill, 1), `focus ${tabA.pill} pointer ${hov.pill}`);
  mouse(S, 'move', ...away); await pause(150);
  focus('b'); browser(S, 'press', 'Shift+Tab'); await pause(150);
  const again = read();
  mouse(S, 'move', ...centre('b')); await pause(150);
  const other = read();
  add('a pointer hover on another block wins', again.focus === 'a' && on(again, 'a') && on(other, 'b'), JSON.stringify({ again, other }));
  mouse(S, 'move', ...away); await pause(150);
  const back = read();
  add('leaving the canvas gives it back to the focused block', back.focus === 'a' && on(back, 'a'), JSON.stringify(back));
  evalJs(S, `(() => { const f = document.getElementById('site-frame'); f.contentDocument.activeElement?.blur?.(); fe.select(null); return 1; })()`);
  await pause(100);
  const blurred = read();
  add('the focus leaving the canvas clears it', blurred.rings === 0 && blurred.pills.length === 0, JSON.stringify(blurred));
}
