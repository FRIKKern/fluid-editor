// A Text Highlight's band never covers its words (WCAG 1.4.12 text spacing, 1.4.4 200 % text), on the published pages
// that have highlights (Home 8, About 3, Services 2), at 320, 390 and 1440, at 100 % and 200 % text (root 16 and 32 px),
// with and without a reader's text spacing (line height 1.5, letter .12em, word .16em, paragraphs 2em after) added after
// the page drew. Read by pixel, three screenshots per view: the words with no band (B), the band with the words see-through
// (D), and neither (C). A word's ink is where B differs from C, the band where D differs from C; a pixel in both is a
// letter the band covers. On main the band was a gradient over the lower 45 % of the words' box: on About's black
// heading its black band hid the lower half of every highlighted letter, at every size (at 320 with spacing and 200 % text,
// "small but mighty" lost 1000s of px). Each row also asks for some band and some ink on every page (no skip-pass).
// Fixed and sticky parts (the header, a resume bar) are hidden while it reads, so none hides a band from all three.
// The dark rows give each section its Dark Mode theme (Follow visitor's own map), where the band is the light accent.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BASE } from '../../lib/base.mjs';
import { screenshot } from '../../lib/cmux.mjs';
import { pngPixels } from '../../lib/png-pixels.mjs';

const PAGES = ['home', 'about', 'services'];
const SPACING = "* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }";
const OFF = '.sqsrte-text-highlight { background-image: none !important; text-decoration-color: transparent !important; }';
const CLEAR = '.sqsrte-text-highlight, .sqsrte-text-highlight * { color: transparent !important; text-shadow: none !important; }';
const DARK = { white: 'black', 'white-bold': 'black-bold', light: 'dark', 'light-bold': 'dark-bold', '': 'dark' };
const H = 1400;
// The highlights' fragments as viewport rects, each grown below by .35em (where an underline would sit), and the font size.
const RECTS = `(() => [...document.querySelectorAll('main .sqsrte-text-highlight')].map((e, i) => { const fs = parseFloat(getComputedStyle(e).fontSize);
  return [...e.getClientRects()].filter((r) => r.width > 0).map((r) => ({ i, l: r.left - 2, r: r.right + 2, t: r.top - 2, b: r.bottom + fs * 0.35, top: r.top + scrollY })); }).flat())()`;
const frames = `new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 60))))`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, add }) => {
  const dir = mkdtempSync(join(tmpdir(), 'fe-hl-'));
  const shot = (css, name) => { evalJs(S, `(async () => { document.getElementById('fe-hl-probe').textContent = ${JSON.stringify(css)}; await ${frames}; return 1; })()`); const f = join(dir, `${name}.png`); screenshot(S, f); return pngPixels(f); };
  const diff = (a, b, x, y) => { const p = a(x, y), q = b(x, y); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 96; };
  // One page at one setting: every fragment measured once, from a view that holds it whole.
  const measure = async (page, w, root, spacing, dark) => {
    goto(S, `${BASE}/page.html?page=${page}`);
    try { waitFor(S, `(() => !!document.querySelector('main#page .page-section'))()`, 20); } catch {}
    await pause(600);
    evalJs(S, `(() => { document.documentElement.style.fontSize = '${root}px';
      ${spacing ? `const s = document.createElement('style'); s.textContent = ${JSON.stringify(SPACING)}; document.head.append(s);` : ''}
      ${dark ? `const st = window.__feDark; if (st) { st.keys = ${JSON.stringify(DARK)}; st.force = 'dark'; st.apply(); }` : ''}
      const p = document.createElement('style'); p.id = 'fe-hl-probe'; document.head.append(p);
      for (const e of document.querySelectorAll('body *')) if (/fixed|sticky/.test(getComputedStyle(e).position)) e.style.setProperty('visibility', 'hidden', 'important');
      document.documentElement.style.scrollBehavior = 'auto'; dispatchEvent(new Event('resize')); return 1; })()`);
    await pause(500);
    const out = { page, frags: 0, ink: 0, band: 0, overlap: 0, worst: null, dark: dark ? evalJs(S, `(() => document.querySelectorAll('[data-dark-set]').length)()`) : undefined };
    const all = evalJs(S, RECTS);
    const done = new Set();
    for (let k = 0; k < all.length; k++) {
      if (done.has(k)) continue;
      evalJs(S, `(() => { scrollTo(0, ${Math.max(0, Math.floor(all[k].top - 200))}); return 1; })()`);
      await pause(150);
      const rects = evalJs(S, RECTS);
      const B = shot(OFF, 'b'), C = shot(`${OFF} ${CLEAR}`, 'c'), D = shot(CLEAR, 'd');
      evalJs(S, `(() => { document.getElementById('fe-hl-probe').textContent = ''; return 1; })()`);
      rects.forEach((r, j) => {
        if (done.has(j) || r.t < 0 || r.b > H || r.l < 0 || r.r > w + 2) return;
        done.add(j);
        let ink = 0, band = 0, over = 0; const inkBox = [1e9, 1e9, -1, -1], bandBox = [1e9, 1e9, -1, -1];
        const grow = (bx, x, y) => { bx[0] = Math.min(bx[0], x); bx[1] = Math.min(bx[1], y); bx[2] = Math.max(bx[2], x + 1); bx[3] = Math.max(bx[3], y + 1); };
        for (let y = Math.ceil(r.t); y < Math.min(H, Math.floor(r.b)); y++) for (let x = Math.max(0, Math.ceil(r.l)); x < Math.min(w, Math.floor(r.r)); x++) {
          const i = diff(B, C, x, y), b = diff(D, C, x, y);
          if (i) { ink++; grow(inkBox, x, y); }
          if (b) { band++; grow(bandBox, x, y); }
          if (i && b) over++;
        }
        out.frags++; out.ink += ink; out.band += band; out.overlap += over;
        if (!out.worst || over > out.worst.over) out.worst = { span: r.i, over, word: inkBox, band: bandBox };
      });
    }
    out.left = all.length - done.size;
    return out;
  };
  const ok = (r) => r.frags > 0 && r.left === 0 && r.ink > 0 && r.band > 0 && r.overlap === 0 && (r.dark === undefined || r.dark > 0);
  try {
    for (const w of [320, 390, 1440]) {
      viewport(S, w, H);
      for (const spacing of [false, true]) {
        const seen = [];
        for (const root of [16, 32]) for (const page of PAGES) seen.push({ root, ...(await measure(page, w, root, spacing, false)) });
        add(`highlight bands at ${w}${spacing ? ' with text spacing' : ''}, 100 % and 200 % text: on Home, About and Services each band is drawn and covers no pixel of its words`,
          seen.length === 6 && seen.every(ok), JSON.stringify(seen));
      }
      const dark = [];
      for (const page of PAGES) dark.push(await measure(page, w, 32, true, true));
      add(`highlight bands at ${w} in each section's dark theme, 200 % text and text spacing: on Home, About and Services each band is drawn and covers no pixel of its words`,
        dark.every(ok), JSON.stringify(dark));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  viewport(S, 1600, 1000);
};
