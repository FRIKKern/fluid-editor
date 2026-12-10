// Edit image on a phone (390 by 844; ours, the oracle was read at 1440 only): reached by real presses through Edit and
// Edit image, the picture keeps the width under the bar, the bar is one row with nothing on top of anything, every
// Crop tool is clear of the picture and the topmost thing where it is pressed once its panel scrolls to it, Save size
// and Format are reachable through More, and a 1:1 crop pressed and saved writes a square picture to the block.
// Each row is added whatever came before it, so a failure is a DIFF row and never stops the check.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, add }) => {
  const N = 'image editor phone';
  const PX = `const P = document.getElementById('block-panel'), E = document.getElementById('image-editor'), C = E?.querySelector('.ie-canvas');
    const B = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };`;
  const R = (js) => evalJs(S, `(() => { ${PX} return JSON.stringify(${js}); })()`);
  // A real press in the middle of what sel finds, after it scrolls into view; false when something else is on top there.
  const press = async (sel, wait = 300) => {
    const c = R(`(() => { const e = ${sel}; if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, top: e === t || e.contains(t) }; })()`);
    if (!c?.top) return false;
    mouse(S, 'move', c.x, c.y); await pause(30); mouse(S, 'down', c.x, c.y, { buttons: 1 }); await pause(30); mouse(S, 'up', c.x, c.y); await pause(wait);
    return true;
  };

  // A 1600 by 900 picture, left half red and right half blue, on a new Image block, as image-editor-check makes one.
  viewport(S, 1600, 1000);
  goto(S, `${BASE}/index.html`);
  waitFor(S, '(() => !!window.fe)()', 20);
  evalJs(S, `(() => { localStorage.clear(); return 1; })()`);
  goto(S, `${BASE}/index.html`);
  waitFor(S, '(() => !!window.fe)()', 20);
  await pause(1200);
  const spot = evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await new Promise((res) => setTimeout(res, 350)); const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('.page-section')[1]; sec.scrollIntoView(); await new Promise((res) => setTimeout(res, 200)); const r = sec.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 40, Math.max(o.top + r.top + 30, 120)]); })()`);
  mouse(S, 'move', spot[0], spot[1]); await pause(350);
  const made = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.querySelector('[data-sc="add-block"]').click(); await sleep(200); document.querySelector('button[data-add="Image"]').click(); await sleep(450); const s = fe.model.sections[1]; const b = s.blocks.at(-1); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300); const P = document.getElementById('block-panel'); P.querySelector('[data-btab="Content"]')?.click(); await sleep(150); const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const g = c.getContext('2d'); g.fillStyle = '#c04030'; g.fillRect(0, 0, 800, 900); g.fillStyle = '#3040c0'; g.fillRect(800, 0, 800, 900); const blob = await new Promise((res) => c.toBlob(res, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'wide.png', { type: 'image/png' })); const inp = P.querySelector('[data-image-file]'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); await sleep(700); return JSON.stringify({ sid: s.id, bid: b.id }); })()`);
  const M = `fe.model.sections.find((s) => s.id === '${made.sid}').blocks.find((b) => b.id === '${made.bid}')`;
  const src0 = evalJs(S, `(() => JSON.stringify(${M}.src.length))()`);

  viewport(S, 390, 844); await pause(600);
  const real = (await press(`P.querySelector('[data-image-act="edit"]')`, 300)) && (await press(`document.querySelector('[data-image-edit]')`, 900)) && R('!!E');
  add(`${N}: Edit, then Edit image, opens the editor at 390 by real presses`, real === true, JSON.stringify({ real, src0 }));
  // A menu out of reach still opens the editor by its own handler, so the rows below read the editor itself.
  if (real !== true) { evalJs(S, `(async () => { const s = (ms) => new Promise((res) => setTimeout(res, ms)); if (!document.querySelector('[data-image-edit]')) { document.querySelector('#block-panel [data-image-act="edit"]')?.click(); await s(300); } document.querySelector('[data-image-edit]')?.click(); await s(900); return 1; })()`); await pause(300); }
  const opened = R('!!E');
  const onCrop = opened === true && (await press(`E.querySelector('[data-ie-tab="crop"]')`, 500));

  // The picture fills the width under the bar (16 px each side): a 16:9 picture is about 358 wide.
  const pic = onCrop ? R(`{ pic: B(C), bar: B(E.querySelector('.ie-bar')), w: innerWidth }`) : null;
  add(`${N}: on Crop the picture keeps the width under the bar`, !!pic && pic.pic[2] >= pic.w - 40 && pic.pic[0] >= 0 && pic.pic[0] + pic.pic[2] <= pic.w && pic.pic[1] >= pic.bar[1] + pic.bar[3], JSON.stringify(pic));

  // The bar: what shows in it is on one row, none on another, and inside the window.
  const bar = opened === true ? R(`[...E.querySelectorAll('.ie-bar button, .ie-bar select')].filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden').filter((x) => { const r = x.getBoundingClientRect(); return r.top < 56; }).map((x) => [x.getAttribute('aria-label') || x.textContent.trim(), ...B(x)])`) : [];
  const hits = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  const clash = bar.flatMap((a, i) => bar.slice(i + 1).filter((b) => hits(a.slice(1), b.slice(1))).map((b) => `${a[0]} on ${b[0]}`));
  add(`${N}: the bar is one row, nothing overlaps, all of it inside 390`, bar.length >= 5 && !clash.length && bar.every((b) => b[1] >= 0 && b[1] + b[3] <= 390 && b[2] + b[4] <= 56), JSON.stringify({ clash, bar }));

  // Each Crop tool, scrolled to in its panel: clear of the picture, inside the window, and topmost at its middle.
  const tools = onCrop ? R(`(() => { const pic = B(C), out = [];
    for (const e of E.querySelectorAll('.ie-panel button, .ie-under input, .ie-panel .ie-size')) {
      e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const b = B(e), x = b[0] + b[2] / 2, y = b[1] + b[3] / 2, t = document.elementFromPoint(x, y);
      const over = b[0] < pic[0] + pic[2] && pic[0] < b[0] + b[2] && b[1] < pic[1] + pic[3] && pic[1] < b[1] + b[3];
      const inside = b[0] >= 0 && b[1] >= 0 && b[0] + b[2] <= innerWidth && b[1] + b[3] <= innerHeight;
      out.push({ n: e.getAttribute('aria-label') || e.textContent.trim(), b, ok: !over && inside && (e === t || e.contains(t)) });
    }
    return { pic, out }; })()`) : null;
  const want = ['Original', '2:3', '9:16', 'Custom', '1:1', '16:9', 'Fit to block', 'Social sizes', 'Flip X', 'Flip Y', '-90°', '90°', 'Straighten', 'Reset'];
  const seen = tools?.out.map((t) => t.n) || [];
  add(`${N}: each Crop tool, ratios to Reset and Straighten, is clear of the picture and reachable`, !!tools && want.every((n) => seen.includes(n)) && tools.out.every((t) => t.ok), JSON.stringify(tools?.out.filter((t) => !t.ok) || seen));

  // Save size and Format: in the bar where they fit, else behind More; either way inside the window and topmost.
  const opts = async () => {
    if (opened !== true) return null;
    const shown = () => R(`['[data-ie-out]', '[data-ie-fmt]'].map((s) => { const e = E.querySelector(s); if (!e?.getClientRects().length) return null; const b = B(e), t = document.elementFromPoint(b[0] + b[2] / 2, b[1] + b[3] / 2); return { s, b, ok: b[0] >= 0 && b[1] >= 0 && b[0] + b[2] <= innerWidth && b[1] + b[3] <= innerHeight && (e === t || e.contains(t)) }; })`);
    let s = shown();
    if (s.every((x) => x?.ok)) return { s, via: 'bar' };
    const more = await press(`E.querySelector('[data-ie="more"]')`, 300);
    s = shown();
    return { s, via: more ? 'More' : 'none' };
  };
  const o = await opts();
  add(`${N}: Save size and Format are reachable`, !!o && o.s.every((x) => x?.ok), JSON.stringify(o));
  evalJs(S, `(() => { const E = document.getElementById('image-editor'); if (E?.querySelector('.ie-extra.is-open')) E.querySelector('[data-ie="more"]').click(); return 1; })()`);

  // 1:1, pressed, then Save: the block's picture is now square (900 by 900 of the 1600 by 900).
  let saved = null;
  if (onCrop && (await press(`E.querySelector('[data-ie-ratio="1:1"]')`, 400)) && (await press(`E.querySelector('[data-ie="save"]')`, 1200))) {
    saved = evalJs(S, `(async () => { const src = ${M}.src, i = new Image(); i.src = src; await i.decode(); return JSON.stringify({ w: i.naturalWidth, h: i.naturalHeight, closed: !document.getElementById('image-editor'), changed: src.length !== ${src0} }); })()`);
  }
  add(`${N}: 1:1 pressed, then Save, writes a square picture to the block`, !!saved && saved.closed && saved.changed && saved.w === saved.h && saved.w === 900, JSON.stringify(saved));

  // Left open by a failed row: Cancel, and Discard if it asks, so its key handler goes with it.
  evalJs(S, `(() => { const E = document.getElementById('image-editor'); E?.querySelector('[data-ie="cancel"]').click(); E?.querySelector('[data-ie="discard"]')?.click(); fe.select(null); localStorage.clear(); return 1; })()`);
  viewport(S, 1600, 1000); await pause(300);
};
