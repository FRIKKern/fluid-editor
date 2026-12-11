// Check Page lists an Image with no picture (page-check.js; scout 8, slice 12: the Images, Team and About templates add
// Image blocks with no picture, each a blank box on the published page, and Check Page listed none of them). At 1440 and
// 390, a page of the About: Picture beside words template: Check Page opened by its keys (Meta+Alt+K) lists "Image with no
// picture" for "Image in About us", the focus on that row; Enter on it selects the Image and opens its Content with Add an
// Image focused, in view and not under anything (at 390 Check Page closes, as it would lie over the Block Editor). An Image with a picture and alt text gets no such row.
import { BASE } from '../../lib/base.mjs';

const READ = `(() => { const p = document.getElementById('page-check'), a = document.activeElement;
  const rows = p ? [...p.querySelectorAll('.page-check-row')].map((r) => [r.querySelector('.page-check-what')?.textContent, r.querySelector('.page-check-where')?.textContent]) : [];
  let top = null, seen = false;
  if (a && a !== document.body) { const q = a.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; const e = document.elementFromPoint(x, y); top = e && (a === e || a.contains(e)); seen = q.width > 0 && q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth; }
  return JSON.stringify({ open: !!p && !p.hidden, rows, focus: a?.closest?.('.page-check-row') ? a.querySelector('.page-check-what')?.textContent : a?.getAttribute('data-image-act') || a?.className || a?.tagName,
    sel: fe.sel?.bid ?? null, top, seen }); })()`;

export default async ({ S, evalJs, waitFor, viewport, pause, browser, cleanStart, goto, add }) => {
  for (const w of [1440, 390]) {
    const row = (name, ok, detail) => add(`Check Page image with no picture ${w}: ${name}`, ok, JSON.stringify(detail));
    viewport(S, w, w < 768 ? 844 : 900);
    cleanStart(S, BASE);
    goto(S, BASE + '/index.html?replay');
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    // The template as Add a Section adds it, and a second section with an Image that has a picture and alt text.
    const ids = evalJs(S, `(async () => { const { templateSection } = await import('./src/section-templates.js'); let n = 0; const s = templateSection('about-picture-text', () => 'n' + (++n));
      const c = document.createElement('canvas'); c.width = 60; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#2d6'; g.fillRect(0, 0, 60, 40);
      const lay = { desktop: { area: [1, 2, 6, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 6, 10], z: 1, justify: 'center', align: 'center' } };
      const full = { id: 'full', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 }, blocks: [{ id: 'pic', type: 'image', src: c.toDataURL('image/png'), alt: 'A green box', layout: lay }] };
      fe.setBp(${w < 768 ? "'mobile'" : "'desktop'"}); fe.load({ version: 1, title: 't', sections: [s, full] }); await new Promise((r) => setTimeout(r, 400)); fe.select(null);
      return JSON.stringify(s.blocks.filter((b) => b.type === 'image').map((b) => b.id)); })()`);
    evalJs(S, `(() => { document.getElementById('site-frame').focus(); document.getElementById('site-frame').contentDocument.querySelector('.fe-block').focus(); return 1; })()`);
    browser(S, 'press', 'Meta+Alt+k'); await pause(400);
    const opened = evalJs(S, READ);
    const mine = opened.rows.filter(([what]) => what === 'Image with no picture');
    row('Check Page lists it, naming the block and its section, the focus on its row',
      opened.open && mine.length === 1 && mine[0][1] === 'Image in About us' && opened.focus === 'Image with no picture', { ids, opened });
    browser(S, 'press', 'Enter'); await pause(600);
    const fixed = evalJs(S, READ);
    row(`Enter on the row selects the Image and focuses Add an Image, in view and on top${w < 768 ? ', Check Page closed' : ''}`,
      fixed.sel === ids[0] && fixed.focus === 'replace' && fixed.top && fixed.seen && (w >= 768 || !fixed.open), { ids, fixed });
    evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  }
};
