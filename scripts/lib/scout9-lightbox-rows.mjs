// The open Lightbox's buttons at 1440, 390 and 320 (site.css, lightbox.js; scout 9, slice 5: at 320 Full screen lay over
// Previous, so Previous could not be pressed, and Tab went Previous, Next, … Full screen, All pictures, Close, not in the
// order they are drawn). Five Lightbox pictures with alt text, so every button shows (Previous, Next, Captions, Share, Zoom,
// Play, Full screen, All pictures, Close and the strip). Two rows a width: no two buttons overlap, each is 24×24 or more and
// on top where it is drawn; real Tab presses from Close go round them in the drawn order (top to bottom, a row left to
// right) and Shift+Tab goes back one, the focused one on top each time. image-design-check runs it; no imports, so a run on
// main can load it too.
const READ = `(() => { const box = document.querySelector('.cdk-image-lightbox'); if (!box) return JSON.stringify(null);
  const name = (b) => b.getAttribute('aria-label') || b.querySelector('img')?.alt || b.className;
  const bs = [...box.querySelectorAll('button')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden').map((b) => {
    const q = b.getBoundingClientRect(), h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
    return { name: name(b), r: [q.left, q.top, q.width, q.height].map(Math.round), onTop: !!h && (h === b || b.contains(h)) }; });
  const drawn = [...bs].sort((p, q) => (Math.abs(p.r[1] - q.r[1]) < 12 ? p.r[0] - q.r[0] : p.r[1] - q.r[1])).map((b) => b.name);
  const overlaps = [];
  for (const [i, p] of bs.entries()) for (const q of bs.slice(i + 1)) if (p.r[0] < q.r[0] + q.r[2] && q.r[0] < p.r[0] + p.r[2] && p.r[1] < q.r[1] + q.r[3] && q.r[1] < p.r[1] + p.r[3]) overlaps.push([p.name, q.name]);
  return JSON.stringify({ bs, drawn, overlaps, small: bs.filter((b) => b.r[2] < 24 || b.r[3] < 24).map((b) => b.name), under: bs.filter((b) => !b.onTop).map((b) => b.name) }); })()`;
const FOCUS = `(() => { const a = document.activeElement, q = a.getBoundingClientRect(), h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
  return JSON.stringify({ name: a.getAttribute('aria-label') || a.querySelector?.('img')?.alt || a.className || a.tagName, onTop: !!h && (h === a || a.contains(h)) }); })()`;

const J = (x) => (typeof x === 'string' ? JSON.parse(x) : x); // evalJs parses JSON already on some surfaces

export async function lightboxRows({ S, evalJs, goto, viewport, pause, browser, add, BASE, shot = () => {} }) {
  for (const [vw, vh] of [[1440, 900], [390, 844], [320, 640]]) {
    viewport(S, vw, vh);
    goto(S, `${BASE}/index.html`); await pause(1800);
    evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 60 };
      const pic = (n, color) => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 40, 30); return c.toDataURL('image/png'); };
      s.blocks = ['#2d6', '#26d', '#d62', '#a3c', '#3aa'].map((color, i) => ({ id: 'lb9' + i, type: 'image', src: pic(i, color), alt: 'Room ' + (i + 1), lightbox: true,
        layout: { desktop: { area: [1 + i * 7, 2, 7 + i * 7, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1 + i * 11, 2, 11 + i * 11, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }));
      localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); localStorage.removeItem('fe-lightbox-captions'); return 'true'; })()`);
    goto(S, `${BASE}/page.html?saved`); await pause(1500);
    evalJs(S, `(() => { document.getElementById('block-lb90').querySelector('.fluid-image-container').click(); return 'true'; })()`); await pause(700);
    const seen = J(evalJs(S, READ));
    shot(`lightbox-${vw}`);
    add(`Lightbox at ${vw}: no two buttons overlap, each 24×24 or more and on top`,
      !!seen && seen.bs.length >= 13 && !seen.overlaps.length && !seen.small.length && !seen.under.length, JSON.stringify(seen));
    const start = J(evalJs(S, FOCUS)), steps = [];
    for (let i = 0; i < (seen?.bs.length || 0); i++) { browser(S, 'press', 'Tab'); await pause(60); steps.push(J(evalJs(S, FOCUS))); }
    browser(S, 'press', 'Shift+Tab'); await pause(60);
    const back = J(evalJs(S, FOCUS));
    const d = seen?.drawn || [], at = d.indexOf('Close'), want = d.slice(at + 1).concat(d.slice(0, at + 1));
    add(`Lightbox at ${vw}: Tab and Shift+Tab go round the buttons in the order they are drawn`,
      start.name === 'Close' && d.length > 0 && JSON.stringify(steps.map((s) => s.name)) === JSON.stringify(want) && steps.every((s) => s.onTop) && back.name === d[(at - 1 + d.length) % d.length],
      JSON.stringify({ start, steps: steps.map((s) => s.name), want, under: steps.filter((s) => !s.onTop).map((s) => s.name), back }));
    browser(S, 'press', 'Escape'); await pause(500);
  }
}
