// A Text Highlight's words stay readable over their band (WCAG 1.4.3; 1.4.12 text spacing; 1.4.4 200 % text), on the
// published pages that have highlights (Home 8, About 3, Services 2), at 320, 390 and 1440, at 100 % and 200 % text (root
// 16 and 32 px), with and without a reader's text spacing (line height 1.5, letter .12em, word .16em, paragraphs 2em
// after) added after the page drew. Two things per highlight:
// - contrast: the words' colour against the band's, as drawn (the band over its section's background), 4.5:1 or more;
// - no letter lost: read by pixel from four shots per view. A: as drawn. B: no band. C: no band, words see-through.
//   D: the band, words see-through. A letter's ink is where B differs from C; a pixel of it the band hides is where A
//   and D are the same there (the letter can't be told from the band). None may be hidden.
// On main About's hero heading (Bright 2) and most of Home's highlights were black on a black band: 1:1, and the lower
// half of each highlighted letter gone. Each row also asks for some band and some ink on every page (no skip-pass).
// Fixed and sticky parts (the header, a resume bar) are hidden while it reads, so none hides a band from the shots.
// The dark rows give each section its Dark Mode theme (Follow visitor's own map).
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
// The highlights' fragments as viewport rects (grown below by .35em, where a line under the words would sit), and each
// highlight's contrast: its words' colour over its band's, the band over the first background behind it (white if none).
const RECTS = `(() => {
  const rgba = (s) => { const m = /rgba?\\(([^)]+)\\)/.exec(s || ''); if (!m) return null; const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; };
  const lay = (c, b) => c.slice(0, 3).map((x, i) => x * c[3] + b[i] * (1 - c[3]));
  const lum = (c) => c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0);
  const back = (e) => { const chain = []; for (let n = e.parentElement; n; n = n.parentElement) { const c = rgba(getComputedStyle(n).backgroundColor); if (c && c[3] > 0) { chain.push(c); if (c[3] === 1) break; } }
    return chain.reverse().reduce((b, c) => lay(c, b), [255, 255, 255]); };
  return [...document.querySelectorAll('main .sqsrte-text-highlight')].map((e, i) => { const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize);
    const stops = (cs.backgroundImage.match(/rgba?\\([^)]+\\)/g) || []).map(rgba).filter((c) => c[3] > 0);
    const behind = back(e), bandC = stops.length ? lay(stops[0], behind) : null, ink = lay(rgba(cs.color), bandC || behind);
    const ratio = bandC ? (Math.max(lum(ink), lum(bandC)) + 0.05) / (Math.min(lum(ink), lum(bandC)) + 0.05) : null;
    return [...e.getClientRects()].filter((r) => r.width > 0).map((r) => ({ i, ratio, under: !bandC && cs.textDecorationLine.includes('underline'), l: r.left - 2, r: r.right + 2, t: r.top - 2, b: r.bottom + fs * 0.35, top: r.top + scrollY })); }).flat(); })()`;
const frames = `new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 60))))`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, add }) => {
  const dir = mkdtempSync(join(tmpdir(), 'fe-hl-'));
  const shot = (css, name) => { evalJs(S, `(async () => { document.getElementById('fe-hl-probe').textContent = ${JSON.stringify(css)}; await ${frames}; return 1; })()`); const f = join(dir, `${name}.png`); screenshot(S, f); return pngPixels(f); };
  const dist = (a, b, x, y) => { const p = a(x, y), q = b(x, y); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]); };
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
    const out = { page, frags: 0, ink: 0, band: 0, hidden: 0, minRatio: null, worst: null, dark: dark ? evalJs(S, `(() => document.querySelectorAll('[data-dark-set]').length)()`) : undefined };
    const all = evalJs(S, RECTS);
    for (const r of all) if (r.ratio !== null && (out.minRatio === null || r.ratio < out.minRatio)) out.minRatio = +r.ratio.toFixed(2);
    out.unders = all.filter((r) => r.under).length;
    const done = new Set();
    for (let k = 0; k < all.length; k++) {
      if (done.has(k)) continue;
      evalJs(S, `(() => { scrollTo(0, ${Math.max(0, Math.floor(all[k].top - 200))}); return 1; })()`);
      await pause(150);
      const rects = evalJs(S, RECTS);
      const A = shot('', 'a'), B = shot(OFF, 'b'), C = shot(`${OFF} ${CLEAR}`, 'c'), D = shot(CLEAR, 'd');
      evalJs(S, `(() => { document.getElementById('fe-hl-probe').textContent = ''; return 1; })()`);
      rects.forEach((r, j) => {
        if (done.has(j) || r.t < 0 || r.b > H || r.l < 0 || r.r > w + 2) return;
        done.add(j);
        let ink = 0, band = 0, hid = 0; const inkBox = [1e9, 1e9, -1, -1], bandBox = [1e9, 1e9, -1, -1];
        const grow = (bx, x, y) => { bx[0] = Math.min(bx[0], x); bx[1] = Math.min(bx[1], y); bx[2] = Math.max(bx[2], x + 1); bx[3] = Math.max(bx[3], y + 1); };
        for (let y = Math.ceil(r.t); y < Math.min(H, Math.floor(r.b)); y++) for (let x = Math.max(0, Math.ceil(r.l)); x < Math.min(w, Math.floor(r.r)); x++) {
          const isInk = dist(B, C, x, y) > 96, isBand = dist(D, C, x, y) > 96;
          if (isInk) { ink++; grow(inkBox, x, y); }
          if (isBand) { band++; grow(bandBox, x, y); }
          if (isInk && isBand && dist(A, D, x, y) < 24) hid++;
        }
        out.frags++; out.ink += ink; out.band += band; out.hidden += hid;
        if (!out.worst || hid > out.worst.hid) out.worst = { span: r.i, hid, ratio: r.ratio && +r.ratio.toFixed(2), word: inkBox, band: bandBox };
      });
    }
    out.left = all.length - done.size;
    return out;
  };
  const ok = (r) => r.frags > 0 && r.left === 0 && r.ink > 0 && r.band > 0 && r.hidden === 0 && (r.unders > 0 || r.minRatio >= 4.5) && (r.dark === undefined || r.dark > 0);
  try {
    for (const w of [320, 390, 1440]) {
      viewport(S, w, H);
      for (const spacing of [false, true]) {
        const seen = [];
        for (const root of [16, 32]) for (const page of PAGES) seen.push({ root, ...(await measure(page, w, root, spacing, false)) });
        add(`highlighted words at ${w}${spacing ? ' with text spacing' : ''}, 100 % and 200 % text: on Home, About and Services each band is drawn, its words reach 4.5:1 over it and no letter pixel is lost under it`,
          seen.length === 6 && seen.every(ok), JSON.stringify(seen));
      }
      const dark = [];
      for (const page of PAGES) dark.push(await measure(page, w, 32, true, true));
      add(`highlighted words at ${w} in each section's dark theme, 200 % text and text spacing: on Home, About and Services each band is drawn, its words reach 4.5:1 over it and no letter pixel is lost under it`,
        dark.every(ok), JSON.stringify(dark));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  viewport(S, 1600, 1000);
};
