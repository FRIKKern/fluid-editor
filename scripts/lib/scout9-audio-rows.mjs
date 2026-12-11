// A published 6-column Audio player fits its block (site.css .audio-minimal; scout 9, slice 3: at 1440 the title read
// "Syntheti…" and the seek bar was 45 px; at 320 the player ran past its block and cut "1x", and with WCAG text spacing past
// the screen). At 1440, 390 and 320: Play, the title, Seek, the time and Speed sit inside the player, the player inside its
// block, each on top where it is drawn; the title is whole; the page has no sideways scroll (WCAG 1.4.10); and the same
// holds with WCAG 1.4.12 text spacing. One row a width. standin-check runs it; no imports, so a run on main can load it too.
const READ = `(() => { const blk = document.getElementById('block-au9'), p = blk?.querySelector('.audio-player');
  if (!p) return JSON.stringify(null);
  const r = (e) => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)]; };
  const inside = (q, o) => q[0] >= o[0] - 1 && q[1] >= o[1] - 1 && q[2] <= o[2] + 1 && q[3] <= o[3] + 1;
  const B = r(blk), P = r(p), t = p.querySelector('.audio-title');
  const parts = ['.audio-play', '.audio-title', '.audio-seek', '.audio-time', '.audio-speed'].map((s) => { const e = p.querySelector(s), q = r(e);
    const h = document.elementFromPoint((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); return { s, q, inPlayer: inside(q, P), onTop: !!h && (h === e || e.contains(h)) }; });
  return JSON.stringify({ block: B, player: P, inBlock: inside(P, B), bad: parts.filter((x) => !x.inPlayer || !x.onTop), title: t?.textContent,
    titleWhole: !!t && t.scrollWidth <= t.clientWidth + 1, page: [document.documentElement.scrollWidth, innerWidth] }); })()`;
const SPACING = `(() => { const s = document.createElement('style'); s.id = 'wcag-spacing'; s.textContent = '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }'; document.head.append(s); return 1; })()`;
const J = (x) => (typeof x === 'string' ? JSON.parse(x) : x); // evalJs parses JSON already on some surfaces
const fits = (o) => !!o && o.inBlock && !o.bad.length && o.titleWhole && o.title === 'Synthetic tone' && o.page[0] <= o.page[1];

export async function audioFitRows({ S, evalJs, goto, viewport, pause, add, BASE, shot = () => {} }) {
  const n = 8000, w = Buffer.alloc(44 + n, 128);
  w.write('RIFF', 0); w.writeUInt32LE(36 + n, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22);
  w.writeUInt32LE(8000, 24); w.writeUInt32LE(8000, 28); w.writeUInt16LE(1, 32); w.writeUInt16LE(8, 34); w.write('data', 36); w.writeUInt32LE(n, 40);
  const block = { id: 'au9', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Audio', sp: { auTitle: 'Synthetic tone', auSrc: `data:audio/wav;base64,${w.toString('base64')}`, auLength: 1 },
    layout: { desktop: { area: [1, 2, 4, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 4, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } };
  for (const [vw, vh] of [[1440, 900], [390, 844], [320, 640]]) {
    viewport(S, vw, vh);
    goto(S, `${BASE}/index.html`); await pause(1800);
    evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 12, mobile: 12 }; s.blocks = [${JSON.stringify(block)}]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
    goto(S, `${BASE}/page.html?saved`); await pause(1500);
    evalJs(S, `(() => { document.getElementById('block-au9')?.scrollIntoView({ block: 'center' }); return 1; })()`); await pause(300);
    const plain = J(evalJs(S, READ));
    shot(`audio-${vw}`);
    evalJs(S, SPACING); await pause(200);
    const spaced = J(evalJs(S, READ));
    shot(`audio-${vw}-spacing`);
    add(`Audio, published, 6 columns at ${vw}: the player fits its block, the title whole, no sideways scroll, with text spacing too`, fits(plain) && fits(spaced), JSON.stringify({ plain, spaced }));
  }
}
