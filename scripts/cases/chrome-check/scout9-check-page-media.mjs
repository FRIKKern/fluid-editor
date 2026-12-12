// Check Page lists blocks that publish as a blank gap or as starter words (page-check.js; scout 9, slice 11: an empty Video
// or Embed published as a blank box, a new Code block as "Hello, World!", a Map with no address as a made-up town, and Check
// Page listed none of them). At 1440, 390 and 320, a page with a Video, an Embed, a Code and a Map, each added by the Add
// Block path into a section of its own: Check Page opened by its keys (Meta+Alt+K) lists "Video with no clip", "Embed with
// nothing in it", "Code block still says Hello, World!" and "Map with no address", each naming its block and its section.
// For each row, ArrowDown to it and Enter select that block and open its Content with the field that fixes it focused, in
// view and on top (the code box by its start, its top-left 40 px: at 390 and 320 the Code block's Block Editor is 575 px
// wide, an older layout this case leaves alone; under 768 Check Page closes, as it would lie over the Block Editor). The case brings its own address
// (PORT), so a run on main can load it too.
const ROWS = [['Video with no clip', 'Video', 'Video', 'add'], ['Embed with nothing in it', 'Embed', 'Embed', 'embedUrl'],
  ['Code block still says Hello, World!', 'Code', 'Code', 'code'], ['Map with no address', 'Map', 'Map', 'mapAddress']];
const READ = `(() => { const p = document.getElementById('page-check'), a = document.activeElement;
  const rows = p ? [...p.querySelectorAll('.page-check-row')].map((r) => [r.querySelector('.page-check-what')?.textContent, r.querySelector('.page-check-where')?.textContent]) : [];
  let top = null, seen = false, start = false, box = null;
  if (a && a !== document.body) { const q = a.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); top = !!e && (a === e || a.contains(e)); seen = q.width > 0 && q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth; start = q.width > 0 && q.top >= 0 && q.left >= 0 && q.top + Math.min(q.height, 40) <= innerHeight && q.left + Math.min(q.width, 40) <= innerWidth; box = [q.left, q.top, q.width, q.height, innerHeight].map(Math.round); }
  return JSON.stringify({ open: !!p && !p.hidden, rows, buttons: p ? [...p.querySelectorAll('.page-check-list button')].map((b) => b.querySelector('.page-check-what')?.textContent || b.textContent) : [],
    focus: a?.closest?.('.page-check-row') ? a.querySelector('.page-check-what')?.textContent : a?.closest?.('#block-panel') ? (a.getAttribute('data-content') || a.getAttribute('data-video-act')) : a?.className || a?.tagName,
    sel: fe.sel?.bid ?? null, box, start, tab: document.querySelector('#block-panel [data-btab][aria-selected="true"], #block-panel [data-btab].is-on')?.dataset.btab ?? null, top, seen }); })()`;

export default async ({ S, evalJs, waitFor, viewport, pause, browser, cleanStart, goto, add, PORT, shot = () => {} }) => {
  const BASE = `http://127.0.0.1:${PORT}`;
  const J = (x) => (typeof x === 'string' ? JSON.parse(x) : x);
  for (const [w, h] of [[1440, 900], [390, 844], [320, 640]]) {
    const row = (name, ok, detail) => add(`Check Page media blocks ${w}: ${name}`, ok, JSON.stringify(detail));
    viewport(S, w, h);
    cleanStart(S, BASE);
    goto(S, BASE + '/index.html?replay');
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    // A first section with an Image that has a picture and alt text (no row), then one section per block, as Add Block adds it.
    const ids = J(evalJs(S, `(async () => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#2d6'; g.fillRect(0, 0, 60, 40);
      const lay = { desktop: { area: [1, 2, 6, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 6, 10], z: 1, justify: 'center', align: 'center' } };
      fe.setBp(${w < 768 ? "'mobile'" : "'desktop'"}); fe.load({ version: 1, title: 't', sections: [{ id: 'full', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 }, blocks: [{ id: 'pic', type: 'image', src: c.toDataURL('image/png'), alt: 'A green box', layout: lay }] }] });
      await new Promise((r) => setTimeout(r, 300));
      const out = {}; for (const kind of ['Video', 'Embed', 'Code', 'Map']) { const sid = fe.addSection(); fe.addBlock(sid, kind); await new Promise((r) => setTimeout(r, 150)); out[kind] = fe.model.sections.find((s) => s.id === sid).blocks[0]?.id; }
      fe.select(null); await new Promise((r) => setTimeout(r, 300)); return JSON.stringify(out); })()`));
    const open = async () => {
      evalJs(S, `(() => { const p = document.getElementById('page-check'); if (p && !p.hidden) p.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); const f = document.getElementById('site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block').focus(); return 1; })()`); await pause(300);
      browser(S, 'press', 'Meta+Alt+k'); await pause(400);
      return J(evalJs(S, READ));
    };
    const listed = await open();
    shot(`checkpage-${w}-list`);
    const mine = ROWS.map(([what]) => listed.rows.find(([x]) => x === what));
    row('Check Page lists the four rows, each naming its block and its section, the focus on the first',
      listed.open && listed.focus === ROWS[0][0] && mine.every((r, i) => r && r[1].startsWith(`${ROWS[i][1]} in `) && r[1].length > `${ROWS[i][1]} in `.length)
      && !listed.rows.some(([x]) => /no picture|alt text/.test(x)), { ids, listed });
    for (const [what, kind, key, field] of ROWS) {
      const before = await open();
      const at = before.buttons.indexOf(what);
      for (let i = 0; i < at; i++) { browser(S, 'press', 'ArrowDown'); await pause(80); }
      const on = J(evalJs(S, READ)).focus;
      browser(S, 'press', 'Enter'); await pause(700);
      const fixed = J(evalJs(S, READ));
      if (kind === 'Map') shot(`checkpage-${w}-map-enter`);
      row(`Enter on "${what}" selects the ${kind} and focuses its ${field} field, ${field === 'code' ? 'its start ' : ''}in view and on top${w < 768 ? ', Check Page closed' : ''}`,
        at >= 0 && on === what && fixed.sel === ids[key] && fixed.focus === field && fixed.top && (field === 'code' ? fixed.start : fixed.seen) && (w >= 768 || !fixed.open), { at, on, ids, fixed });
    }
    evalJs(S, `(() => { const p = document.getElementById('page-check'); if (p && !p.hidden) p.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  }
};
