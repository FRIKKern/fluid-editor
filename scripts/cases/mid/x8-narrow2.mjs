// X8: the narrowing lag, refit 2, built (CAP-X8NARROW2.json, predictions pushed first in CAP-X8NARROW2-PREDICTED.json; runs A
// and B read the same). Each of the 7 setups replayed in our editor from its start read: a written Text and its Shapes, the
// Text selected and the Shapes shift-pressed (v6: both), the group pulled 470 px narrower by its south-east corner (v5: 353),
// then the next layout gesture, the Text's south side 41 down (v7: the outside Shape below the line). Compared with the
// oracle's dropped, next and next let go reads, run A, each also checked against run B. The short Text grows its overflow
// rounded up and the other blocks take it rounded. Two named misses, frozen (docs/KNOWN-MISSES.md, 0008 (a)): v3's Shape
// across L grows 2 at 1.36 over where ours grows 1, and v7's Shape across L stays where ours grows it 2.
// And refit 2's Text under half a row over, which is not short: nothing drifts and its next gesture takes it from its kept
// rows (CAP-X8LAG2.json m3, 0.09 over; CAP-X8NARROW.json A u3, 0.27 over; u2, under its rows, for contrast); ours grew it to
// its content at the press, 1 row more.
import { readFileSync } from 'node:fs';

const KNOWN = {
  v3: { why: 'frozen (0008 a): the oracle grows the Shape across the Text\'s line 2 rows at 1.36 over, refit 2 rounds to 1 (as u4)', diffs: ['block 2: oracle 2/9/11/12, ours 2/9/10/12'] },
  v7: { why: 'frozen (0008 a): the oracle leaves the Shape across the Text\'s line when the next gesture pulls another block; refit 2 grows it 2', diffs: ['block 2: oracle 2/9/8/12, ours 2/9/10/12'] },
};
// [finding, read prefix, group members besides the Text, group pull in px, block the next gesture pulls]
const SETUPS = [
  ...[['v1', [1], -470, 0], ['v2', [1], -470, 0], ['v3', [1], -470, 0], ['v4', [1], -470, 0], ['v5', [1], -353, 0], ['v6', [1, 2], -470, 0], ['v7', [1], -470, 2]].map(([v, ...x]) => ['CAP-X8NARROW2', v, ...x]),
  ['CAP-X8LAG2', 'm3', [1], -235, 0], ['CAP-X8NARROW', 'u2', [1], -470, 0], ['CAP-X8NARROW', 'u3', [1], -353, 0],
];
// The keys typed last before a setup's start read: its Text.
const textOf = (F, start) => { let t = null; for (const s of F.steps) { if (s[0] === 'keysFast') t = s[1]; if (s[0] === 'read' && s[1] === start) return t; } return null; };

export default async function ({ S, evalJs, groupCases }) {
  for (const [file, v, members, dx, k] of SETUPS) {
    const F = JSON.parse(readFileSync(new URL(`../../../parity/findings/${file}.json`, import.meta.url)));
    // CAP-X8NARROW2 and CAP-X8NARROW read each setup in runs A and B; CAP-X8LAG2 once.
    const A = file === 'CAP-X8LAG2' ? v : `A ${v}`, B = file === 'CAP-X8NARROW2' ? `B ${v}` : null, text = textOf(F, `${A} start`);
    const start = F.reads[`${A} start`].areas.map((a) => a[0]);
    const got = evalJs(S, `(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const start = ${JSON.stringify(start)}, text = ${JSON.stringify(text)};
      fe.setBp('desktop');
      fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 30, mobile: 40 }, blocks: [] }] }); await sleep(150);
      fe.addBlock('s', 'Text'); for (let i = 1; i < start.length; i++) fe.addBlock('s', 'Shape'); await sleep(200);
      const next = JSON.parse(JSON.stringify(fe.model));
      next.sections[0].blocks.forEach((b, i) => { b.id += '-' + i; b.layout.desktop.area = start[i].split('/').map(Number); b.layout.desktop.z = i + 1; if (b.type === 'text') b.html = '<p>' + text + '</p>'; });
      fe.load(next); await sleep(250);
      const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, ids = fe.model.sections[0].blocks.map((b) => b.id), block = (i) => d.querySelector('.fe-block[data-block-id="' + ids[i] + '"]');
      const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0 }, at = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const down = (el, x, y, more = {}) => el.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, ...more, clientX: x, clientY: y, buttons: 1 }));
      const move = (x, y) => d.dispatchEvent(new W.PointerEvent('pointermove', { ...o, clientX: x, clientY: y, buttons: 1 }));
      const up = (x, y, more = {}) => d.dispatchEvent(new W.PointerEvent('pointerup', { ...o, ...more, clientX: x, clientY: y, buttons: 0 }));
      const pull = async (h, dx, dy) => { const [x, y] = at(h); down(h, x, y); move(x + 14, y); await sleep(15); move(x, y); await sleep(15); for (let s = 1; s <= 8; s++) { move(x + s * dx / 8, y + s * dy / 8); await sleep(15); } up(x + dx, y + dy); await sleep(100); };
      const areas = () => ids.map((id) => fe.model.sections[0].blocks.find((b) => b.id === id).layout.desktop.area.join('/'));
      fe.select('s', ids[0]); await sleep(60);
      for (const i of ${JSON.stringify(members)}) { const [x, y] = at(block(i)); down(block(i), x, y, { shiftKey: true }); up(x, y, { shiftKey: true }); await sleep(60); }
      const corner = d.querySelector('.fe-indicator.is-group .fe-handle[data-dir="se"]');
      if (!corner || fe.selIds.length !== ${members.length + 1}) return JSON.stringify({ error: 'no group of ${members.length + 1} blocks' });
      await pull(corner, ${dx}, 0);
      const dropped = areas();
      fe.select(null); await sleep(30);
      fe.select('s', ids[${k}]); await sleep(60);
      const h = [...d.querySelectorAll('.fe-handle[data-dir="s"]')].find((e) => e.getBoundingClientRect().width > 0);
      if (!h) return JSON.stringify({ error: 'no south handle on block ${k + 1}' });
      await pull(h, 0, 41);
      const nextAreas = areas();
      fe.select(null); await sleep(150);
      return JSON.stringify({ dropped, next: nextAreas, letGo: areas() }); })()`);
    for (const [key, read] of [['dropped', 'dropped'], ['next', 'next'], ['letGo', 'next let go']]) {
      const want = F.reads[`${A} ${read}`].areas.map((a) => a[0]), b = B && F.reads[`${B} ${read}`].areas.map((a) => a[0]);
      const diffs = got.error || !text ? [got.error || 'no text typed before the start read'] : want.map((w, i) => got[key][i] !== w && `block ${i + 1}: oracle ${w}, ours ${got[key][i]}`).filter(Boolean);
      if (b && b.join() !== want.join()) diffs.push(`run B reads ${b.join(' ')}, A ${want.join(' ')}`);
      // A named miss stays named only while ours misses it exactly as frozen; any other result fails.
      const miss = key !== 'dropped' && file === 'CAP-X8NARROW2' && KNOWN[v];
      const exact = Boolean(miss && JSON.stringify(diffs) === JSON.stringify(miss.diffs));
      if (miss && !exact) diffs.push(`named miss ${miss.diffs.join('; ')} changed`);
      groupCases.push({ name: `X8 narrowing refit 2 ${file === 'CAP-X8NARROW2' ? '' : `${file} `}${v} ${read}`, diffs, ...(exact ? { known: miss.why } : {}) });
    }
  }
}
