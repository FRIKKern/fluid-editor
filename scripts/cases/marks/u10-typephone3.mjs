// U10: the phone rows after each pick of Instagram, Flickr, Scrolling, SoundCloud, Calendar, Menu, Chart, Tock and Archive,
// each alone, every pick in order on one block (CAP-U10TYPEPHONE3.json, runs A and B alike). After each pick: the
// section's phone rows (look.rows) and the block's phone area, both as read: 47 picks. A pick whose runs differ fails.
// Bandsintown is not scored: its content and size come from its service (decision 0005), so its phone reads (a 4-row
// stand-in) are out of scope, not a miss.
import { readFileSync } from 'node:fs';

const TYPES = { Instagram: 5, Flickr: 5, Scrolling: 6, SoundCloud: 5, Calendar: 5, Menu: 5, Chart: 5, Tock: 5, Archive: 6 };

export default async function ({ S, evalJs, goto, viewport, pause, mouse, browser, add, BASE }) {
  const R = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-U10TYPEPHONE3.json', import.meta.url))).reads;
  viewport(S, 1600, 1000); goto(S, `${BASE}/index.html`); await pause(800);
  evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`); goto(S, `${BASE}/index.html`); await pause(1300);
  const base = evalJs(S, `JSON.stringify(fe.model)`);
  const alone = (name) => evalJs(S, `(() => { const m = ${JSON.stringify(base)}; m.sections[0].blocks = []; fe.load(m); fe.addBlock(fe.model.sections[0].id, ${JSON.stringify(name)}); fe.select(null); return 'true'; })()`);
  const btn = async () => {
    const f = evalJs(S, `(() => { const r = document.getElementById('site-frame').getBoundingClientRect(); return JSON.stringify([r.left + 800, r.top + 200]); })()`);
    mouse(S, 'move', 800, 20); await pause(250); mouse(S, 'move', f[0], f[1]); await pause(150); mouse(S, 'move', f[0] + 3, f[1] + 2); await pause(300);
    return evalJs(S, `(() => { const b = document.querySelector('#section-chrome:not([hidden]) [data-sc="layouts"]'); if (!b) return 'null'; const r = b.getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); })()`);
  };
  const open = async () => { const b = await btn(); if (!b) return false; mouse(S, 'move', b.x, b.y); await pause(50); mouse(S, 'down', b.x, b.y, { buttons: 1 }); await pause(30); mouse(S, 'up', b.x, b.y); await pause(400); return true; };
  const pick = (n) => evalJs(S, `(() => { const t = document.querySelector('[data-layout="${n}"]'); if (!t) return 'null'; t.click(); const s = fe.model.sections[0]; return JSON.stringify({ rows: s.rows.mobile, at: s.blocks.map((x) => x.layout.mobile.area.join('/')) }); })()`);
  let scored = 0;
  for (const [T, count] of Object.entries(TYPES)) {
    const errs = [];
    alone(T); await pause(250);
    const opened = await open();
    if (!opened) errs.push('no View Layouts button');
    for (let n = 0; opened && n < count; n++) {
      const a = R[`A ${T} L${n} phone`], b = R[`B ${T} L${n} phone`];
      if (!a?.look || !b?.look || !a.areas?.[0] || !b.areas?.[0]) { errs.push(`${n} no phone read in runs A and B`); continue; }
      if (a.look.rows !== b.look.rows || a.areas[0][1] !== b.areas[0][1]) { errs.push(`${n} runs A and B differ`); continue; }
      const g = pick(n);
      if (!g) { errs.push(`${n} no tile`); continue; }
      scored++;
      if (g.rows !== a.look.rows) errs.push(`${n} phone rows ${g.rows} read ${a.look.rows}`);
      if (g.at.length !== 1 || g.at[0] !== a.areas[0][1]) errs.push(`${n} phone area ${g.at} read ${a.areas[0][1]}`);
    }
    add(`View Layouts, ${T} alone: the phone rows and phone area after each of ${count} picks as read (CAP-U10TYPEPHONE3)`, errs.length === 0, errs.slice(0, 3).join(' | '));
    browser(S, 'press', 'Escape'); await pause(200);
  }
  add('View Layouts, 9 types alone: 47 picks scored against CAP-U10TYPEPHONE3 (Bandsintown out of scope, 0005: its size comes from its service)', scored === 47, `${scored} of 47`);
}
