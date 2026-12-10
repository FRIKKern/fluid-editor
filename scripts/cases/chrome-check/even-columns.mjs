// Even columns in Add a Section's three-up templates (section-showcase.js; the 2026-12-10 scout found Services: Three
// columns drawn 7, 8 and 7 columns wide, its buttons 122 and 178 px apart, and "Learn more" on two lines at 375). Each
// template is added as Add a Section adds it (templateSection) and read in the canvas. On desktop, each three-up row has
// equal widths and gaps, within 1 px, and each column's blocks share a left edge. Services buttons fit their labels on
// one line at every width, including narrow desktops, and align with the content edges on phones.
import { BASE } from '../../lib/base.mjs';

const ROW_COUNTS = { 'services-columns': 3, 'portfolio-grid': 4, 'images-three': 1, 'testimonials-three': 1 };
const DESKTOP = [768, 800, 834, 900, 1024, 1440, 1920], PHONE = [390, 375, 320];

// The template's blocks as the canvas draws them: type, desktop row and frame box; a button's label lines and fit.
const READ = (key) => `(async () => {
  const sleep = (x) => new Promise((res) => setTimeout(res, x));
  const { templateSection } = await import('${BASE}/src/section-templates.js');
  let n = 0;
  const s = templateSection('${key}', () => 'ec' + (n++));
  fe.load({ version: 1, title: 'Even columns', sections: [s] }); await sleep(500);
  const f = document.getElementById('site-frame'), d = f.contentDocument;
  const blocks = s.blocks.map((b) => {
    const el = d.querySelector('.fe-block[data-block-id="' + b.id + '"]'), q = el?.getBoundingClientRect();
    const btn = b.type === 'button' ? el?.querySelector('.sqs-block-button-element') : null;
    let lines = null, fits = null;
    if (btn) {
      const r = d.createRange(); r.selectNodeContents(btn);
      lines = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size;
      fits = btn.scrollWidth <= btn.clientWidth + 1;
    }
    const tag = b.type === 'text' ? (b.html.match(/^<(\\w+)/) || [])[1] : b.type;
    return { tag, row: b.layout.desktop.area[0], box: q ? [q.left, q.right].map((v) => Math.round(v * 10) / 10) : null, lines, fits };
  });
  return JSON.stringify({ w: innerWidth, frame: Math.round(f.getBoundingClientRect().width), blocks });
})()`;

// Rows of three blocks of one kind, each sorted left to right.
const threes = (blocks) => {
  const rows = new Map();
  for (const b of blocks) { const k = `${b.tag}@${b.row}`; rows.set(k, [...(rows.get(k) || []), b]); }
  return [...rows.entries()].filter(([, bs]) => bs.length === 3).map(([k, bs]) => [k, bs.sort((a, b) => a.box[0] - b.box[0])]);
};
const spread = (xs) => xs.reduce((m, x) => Math.max(m, x), -Infinity) - xs.reduce((m, x) => Math.min(m, x), Infinity);

export default async ({ S, evalJs, goto, waitFor, viewport, pause, cleanStart, add }) => {
  cleanStart(S, BASE);
  const json = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
  const readAt = async (key, w) => {
    viewport(S, w, 900);
    goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(600);
    return json(evalJs(S, READ(key)));
  };
  const checkButtonLabels = (r, w) => {
    const btns = r.blocks.filter((b) => b.tag === 'button');
    add(`even columns services-columns ${w}: three buttons, each label on one line and inside its button`, r.w === w && btns.length === 3 && btns.every((b) => b.lines === 1 && b.fits),
      JSON.stringify({ w: r.w, frame: r.frame, btns }));
  };
  for (const [key, count] of Object.entries(ROW_COUNTS)) {
    for (const w of DESKTOP) {
      const r = await readAt(key, w);
      const rows = threes(r.blocks.filter((b) => b.box));
      const detail = (bad) => JSON.stringify({ w: r.w, frame: r.frame, rows: bad.map(([k, bs]) => [k, bs.map((b) => b.box)]) });
      add(`even columns ${key} ${w}: rows of three to compare`, r.w === w && rows.length === count && r.blocks.every((b) => b.box), JSON.stringify({ w: r.w, rows: rows.map(([k]) => k), missing: r.blocks.filter((b) => !b.box).length }));
      const uneven = rows.filter(([, bs]) => spread(bs.map((b) => b.box[1] - b.box[0])) > 1);
      add(`even columns ${key} ${w}: each row's three blocks are one width, within 1 px`, rows.length && !uneven.length, detail(uneven));
      const gappy = rows.filter(([, bs]) => spread([bs[1].box[0] - bs[0].box[1], bs[2].box[0] - bs[1].box[1]]) > 1);
      add(`even columns ${key} ${w}: each row's two gaps are equal, within 1 px`, rows.length && !gappy.length, detail(gappy));
      const lefts = [0, 1, 2].map((i) => rows.map(([, bs]) => bs[i].box[0]));
      add(`even columns ${key} ${w}: each column's blocks share one left edge, within 1 px`, rows.length && lefts.every((xs) => spread(xs) <= 1), JSON.stringify(lefts));
      if (key === 'services-columns') checkButtonLabels(r, w);
    }
  }
  for (const w of PHONE) {
    const r = await readAt('services-columns', w);
    checkButtonLabels(r, w);
    const boxes = r.blocks.map((b) => b.box);
    add(`even columns services-columns ${w}: buttons align with both phone content edges, within 1 px`,
      boxes.length === 9 && boxes.every(Boolean) && [0, 1].every((edge) => spread(boxes.map((box) => box[edge])) <= 1), JSON.stringify(boxes));
  }
  viewport(S, 1600, 1000);
};
