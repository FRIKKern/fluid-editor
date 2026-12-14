// Y5, the published page has no layout JavaScript (QUALITY.md, M6): the demo page's Export HTML (render.js exportHtml),
// opened once with scripts off (the cdp 'noscript' op) and once with scripts on, at the 5 Gate B widths, draws every
// .fe-block in the same box (left, top, width, height relative to its section's grid, to 0.1 px), every grid at the same
// size and every section at the same height, within 1 px. The first section's height is left out: with scripts on the
// header (absolute, over the page) pads it by its own height (render.js HEADER_SCRIPT), which is the header's work, not
// the grid's; its grid and blocks are still compared. A block hidden on one layout is compared only where shown.
// Transforms on the blocks are set aside in both runs (an animation moves a block, not its grid box), and the block box
// is read, never a picture, so a late picture cannot make a row flaky. Headless Chrome only: without the noscript op
// every row fails. Called by chrome-check.mjs beside its 'Scripts off' case: add(name, ok, detail) counts one row.
import { writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, cdp } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';

const WIDTHS = [375, 767, 768, 1280, 1920];

// Read in the page: each shown section's grid size and height (the first's grid only), and each shown top-level block's
// box relative to its grid.
// The word room (word-room.js, docs/decisions/0010) is a scripts-on difference on purpose: a block whose words would lie on
// another's gets a top margin. Its margins are taken off while the boxes are read, so both reads compare the stored layout.
const MEASURE = `(async () => { try { await document.fonts.ready; } catch {}
  const st = document.createElement('style');
  st.textContent = '.fe-block { transform: none !important; translate: none !important; scale: none !important; rotate: none !important; transition: none !important; animation: none !important; } .fe-room { margin-top: 0 !important; }';
  document.head.append(st);
  const r1 = (v) => Math.round(v * 10) / 10, sections = {}, blocks = {};
  [...document.querySelectorAll('#page section[data-section-id]')].forEach((sec, i) => {
    const grid = sec.querySelector('.fluid-engine');
    if (!sec.getClientRects().length || !grid) return;
    const q = grid.getBoundingClientRect(), sid = sec.dataset.sectionId;
    sections[sid] = [q.width, q.height, ...(i ? [sec.getBoundingClientRect().height] : [])].map(r1);
    for (const el of grid.querySelectorAll(':scope > .fe-block[data-block-id]')) {
      if (!el.getClientRects().length) continue;
      const b = el.getBoundingClientRect();
      blocks[el.dataset.blockId] = [b.left - q.left, b.top - q.top, b.width, b.height].map(r1);
    }
  });
  st.remove();
  return JSON.stringify({ width: innerWidth, sections, blocks }); })()`;

// The differences between the two reads: a block or section in one only, or a number more than 1 px apart.
export function boxDiffs(off, on) {
  const out = [], far = (a, b) => a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > 1);
  for (const [kind, a, b] of [['block', off.blocks, on.blocks], ['section', off.sections, on.sections]]) {
    for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!(id in a) || !(id in b)) out.push(`${kind} ${id} shown only with scripts ${id in a ? 'off' : 'on'}`);
      else if (far([a[id]].flat(), [b[id]].flat())) out.push(`${kind} ${id}: off ${a[id]}, on ${b[id]}`);
    }
  }
  return out;
}

export async function run({ S, add }) {
  viewport(S, 1280, 900);
  goto(S, `${BASE}/index.html`); await pause(500);
  // The demo's Export HTML, and how many blocks it shows on each layout (sections and blocks hidden there left out).
  const made = evalJs(S, `(async () => { const { exportHtml } = await import('./src/render.js'), { demoModel } = await import('./src/demo.js');
    const { visibleSections } = await import('./src/section-hide.js'), { shownAt } = await import('./src/block-schedule.js');
    const m = demoModel(), css = await (await fetch('src/site.css')).text(), secs = visibleSections(m).sections;
    const count = (lay) => secs.filter((s) => !s[lay === 'mobile' ? 'hideMobile' : 'hideDesktop']).flatMap((s) => s.blocks || []).filter((b) => !b.layout[lay].hidden && shownAt(b)).length;
    return JSON.stringify({ html: exportHtml(m, css), mobile: count('mobile'), desktop: count('desktop') }); })()`);
  // The same file the 'Scripts off' case writes (git-ignored): a data: address was too long for one cdp-run argument.
  writeFileSync(new URL('../app/noscript-check.html', import.meta.url), made?.html || '');
  const url = `${BASE}/noscript-check.html`, isCdp = String(S).startsWith('cdp:') && !!made?.html;
  const short = [];
  for (const w of WIDTHS) {
    viewport(S, w, 900);
    const off = isCdp ? JSON.parse(cdp(S, { op: 'noscript', url, js: MEASURE })) : null;
    goto(S, url); await pause(800);
    const on = evalJs(S, MEASURE);
    const want = w < 768 ? made?.mobile : made?.desktop, n = off ? Object.keys(off.blocks).length : 0;
    if (!off || !want || n < want) short.push(`${w}: found ${n} of ${want}`);
    const diffs = off && on ? boxDiffs(off, on) : ['no read'];
    add(`Y5 scripts off: at ${w} wide, ${n} blocks and their grids lay out as with scripts on`, !!off && !!on && n > 0 && off.width === w && !diffs.length,
      JSON.stringify({ width: off?.width, diffs: diffs.slice(0, 8) }));
  }
  add('Y5 block count: scripts off found every block the demo shows at all 5 widths', !short.length, short.join('; '));
  viewport(S, 1280, 800);
  goto(S, `${BASE}/index.html`); // back to the editor for the next case
}
