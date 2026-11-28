// scrolling-check's rows for the blocks below a Scrolling block as its Wave Intensity falls by one step (CAP-T12BELOW.json,
// R2; R1 read alike). One new section per plan, a Scrolling block and a second block added after it, made on the desktop as the
// oracle's and arranged by arrow keys there, or in the phone view for a phone plan. Each plan is the oracle's section as its
// 'open' read found it: both blocks' desktop and phone areas and the section's rows. Then the view it was read in, Edit,
// Design, the plan's steps (a press on Wave Intensity, or a real ArrowLeft on the range), a let go, and each Cmd+Z, a row
// after each; for a phone plan whose read has it, one more back in Desktop View after the last Cmd+Z. Each row checks both
// blocks' desktop and phone areas, the section's rows in that view, the Scrolling block's height and line, the other block's
// top and height, and on a step row the wave in that view.
// Desktop: the Text block under the foot (a, 3/2/5/10), a row below (b, 4/2/6/10), 180 then 150; from 150 to 120 (c); 180
// then ArrowLeft (d). Phone: the Text block under it (e), a row below (f), 180 then 150; 180, 150 and 120 (g), whose first
// Cmd+Z gives back 150 with the rows a growth takes (1/2/7/10), not the 1/2/6/10 the fall left. A block with the Scrolling block's own area is stretched with it, not moved, as its foot grows
// and left as it falls: two Scrolling blocks as added (l: 150 then 0; m: 90, 180, 120), the Scrolling block made the Text
// block's 1/2/3/10 (p); in the phone view the Text block moved onto the top row (F of CAP-T12TOPFALL.json and h: 90, 150,
// 60; i: 180, 150) and a second Scrolling block there (k). A block on the top row with another area moves as CAP-T12TOPFALL
// A: q (a second Scrolling block made 1/2/3/14), n (a Button block), r (phone, the Text block made 1/2/3/6); and one on the
// second row as its C: o (a second Scrolling block), j (phone). After 150 and 0, 90 stretches the second Scrolling block
// by the growth, and on the desktop the phone stack turns only on that step (v; x in the phone view, CAP-T12TWIN.json). The
// section follows the desktop on the phone, as one made in the editor does.
// Xh and Yh (CAP-T12HELD.json X and Y), desktop: a press growth takes a Text block below down by the foot's change though
// the new foot does not reach it. As and Bs (CAP-T12SHORT.json A and B): a block on the top row and columns that ends above
// the foot stays as it grows. Ds (D): the phone stack follows the desktop as it was before each step. Hs, Is (H, I) and Hb,
// Hd, He and Ib (CAP-T12SHORTFALL.json): a fall of two steps or more, and a Text Size fall, on the desktop.
import { readFileSync } from 'node:fs';

const R2 = (f) => JSON.parse(readFileSync(new URL(`../parity/findings/${f}.json`, import.meta.url))).runs.R2.reads;
// CAP-T12HELD's X and Y as Xh and Yh (TOPFALL has an X and a Y), its Cmd+Z 'Z' as 'z'.
const OH = Object.fromEntries(Object.entries(R2('CAP-T12HELD')).filter(([k]) => /^R2 [XY] /.test(k)).map(([k, v]) => [k.replace(/^R2 ([XY]) /, 'R2 $1h ').replace(/>Z/g, '>z'), v]));
// CAP-T12SHORT's A (R3), B and D (R2) as As, Bs and Ds (TOPFALL has an A), its Cmd+Z 'Z' as 'z'.
const SHORT = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12SHORT.json', import.meta.url))).runs;
const OS = Object.fromEntries([['R3', /^R3 [AHI] /], ['R2', /^R2 [BD] /]].flatMap(([r, re]) => Object.entries(SHORT[r].reads).filter(([k]) => re.test(k)))
  .map(([k, v]) => [k.replace(/^R[23] ([ABDHI]) /, 'R2 $1s ').replace(/>Z/g, '>z'), v]));
// CAP-T12SHORTFALL's HB, HD, HE and IB (R2) as Hb, Hd, He and Ib.
const OF = Object.fromEntries(Object.entries(R2('CAP-T12SHORTFALL')).filter(([k]) => /^R2 (HB|HD|HE|IB) /.test(k))
  .map(([k, v]) => [k.replace(/^R2 ([HI])([BDE]) /, (_, a, b) => `R2 ${a}${b.toLowerCase()} `).replace(/>Z/g, '>z'), v]));
const OB = { ...R2('CAP-T12BELOW'), ...R2('CAP-T12TOPFALL'), ...R2('CAP-T12TWIN'), ...OH, ...OS, ...OF };
const near1 = (x, y) => Math.abs(x - y) <= 0.15;
const DN2 = 'arr ArrowDown ArrowDown>', UP2 = 'arr ArrowUp ArrowUp>';
// Plan, view, the arrangement steps before 'open', the kind of the second block, the steps (a number is a press there), and
// the Cmd+Z count when it is not one per step.
export const PLANS = [
  ['a', 'desktop', DN2, 'Text', [180, 150]], ['b', 'desktop', 'arr ArrowDown ArrowDown ArrowDown>', 'Text', [180, 150]],
  ['c', 'desktop', DN2, 'Text', [150, 120]], ['d', 'desktop', DN2, 'Text', [180, 'ArrowLeft']],
  ['e', 'mobile', 'mobile>', 'Text', [180, 150]], ['f', 'mobile', 'mobile>arr ArrowDown>', 'Text', [180, 150]],
  ['g', 'mobile', 'mobile>', 'Text', [180, 150, 120]],
  // A block with the Scrolling block's own area, stretched: two Scrolling blocks as added (l, m), the Scrolling block made the
  // Text block's 1/2/3/10 (p); phone, the Text block on the top row (F of CAP-T12TOPFALL, h, i), a second Scrolling block
  // there (k). Moved: on the top row with another area (q 1/2/3/14, n a Button, r phone 1/2/3/6), on the second row (o, j).
  ['l', 'desktop', '', 'Scrolling', [150, 0]], ['m', 'desktop', '', 'Scrolling', [90, 180, 120]],
  ['p', 'desktop', 'place 0 1/2/3/10>', 'Text', [150, 0]], ['F', 'mobile', `mobile>${UP2}`, 'Text', [150, 0]],
  ['h', 'mobile', `mobile>${UP2}`, 'Text', [90, 150, 60]], ['i', 'mobile', `mobile>${UP2}`, 'Text', [180, 150]],
  ['k', 'mobile', `mobile>${UP2}`, 'Scrolling', [150, 0]], ['q', 'desktop', 'place 1 1/2/3/14>', 'Scrolling', [150, 0]],
  ['n', 'desktop', '', 'Button', [150, 0]], ['r', 'mobile', `mobile>${UP2}place 1 1/2/3/6>`, 'Text', [150, 0]],
  ['o', 'desktop', 'arr ArrowDown>', 'Scrolling', [150, 0]], ['j', 'mobile', 'mobile>arr ArrowUp>', 'Text', [150, 0]],
  // CAP-T12TWIN: after 150 and 0 the second block has the top row and columns but another end; 90 stretches it by 3 rows, and
  // on the desktop the phone stack turns only then (v); in the phone view (x).
  ['v', 'desktop', '', 'Scrolling', [150, 0, 90]], ['x', 'mobile', `mobile>${UP2}`, 'Scrolling', [150, 0, 90]],
  // CAP-T12HELD X and Y (R2; R1 read alike): a press growth takes a Text block below down by the foot's change though the new
  // foot does not reach it (task-48d33619e462ed30): from 6/2/8/10 (Xh) or 8/2/10/10 (Yh), 90 then 180. Two Cmd+Z: the
  // oracle's third takes back the placing.
  ['Xh', 'desktop', 'place 1 6/2/8/10>', 'Text', [90, 180], 2], ['Yh', 'desktop', 'place 1 8/2/10/10>', 'Text', [90, 180], 2],
  // CAP-T12SHORT A and B (task-1da13692169f8f73; R1 read alike): a block on the top row and columns that ends above the
  // Scrolling block's foot stays as it grows. As: a second Scrolling block on 1/2/3/26, the first made 1/2/4/26; 150 leaves it,
  // 0 takes the first to 1/2/2/26, and 180 then stretches it, now the longer, to 1/2/8/26. Bs: a Text block on 1/2/3/10, the
  // Scrolling block made 1/2/5/10; 180 and 0 leave it. The Cmd+Z that takes back the growth from the rows made by hand (As's
  // third, back before 150; Bs's second, back before 180) gives 1/2/2/26 and 1/2/2/10, the fall rule from the stored rows
  // (CAP-T12HANDUNDO.json, task-922e405a8986e82a).
  ['As', 'desktop', 'place 0 1/2/4/26>', 'Scrolling', [150, 0, 180], 3], ['Bs', 'desktop', 'place 1 1/2/3/10>place 0 1/2/5/10>', 'Text', [180, 0], 2],
  // CAP-T12SHORT D (R2, R1 alike; task-ec9304ac83796f57): two Scrolling blocks as added, on the desktop; each step sets the
  // phone stack from the desktop as it was before it. Ds: 150, Medium, Small (from both on 1/2/8/26: kept), Large (from the
  // first's 1/2/6/26 inside the second's 1/2/8/26: the second first).
  ['Ds', 'desktop', '', 'Scrolling', [150, 'Medium text size', 'Small text size', 'Large text size']],
  // CAP-T12SHORT H and I (R3, R4 alike; task-3a0edc5b392a8307), and CAP-T12SHORTFALL (R2, R1 alike): a fall of two steps or
  // more leaves the rows while the block has no more than the new line needs (Hs and He 0 after 60: 1/2/3/26; Hb with a Text
  // block), and moves the foot up by the fall from more (Hd: 180, 90, 0 to 1/2/2/26); a desktop Text Size fall does the same,
  // a Text block below following as on a Wave fall (Is, Ib: Large, Medium 1/2/7/26, Small 1/2/5/26). Each Cmd+Z until as
  // built: one that takes the value or the size back up refits a line that ran over up to its rows (Hs's first 1/2/4/26 for
  // the stored 1/2/3/26, the second block stretched with it; Is's first 1/2/8/26 for 1/2/7/26).
  ['Hs', 'desktop', '', 'Scrolling', [150, 60, 0], 3], ['Is', 'desktop', '', 'Scrolling', [150, 'Large text size', 'Medium text size', 'Small text size'], 4],
  ['Hb', 'desktop', '', 'Text', [150, 60, 0], 3], ['Hd', 'desktop', '', 'Scrolling', [180, 90, 0], 3], ['He', 'desktop', '', 'Scrolling', [120, 60, 0], 3],
  ['Ib', 'desktop', '', 'Text', [150, 'Large text size', 'Medium text size', 'Small text size'], 4],
];
const NAME = { ArrowLeft: 'ArrowLeft x1 1200' };

export async function belowRows({ qs, press, add, pause, browser, mouse, S }) {
  const area = (t) => t.split('/').map(Number);
  // The oracle's section as the plan's Edit found it: the Scrolling block first, then the other block.
  const build = (P, view, pre, kind) => {
    const o = OB[`R2 ${P} ${pre}open`].layout, d0 = OB[`R2 ${P} default`].layout, me = o.all.find((b) => b.me), other = o.all.find((b) => !b.me);
    const low = (k) => Math.max(...o.all.map((b) => area(b[k])[2])) - 1;
    const rows = { desktop: view === 'desktop' ? o.rows : d0.rows, mobile: view === 'mobile' ? o.rows : low('phone') };
    const spec = JSON.stringify({ rows, kind, blocks: [me, other].map((b) => ({ desktop: area(b.desktop), mobile: area(b.phone) })) });
    return qs(`const W = ${spec}; const next = JSON.parse(JSON.stringify(fe.model)); next.sections = [next.sections[0]]; const s = next.sections[0]; s.rows = { ...W.rows }; s.blocks = []; s.phoneFollows = true; delete s.phoneStop; delete s.phoneEdited; fe.setBp('desktop'); fe.load(next); await sleep(300); fe.addBlock(s.id, 'Scrolling', true); await sleep(300); const id0 = fe.model.sections[0].blocks[0].id; fe.addBlock(s.id, W.kind, true); await sleep(300); const ids = [id0, fe.model.sections[0].blocks.find((b) => b.id !== id0).id]; const m = JSON.parse(JSON.stringify(fe.model)), t = m.sections[0]; t.rows = { ...W.rows }; ids.forEach((id, k) => { const b = t.blocks.find((x) => x.id === id); b.layout.desktop.area = W.blocks[k].desktop; b.layout.mobile.area = W.blocks[k].mobile; }); fe.load(m); await sleep(300); fe.setBp(${JSON.stringify(view)}); await sleep(800); fe.select(t.id, id0); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(600); return JSON.stringify(ids);`);
  };
  // Ours, in the view shown: the selected Scrolling block and the other block, by the ids build gave them as added (a commit
  // may put the section's blocks in another order, and two Scrolling blocks look alike). The section follows the desktop on
  // the phone, as a section made in the editor (and the oracle's new one) does.
  let ids = null;
  const ours = (view) => qs(`const s = fe.model.sections[0], d = document.getElementById('site-frame').contentDocument, el = (b) => d.getElementById('block-' + b.id).closest('.fe-block'), r = (v) => Math.round(v * 10) / 10; const [a, t] = ${JSON.stringify(ids)}.map((id) => s.blocks.find((b) => b.id === id)), fb = el(a).getBoundingClientRect(), mq = d.getElementById('block-' + a.id).querySelector('.marquee').getBoundingClientRect(), q = el(t).getBoundingClientRect(); return JSON.stringify({ rows: s.rows[${JSON.stringify(view)}], wave: (${JSON.stringify(view)} === 'mobile' ? a.waveMobile ?? a.wave : a.wave) ?? 0, block: r(fb.height), line: r(mq.height), me: [a.layout.desktop.area.join('/'), a.layout.mobile.area.join('/')], other: [t.layout.desktop.area.join('/'), t.layout.mobile.area.join('/')], top: r(q.top - fb.top), height: r(q.height) });`);
  const same = (what, view, read) => {
    const o = read.layout, w = ours(view), me = o.all.find((b) => b.me), t = o.all.find((b) => !b.me), top = Math.round((t.top - me.top) * 10) / 10;
    const ok = w.rows === o.rows && w.me[0] === me.desktop && w.me[1] === me.phone && w.other[0] === t.desktop && w.other[1] === t.phone
      && near1(w.block, o.block) && near1(w.line, o.marquee[1]) && near1(w.top, top) && near1(w.height, t.height) && (!read.wave || String(w.wave) === read.wave[0]);
    add(what, ok, `${JSON.stringify(w)} (oracle ${JSON.stringify({ rows: o.rows, wave: read.wave?.[0] ?? null, block: o.block, line: o.marquee[1], me: [me.desktop, me.phone], other: [t.desktop, t.phone], top, height: t.height })})`);
  };
  for (const [P, view, pre, kind, steps, zs = steps.length] of PLANS) {
    ids = build(P, view, pre, kind);
    await press('#block-panel [data-btab="Design"]');
    let k = `${pre}open`;
    same(`Below ${P}: ${k}`, view, OB[`R2 ${P} ${k}`]);
    for (const v of steps) {
      if (v === 'ArrowLeft') browser(S, 'press', 'ArrowLeft');
      else if (typeof v === 'string') await press(`#block-panel [aria-label="${v}"]`);
      else await press('#block-panel [data-scr-range="wave"]', v === 0 ? 0.005 : Math.min(0.995, v / 180));
      await pause(1300);
      k += `>${NAME[v] ?? v}`; same(`Below ${P}: ${k}`, view, OB[`R2 ${P} ${k}`]);
    }
    qs(`fe.select(null); await sleep(300); return 'true';`); k += '>go'; same(`Below ${P}: ${k}`, view, OB[`R2 ${P} ${k}`]);
    for (let z = 0; z < zs; z++) {
      qs(`document.activeElement?.blur?.(); return 'true';`); mouse(S, 'move', 10, 10); browser(S, 'press', 'Meta+z'); await pause(400);
      k += '>z'; same(`Below ${P}: ${k}`, view, OB[`R2 ${P} ${k}`]);
    }
    // A phone plan's last read, back in Desktop View after the last Cmd+Z (stored for e to k, r, F and x).
    if (OB[`R2 ${P} ${k}>desktop`]) { qs(`fe.setBp('desktop'); await sleep(800); return 'true';`); k += '>desktop'; same(`Below ${P}: ${k}`, 'desktop', OB[`R2 ${P} ${k}`]); }
  }
  qs(`fe.select(null); fe.setBp('desktop'); await sleep(400); return 'true';`);
}
