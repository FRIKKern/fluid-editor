// U10: the View Layouts panel's top while the page scrolls, replayed step for step on the four earlier walks that U10's
// evidence cites and that no check replayed, so every read of them has a measured size against ours (decision 0008: no
// hidden miss). Window 1600 by 1000, as read; the pointer goes off the panel after each opening, as in marks-check's
// CAP-U10WALK2 replay.
//   CAP-U10WALK.json walk h: the first section (8 rows) of two, after walk g's picks 0 and 3, Undo, Undo, Redo, Redo,
//     Escape, Undo, Undo. Its labels from 120 to 760 repeat, so the walk up overwrote the walk down there: a read is
//     compared only at the last step that wrote its label (23 reads of 41 steps).
//   CAP-U10READ5.json walk c: the first section of four, down to where the panel closes and on (32 reads).
//   CAP-U10SECOND.json walk s: the second section (a Text, no pick), opened at frame 600 (38 reads).
//   CAP-U10SECOND2.json walks t and u: the same section after pick 1 (t, 28 reads), then after pick 2 (u, 28 reads).
// Each count holds the opening read. The frame goes where each read's look.top says the oracle's page was: its frameTo, or as
// far as that page scrolls (CAP-U10WALK's two sections stop at 355, look.top - 300 from frame 360 on, where ours scrolls on
// and closes the panel), moved by how far our section starts from the oracle's (the opening read's look.top), as in the V
// walk's replay. A read matches when ours is within 1.5 px of it, or both are closed. Every other read is a named miss in
// MISSES with ours and the oracle's top as measured in real Chrome on the Air (2026-12-16, two runs alike); "ahead" marks a
// read that moved twice ours from the oracle's read before it (2 x ours - previous = read, within 1.5 px), the pattern of
// CAP-U10WALK2's five. Measured: h 22 of 23, c 31 of 32, s 36 of 38, t 22 of 28, u 27 of 28; all 11 misses ahead, 18 to 40 px.
// A walk's row passes while ours gives exactly those misses, ours within 1.5 px of the stored value, and no other: a fix or a
// new miss both fail it, and the stored list must follow.
import { readFileSync } from 'node:fs';

// [read, ours, oracle, 'ahead'] per walk, measured.
const MISSES = {
  'CAP-U10WALK h': [['h 080 down', 168, 128, 'ahead']],
  'CAP-U10READ5 c': [['c f40', 208, 168, 'ahead']],
  'CAP-U10SECOND s': [['s 30 f640', 131, 171, 'ahead'], ['s 35 f440', 331, 371, 'ahead']],
  'CAP-U10SECOND2 t': [['t 05 f840', 183, 165, 'ahead'], ['t 06 f880', 143, 121, 'ahead'], ['t 07 f920', 103, 85, 'ahead'], ['t 08 f960', 63, 41, 'ahead'], ['t 22 f560', 164, 204, 'ahead'], ['t 24 f480', 244, 284, 'ahead']],
  'CAP-U10SECOND2 u': [['u 00 f640', 137, 97, 'ahead']],
};

export default async function ({ S, evalJs, goto, viewport, pause, mouse, browser, add, BASE }) {
  const js = (body) => evalJs(S, `(() => { ${body} })()`);
  const cap = (n) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${n}.json`, import.meta.url)));
  const setup = async ({ more = 0, second = false } = {}) => {
    viewport(S, 1600, 1000);
    goto(S, `${BASE}/index.html`); await pause(800); js(`localStorage.clear(); return 'true';`); goto(S, `${BASE}/index.html`); await pause(1300);
    js(`const s = fe.model.sections[0]; fe.addBlock(s.id, 'Text'); const t = JSON.parse(JSON.stringify(fe.model.sections[0].blocks.find((b) => b.type === 'text'))); const m = JSON.parse(JSON.stringify(fe.model)), o = m.sections[0]; o.blocks = [{ ...t, html: '<p>Paragraph words for a probe</p>', id: 'paaaaaaaaaaaaaaaaaaaaaaa' }]; o.rows = { desktop: 8, mobile: 8 }; m.sections = [o, ...Array.from({ length: ${more} }, (_, i) => ({ ...JSON.parse(JSON.stringify(o)), id: 'sec' + i + 'aaaaaaaaaaaaaaaaaaaaa', blocks: ${second} && !i ? [{ ...t, html: '<p>Paragraph words for a probe</p>', id: 'qaaaaaaaaaaaaaaaaaaaaaaa' }] : [] }))]; fe.load(m); return 'true';`);
    await pause(450);
  };
  const real = async (x, y) => { mouse(S, 'move', x, y); await pause(60); mouse(S, 'down', x, y, { buttons: 1 }); await pause(30); mouse(S, 'up', x, y); await pause(260); };
  const center = (sel) => js(`const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return 'null'; const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`);
  const press = async (sel) => { const c = center(sel); await real(c[0], c[1]); await pause(150); };
  const esc = async () => { browser(S, 'press', 'Escape'); await pause(150); };
  const pick = async (n) => { js(`document.querySelector('[data-layout="${n}"]').scrollIntoView({ block: 'center' }); return 'true';`); await pause(60); await press(`[data-layout="${n}"]`); };
  const shut = () => js(`return JSON.stringify(document.getElementById('layouts-panel').hidden);`);
  const top = () => (shut() ? null : js(`return JSON.stringify(Math.round(document.getElementById('layouts-panel').getBoundingClientRect().top));`));
  const frameTo = async (y) => { js(`document.getElementById('site-frame').contentWindow.scrollTo({ top: ${y}, behavior: 'instant' }); return 'true';`); await pause(120); };
  const away = async () => { const p = js(`return JSON.stringify([document.getElementById('site-frame').getBoundingClientRect().left + 400, document.getElementById('layouts-panel').getBoundingClientRect().top + 40]);`); mouse(S, 'move', p[0], p[1]); await pause(200); };
  // Section i: its top in the window, its top with the frame at 0, its height and desktop rows.
  const sec = (i) => js(`const f = document.getElementById('site-frame'), q = f.contentDocument.querySelectorAll('.page-section')[${i}].getBoundingClientRect(), m = fe.model.sections[${i}]; return JSON.stringify({ top: f.getBoundingClientRect().top + q.top, abs: f.getBoundingClientRect().top + q.top + f.contentWindow.scrollY, h: q.height, rows: m.rows.desktop, th: m.theme || '' });`);
  // View Layouts on section i, as marks-check opens it: the pointer on the section, then the section bar's button.
  const open = async (i) => {
    const at = js(`const f = document.getElementById('site-frame'), r = f.getBoundingClientRect(), q = f.contentDocument.querySelectorAll('.page-section')[${i}].getBoundingClientRect(); return JSON.stringify([r.left + 800, r.top + Math.max(q.top, 0) + 200]);`);
    mouse(S, 'move', 800, 28); await pause(200); mouse(S, 'move', at[0], at[1]); await pause(200);
    await press('#section-chrome [data-sc="layouts"]'); await away();
  };

  // The walk from its opening read: every frameTo and read step up to the Escape that ends it, as the capture ran them.
  // How far our section i starts below the oracle's, from the walk's opening read (its look.top at the capture's frame).
  const shiftOf = (C, walk, i) => sec(i).abs - (C.reads[`${walk} open`].look.top + C.frameAtOpen);
  // View Layouts on section i at the capture's opening frame, moved by that shift.
  const openAt = async (C, walk, i) => { await frameTo(C.frameAtOpen + shiftOf(C, walk, i)); await open(i); };
  const replay = async (C, walk, i) => {
    const steps = C.steps, R = C.reads, first = steps.findIndex((s) => s[0] === 'read' && s[1] === `${walk} open`);
    const last = {}; steps.forEach((s, n) => { if (s[0] === 'read') last[s[1]] = n; });
    const o = R[`${walk} open`].look, at = sec(i), shift = shiftOf(C, walk, i);
    const got = [], misses = [];
    let prior = null;
    for (let n = first; n < steps.length; n++) {
      const s = steps[n];
      if (s[0] === 'press' && s[1] === 'Escape') break;
      // The oracle's page stops where it can scroll no further (CAP-U10WALK's two sections at 355, look.top - 300 from frame
      // 360 on): the frame goes where the next read's look.top says the oracle's went, not where the step asked.
      if (s[0] === 'frameTo') { const nx = steps.slice(n + 1).find((x) => x[0] === 'read' || x[0] === 'frameTo'); await frameTo((nx?.[0] === 'read' ? o.top + C.frameAtOpen - R[nx[1]].look.top : s[1]) + shift); continue; }
      if (s[0] !== 'read') continue;
      const ours = top();
      if (last[s[1]] !== n) continue;
      const t = R[s[1]].tiles, oracle = t?.open && t.box ? t.box[1] : null;
      got.push(s[1]);
      if (!((ours === null && oracle === null) || (ours !== null && oracle !== null && Math.abs(ours - oracle) <= 1.5))) {
        const ahead = ours !== null && oracle !== null && prior !== null && Math.abs(2 * ours - prior - oracle) <= 1.5;
        misses.push([s[1], ours, oracle, ...(ahead ? ['ahead'] : [])]);
      }
      prior = oracle;
    }
    return { compared: got.length, misses, shift: Math.round(shift * 10) / 10, sec: at, read: { top: o.top, h: o.h, rows: o.rows } };
  };
  const score = (name, r) => {
    const want = MISSES[name], size = (m) => (m[1] === null || m[2] === null ? 'open/closed' : `${Math.abs(m[1] - m[2])} px`);
    console.log(`U10 ${name}: ${r.compared - r.misses.length}/${r.compared} reads match; misses [read, ours, oracle] ${JSON.stringify(r.misses.map((m) => [...m, size(m)]))}; shift ${r.shift}, ours ${r.sec.rows} rows ${Math.round(r.sec.h * 10) / 10} tall, read ${r.read.rows} rows ${r.read.h} tall`);
    const same = r.misses.length === want.length && r.misses.every((m, k) => m[0] === want[k][0] && (m[1] === null ? want[k][1] === null : want[k][1] !== null && Math.abs(m[1] - want[k][1]) <= 1.5) && m[2] === want[k][2] && m[3] === want[k][3]);
    add(`U10 ${name}: ${r.compared - want.length} of ${r.compared} reads as the oracle, ${want.length} miss${want.length === 1 ? '' : 'es'} as measured`, same && r.sec.rows === r.read.rows, JSON.stringify(r));
  };

  // CAP-U10WALK walk h: walk g first, then Escape, Undo, Undo, and View Layouts again at frame 0.
  {
    const C = { ...cap('CAP-U10WALK'), frameAtOpen: 0 };
    await setup({ more: 1 }); await openAt(C, 'h', 0);
    await pick(0); await pick(3); await press('#undo'); await press('#undo'); await press('#redo'); await press('#redo');
    await esc(); await press('#undo'); await press('#undo'); await pause(350);
    await openAt(C, 'h', 0);
    score('CAP-U10WALK h', await replay(C, 'h', 0));
    await esc();
  }
  // CAP-U10READ5 walk c: four sections, View Layouts on the first at frame 0.
  {
    const C = { ...cap('CAP-U10READ5'), frameAtOpen: 0 };
    await setup({ more: 3 }); await openAt(C, 'c', 0);
    score('CAP-U10READ5 c', await replay(C, 'c', 0));
    await esc();
  }
  // CAP-U10SECOND walk s: three sections, a Text in the second, View Layouts on it at frame 600.
  {
    const C = { ...cap('CAP-U10SECOND'), frameAtOpen: 600 };
    await setup({ more: 2, second: true }); await openAt(C, 's', 1);
    score('CAP-U10SECOND s', await replay(C, 's', 1));
    await esc();
  }
  // CAP-U10SECOND2 walks t and u: the same, with pick 1 (then Escape, again at frame 600) before t, pick 2 before u.
  {
    const C = { ...cap('CAP-U10SECOND2'), frameAtOpen: 600 };
    await setup({ more: 2, second: true });
    await openAt(C, 't', 1); await pick(1); await esc();
    await openAt(C, 't', 1);
    score('CAP-U10SECOND2 t', await replay(C, 't', 1));
    await esc();
    await openAt(C, 'u', 1); await pick(2); await esc();
    await openAt(C, 'u', 1);
    score('CAP-U10SECOND2 u', await replay(C, 'u', 1));
    await esc();
  }
}
