// A new Menu on a phone, published (site.css, the Menu lines in the phone rules; scout 14, slice 1). On main the tile kept its
// stored phone height (980.7) round content 1357 tall at 390 and 1660 at 320, so the last dish at 390 and the whole Pasta menu
// at 320 were cut off, and two columns in a 282 to 343 px block broke 'SOHO MEDITERRANEAN SANDWICH' inside its words (6 lines
// at 390, 9 at 320). At 390 and 320, for MEALS and then DRINKS: every section title and item starts above the tile's foot and
// ends inside every box round it that hides overflow, and no word of a name, description or price is split over two lines.
// One row. standin-check runs it; no imports, so a run on main can load it too.
const READ = `(() => { const blk = document.getElementById('block-mn14'), menu = blk && [...blk.querySelectorAll('.menu')].find((m) => !m.hidden);
  if (!menu) return JSON.stringify(null);
  const r = (e) => e.getBoundingClientRect();
  const clips = []; for (let p = blk; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/hidden|clip|auto|scroll/.test(s.overflowY) || p === blk) clips.push(p); }
  const parts = [...menu.querySelectorAll('.menu-section-title, .menu-item')];
  const cut = parts.filter((e) => { const q = r(e); return q.top >= r(blk).bottom - 0.5 || clips.some((c) => q.bottom > r(c).bottom + 0.5); })
    .map((e) => (e.querySelector('.menu-item-title') || e).textContent.trim().slice(0, 24) + ' ' + Math.round(r(e).top) + '..' + Math.round(r(e).bottom));
  // A word split over lines: its Range has client rects on more than one line.
  const broken = [];
  for (const e of menu.querySelectorAll('.menu-section-title, .menu-item-title, .menu-item-description, .menu-item-price-bottom')) {
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) for (const m of t.data.matchAll(/\\S+/g)) {
      const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length);
      const tops = new Set([...g.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top)));
      if (tops.size > 1) broken.push(m[0] + ' ' + tops.size);
    } }
  const lines = [...menu.querySelectorAll('.menu-item-title')].map((e) => Math.round(r(e).height / parseFloat(getComputedStyle(e).lineHeight)));
  return JSON.stringify({ W: innerWidth, sw: document.documentElement.scrollWidth, tile: [Math.round(r(blk).width * 10) / 10, Math.round(r(blk).height * 10) / 10], content: Math.round(blk.querySelector('.sqs-block-content').scrollHeight),
    phoneH: blk.style.getPropertyValue('--phone-h'), items: menu.querySelectorAll('.menu-item').length, columns: getComputedStyle(menu.querySelector('.menu-items')).columnCount, lines, cut, broken }); })()`;
const J = (x) => (typeof x === 'string' ? JSON.parse(x) : x); // evalJs parses JSON already on some surfaces
const fits = (o) => !!o && !!o.phoneH && o.items > 0 && o.cut.length === 0 && o.broken.length === 0 && o.sw <= o.W;

export async function menuPhoneRows({ S, evalJs, goto, viewport, pause, add, BASE, shot = () => {} }) {
  // A new Menu as Add Block makes it, alone in the second section, saved as Save does.
  viewport(S, 1600, 1000);
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); m.sections[1].blocks = []; m.sections[1].rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(m); await new Promise((res) => setTimeout(res, 300));
    fe.addBlock(fe.model.sections[1].id, 'Menu'); await new Promise((res) => setTimeout(res, 300));
    const n = JSON.parse(JSON.stringify(fe.model)); const b = n.sections[1].blocks.find((x) => x.label === 'Menu'); if (b) b.id = 'mn14';
    localStorage.setItem('fluid-editor:model:v2', JSON.stringify(n)); return 'true'; })()`);
  const seen = {};
  for (const [vw, vh] of [[390, 844], [320, 640]]) {
    viewport(S, vw, vh);
    goto(S, `${BASE}/page.html?saved`); await pause(1500);
    evalJs(S, `(() => { document.getElementById('block-mn14')?.scrollIntoView({ block: 'start' }); return 1; })()`); await pause(300);
    const meals = J(evalJs(S, READ));
    shot(`menu-${vw}-meals`);
    evalJs(S, `(() => { const t = document.querySelectorAll('#block-mn14 .menu-select-labels')[1]; t?.click(); return 1; })()`); await pause(300);
    const drinks = J(evalJs(S, READ));
    shot(`menu-${vw}-drinks`);
    seen[vw] = { meals, drinks };
  }
  viewport(S, 1600, 1400);
  goto(S, `${BASE}/index.html`); await pause(1200);
  evalJs(S, `(() => { localStorage.removeItem('fluid-editor:model:v2'); return 1; })()`);
  add('Menu on a phone at 390 and 320: no item past the foot, no name broken inside a word',
    Object.keys(seen).length === 2 && Object.values(seen).every((o) => fits(o.meals) && fits(o.drinks)), JSON.stringify(seen));
}
