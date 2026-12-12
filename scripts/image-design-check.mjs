// T4: Focal point, Corner, Overlay, Lightbox and Stretch on a new image with a picture, through
// real presses, against parity/findings/IMAGEDESIGN.json. Writes parity/image-design-check.json.
// Usage: npm run image-design-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, mouse, browser, wheel, drag, cdp } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { near } from './lib/near.mjs';
import { KEY } from '../app/src/model-key.js';
import { lensAt } from '../app/src/image-magnify.js';
import { pointOnPicture } from '../app/src/image-hotspots.js';
import { splitAt } from '../app/src/image-compare.js';
import { lightboxRows } from './lib/scout9-lightbox-rows.mjs';
const CASES = 130; // the rows image-design-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/IMAGEDESIGN.json', import.meta.url)));
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail = '') => { total++; if (ok) pass++; results.push({ what, ok }); console.log(`${what.padEnd(44)} ${ok ? 'match' : `DIFF ${detail}`}`); };

viewport(S, 1600, 1000);
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1600);
const spot = evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await new Promise((res) => setTimeout(res, 350)); const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('.page-section')[1]; sec.scrollIntoView(); await new Promise((res) => setTimeout(res, 200)); const r = sec.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 40, Math.max(o.top + r.top + 30, 120)]); })()`);
mouse(S, 'move', spot[0], spot[1]); await pause(350);
const made = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.querySelector('[data-sc="add-block"]').click(); await sleep(200); document.querySelector('button[data-add="Image"]').click(); await sleep(450); const s = fe.model.sections[1]; const b = s.blocks.at(-1); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300); const P = document.getElementById('block-panel'); P.querySelector('[data-btab="Content"]')?.click(); await sleep(150); const c = document.createElement('canvas'); c.width = 896; c.height = 1200; const g = c.getContext('2d'); g.fillStyle = '#2d6'; g.fillRect(0, 0, 896, 1200); const blob = await new Promise((res) => c.toBlob(res, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'room.png', { type: 'image/png' })); const inp = P.querySelector('[data-image-file]'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); await sleep(600); return JSON.stringify({ sid: s.id, bid: b.id, panel: !P.hidden }); })()`);
const { sid, bid } = made;
const M = `fe.model.sections.find((s) => s.id === '${sid}').blocks.find((b) => b.id === '${bid}')`;
const PX = `const P = document.getElementById('block-panel'), P0 = P.getBoundingClientRect(); const fr = document.getElementById('site-frame'), d = fr.contentDocument, W = fr.contentWindow; const blk = d.getElementById('block-${bid}'); const box = blk.querySelector('.fluid-image-container'), q = blk.closest('.fe-block').getBoundingClientRect();`;
const R = (js) => evalJs(S, `(() => { ${PX} return JSON.stringify(${js}); })()`);
const act = async (js, wait = 300) => { evalJs(S, `(() => { ${PX} ${js}; return 'true'; })()`); await pause(wait); };
const tab = (t) => act(`P.querySelector('[data-btab="${t}"]').click()`, 250);
const center = (sel) => R(`(() => { const r = ${sel}.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
const press = async (sel, wait = 300) => { const c = center(sel); mouse(S, 'move', c[0], c[1]); await pause(30); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(30); mouse(S, 'up', c[0], c[1]); await pause(wait); };
const undo = () => act(`document.getElementById('undo').click()`, 250);

// Content: the card and the thumbnail.
await tab('Content');
const card = R(`(() => { const rel = (e) => { const r = e.getBoundingClientRect(); return [r.left - P0.left, r.top - P0.top, r.width, r.height]; }; return { thumb: rel(P.querySelector('.bp-pic-frame')), card: rel(P.querySelector('.bp-pic')), name: rel(P.querySelector('.bp-pic-name')), kind: rel(P.querySelector('.bp-pic-kind')), replace: rel(P.querySelector('[data-image-act="replace"]')), remove: rel(P.querySelector('[data-image-act="remove"]')), ring: rel(P.querySelector('.bp-focal')), nameText: P.querySelector('.bp-pic-name').textContent }; })()`);
add('Thumbnail box', near(card.thumb, F.content.thumbnail, 1.5), JSON.stringify(card.thumb));
add('Card left and width', near([card.card[0], card.card[2]], [F.content.cardLeft, F.content.cardWidth], 1), JSON.stringify(card.card));
add('File name line', near(card.name.slice(0, 2), F.content.name.slice(0, 2), 1.5) && card.nameText === 'room.png', JSON.stringify([card.name, card.nameText]));
add('Image line', near(card.kind.slice(0, 2), F.content.kind.slice(0, 2), 1.5), JSON.stringify(card.kind));
add('Replace', near(card.replace.slice(0, 2), [F.content.replace[0], F.content.replace[1]], 8), JSON.stringify(card.replace));
add('Remove', near(card.remove, F.content.remove, 1.5), JSON.stringify(card.remove));
add('Ring is 16 and on the centre', near(card.ring.slice(2), F.focal.ring, 1) && near([card.ring[0] + 8, card.ring[1] + 8], [card.thumb[0] + card.thumb[2] / 2, card.thumb[1] + card.thumb[3] / 2], 1), JSON.stringify(card.ring));

// Focal point: a press on the picture, a drag, a drag out, an arrow key.
const focalNow = () => evalJs(S, `(() => JSON.stringify(${M}.focal || [0.5, 0.5]))()`);
const pos = () => R(`W.getComputedStyle(blk.querySelector('img')).objectPosition`);
const thumb = R(`(() => { const r = P.querySelector('.bp-pic-frame').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
const px = thumb[0] + thumb[2] * 0.25, py = thumb[1] + thumb[3] * 0.75;
mouse(S, 'move', px, py); await pause(30); mouse(S, 'down', px, py, { buttons: 1 }); await pause(30); mouse(S, 'up', px, py); await pause(350);
let f = focalNow();
add('A press on the picture sets the point', near(f, [0.25, 0.75], 0.02), JSON.stringify(f));
add('Canvas takes the point', pos() === `${f[0] * 100}% ${f[1] * 100}%`, pos());
await undo(); add('Press is one undo step', near(focalNow(), [0.5, 0.5], 0), JSON.stringify(focalNow()));
const cx = thumb[0] + thumb[2] / 2, cy = thumb[1] + thumb[3] / 2;
mouse(S, 'move', cx, cy); await pause(30); mouse(S, 'down', cx, cy, { buttons: 1 }); await pause(30);
for (let i = 1; i <= 5; i++) { mouse(S, 'move', cx + i * 6, cy - i * 5, { buttons: 1 }); await pause(30); }
const during = pos();
mouse(S, 'up', cx + 30, cy - 25); await pause(350);
f = focalNow();
add('Drag follows the pointer', near(f, F.focal.dragBy.point, 0.015), JSON.stringify(f));
add('Canvas follows during the drag', during === pos(), `${during} / ${pos()}`);
const ring = center(`P.querySelector('.bp-focal')`);
add('The panel stays put after a drag', near(ring, [cx + 30, cy - 25], 2), JSON.stringify([ring, cx, cy]));
mouse(S, 'move', ring[0], ring[1]); await pause(30); mouse(S, 'down', ring[0], ring[1], { buttons: 1 }); await pause(30);
for (let i = 1; i <= 5; i++) { mouse(S, 'move', ring[0] + i * 40, ring[1] - i * 30, { buttons: 1 }); await pause(30); }
mouse(S, 'up', ring[0] + 200, ring[1] - 150); await pause(350);
add('A drag out stops at the edge', near(focalNow(), F.focal.dragOut.point, 0), JSON.stringify(focalNow()));
await undo(); await undo();
await press(`P.querySelector('.bp-focal')`);
const beforeKey = focalNow();
await act(`P.querySelector('.bp-focal').focus()`, 60);
browser(S, 'press', 'ArrowRight'); await pause(300);
add('Arrow Right moves it by 0.1', near(focalNow(), [beforeKey[0] + 0.1, beforeKey[1]], 0.001), JSON.stringify([beforeKey, focalNow()]));
add('The block stayed selected', R(`!!P.querySelector('.bp-focal')`) === true);
// Focal spots (ours, focal-presets.js): Middle first, then a press on Bottom right puts the point there, one undo step.
const spotPressed = (name) => R(`P.querySelector('[data-focal-spot][aria-label="${name}"]')?.getAttribute('aria-pressed')`);
await press(`P.querySelector('[data-focal-spot][aria-label="Middle"]')`);
const spotFrom = focalNow();
await press(`P.querySelector('[data-focal-spot][aria-label="Bottom right"]')`);
add('focal spots: Bottom right', near(focalNow(), [1, 1], 0) && pos() === '100% 100%' && spotPressed('Bottom right') === 'true', JSON.stringify([focalNow(), pos(), spotPressed('Bottom right')]));
browser(S, 'press', 'Meta+z'); await pause(350);
add('focal spots: one Cmd+Z goes back', near(spotFrom, [0.5, 0.5], 0) && near(focalNow(), [0.5, 0.5], 0) && spotPressed('Middle') === 'true', JSON.stringify([spotFrom, focalNow(), spotPressed('Middle')]));

// The rows of the Design tab, top by top.
const labels = () => R(`[...P.querySelectorAll('.bp-modes button, .sp-label, .bp-thead > span, .bp-range-head .sp-label')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), r.top - P0.top + r.height / 2]; })`);
const rowsMatch = (name, want) => {
  const got = labels(), used = new Set();
  // Anchor is a transform row no block has yet: outside T4.
  const miss = want.filter(([t, , top, , h]) => !['Normal', 'Dark Overlay', 'Anchor'].includes(t)).filter(([t, , top, , h]) => { const i = got.findIndex((g, n) => !used.has(n) && g[0] === t && Math.abs(g[1] - (top + h / 2)) <= 2); if (i >= 0) used.add(i); return i < 0; });
  add(`Rows on ${name}`, !miss.length, JSON.stringify(miss.map((m) => m[0])) + ' got ' + JSON.stringify(got.map((g) => [g[0], Math.round(g[1])])));
};
await tab('Design');
await act(`P.querySelector('[data-image-mode="fill"]').click()`, 250);
rowsMatch('Fill', F.rows.fill);
const modes = R(`[...P.querySelectorAll('.bp-modes button')].map((e) => { const r = e.getBoundingClientRect(); return [r.left - P0.left, r.top - P0.top, r.width, r.height]; })`);
add('Fit, Fill, Shape boxes', modes.length === 3 && modes.every((b, i) => near(b, F.rows.fill[i].slice(1), 1.5)), JSON.stringify(modes));

// Overlay.
await press(`P.querySelector('input[aria-label="Overlay"]').closest('label')`);
rowsMatch('Overlay on', F.rows.overlayOn);
const ov = () => R(`(() => { const e = blk.querySelector('.fluidImageOverlay'); if (!e) return null; const s = W.getComputedStyle(e), r = e.getBoundingClientRect(), c = box.getBoundingClientRect(); return { bg: s.backgroundColor, op: s.opacity, blend: s.mixBlendMode, same: [r.left - c.left, r.top - c.top, r.width - c.width, r.height - c.height].every((v) => Math.abs(v) <= 1) }; })()`);
let o = ov();
add('Overlay on: default color and opacity', o?.bg === F.overlay.default && o.op === '1' && o.blend === F.overlay.blendDefault, JSON.stringify(o));
add('Overlay fills the picture box', o?.same, JSON.stringify(o));
await undo(); add('Overlay is one undo step', R(`!P.querySelector('input[aria-label="Overlay"]').checked`) === true);
await press(`P.querySelector('input[aria-label="Overlay"]').closest('label')`);
await press(`P.querySelector('[data-shape-act="overlay"]')`);
const pop = R(`(() => { const r = document.getElementById('shape-pop').getBoundingClientRect(); return [document.getElementById('shape-pop').hidden, r.width]; })()`);
add('Color opens the color popup', pop[0] === false, JSON.stringify(pop));
await press(`document.querySelectorAll('#shape-pop .sh-swatch')[1]`);
o = ov();
add('A swatch keeps the alpha', /, 0\.5\)$/.test(o?.bg || '') && o.bg !== F.overlay.default, JSON.stringify(o));
const colored = o?.bg;
await press(`P.querySelector('[data-shape-act="overlay"]')`);
await press(`P.querySelector('[data-image-sel="blend"]')`);
const list = R(`(() => { const p = document.getElementById('shape-pop'), b = P.querySelector('[data-image-sel="blend"]').getBoundingClientRect(), r = p.getBoundingClientRect(); return { names: [...p.querySelectorAll('[role=option]')].map((e) => e.textContent), left: r.left - b.left, top: r.top - b.top, width: r.width, row: p.querySelector('[role=option]').getBoundingClientRect().height }; })()`);
add('Blend Mode list', JSON.stringify(list.names) === JSON.stringify(F.overlay.blendList), JSON.stringify(list.names));
add('Blend list sits over the button', near([list.left, list.top, list.width, list.row], [-9, 0, F.overlay.blendListBox.width, F.overlay.blendListBox.rowHeight], 1), JSON.stringify(list));
await press(`[...document.querySelectorAll('#shape-pop [role=option]')].find((e) => e.textContent === 'Multiply')`);
o = ov();
add('Multiply on the overlay', o?.blend === 'multiply', JSON.stringify(o));
add('The button reads Multiply', R(`P.querySelector('[data-image-sel="blend"]').textContent.trim()`) === 'Multiply');
await press(`P.querySelector('input[aria-label="Overlay"]').closest('label')`);
o = ov();
add('Off keeps color and blend at opacity 0', o?.op === '0' && o.blend === 'multiply' && o.bg === colored, JSON.stringify(o));
await press(`P.querySelector('input[aria-label="Overlay"]').closest('label')`);
o = ov();
add('On again has the same color and blend', o?.op === '1' && o.blend === 'multiply' && o.bg === colored, JSON.stringify(o));
await press(`P.querySelector('input[aria-label="Overlay"]').closest('label')`);

// Corner.
const setField = async (sel, v) => { await act(`const f = ${sel}; f.value = '${v}'; f.dispatchEvent(new Event('change', { bubbles: true }))`, 280); };
const radius = () => R(`(() => { const s = W.getComputedStyle(box); return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].join(' '); })()`);
await setField(`P.querySelector('input[aria-label="Corner"]')`, '24');
add('Corner 24 on all four', radius() === '24px 24px 24px 24px' && R(`W.getComputedStyle(blk.querySelector('.fluid-image-container')).overflow`) === 'hidden', radius());
await press(`P.querySelector('[aria-label="Individual corner radii"]')`);
rowsMatch('Individual', F.rows.individual);
const four = () => R(`[...P.querySelectorAll('.sh-corner')].map((e) => e.value)`);
add('Individual starts from the value', JSON.stringify(four().map(Number)) === JSON.stringify(F.corner.individualFrom24), JSON.stringify(four()));
const inputs = R(`[...P.querySelectorAll('.sh-corner')].map((e) => { const r = e.getBoundingClientRect(); return [r.left - P0.left + 6, r.top - P0.top, r.width - 12, r.height]; })`);
add('Four fields where measured', inputs.length === F.corner.individualInputs.length && inputs.every((b, i) => near(b, F.corner.individualInputs[i], 1.5)), JSON.stringify(inputs));
await setField(`P.querySelector('input[aria-label="Top left corner radius"]')`, '40');
add('Top left 40', radius() === '40px 24px 24px 24px', radius());
add('The main field reads Mixed', R(`P.querySelector('input[aria-label="Corner"]').value`) === 'Mixed');
await press(`P.querySelector('[aria-label="Uniform corner radii"]')`);
add('Uniform takes the top left', radius() === '40px 40px 40px 40px' && R(`P.querySelector('input[aria-label="Corner"]').value`) === '40px', radius());
await act(`P.querySelector('[data-image-mode="fit"]').click()`, 280);
add('Fit keeps the radius', radius() === '40px 40px 40px 40px', radius());

// Corner on a phone: its label's dot and the button, as measured on a new Image (CAP-T6FIELDS.json).
const TF = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T6FIELDS.json', import.meta.url))).dottedMeasured.corner;
await act(`document.getElementById('bp-mobile').click()`, 500);
await act(`if (P.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); P.querySelector('[data-btab="Design"]')?.click()`, 280);
await setField(`P.querySelector('input[aria-label="Corner"]')`, '12');
const dot = R(`(() => { const e = [...P.querySelectorAll('.sp-label')].find((x) => x.textContent.trim() === 'Corner'), c = getComputedStyle(e); return [c.textDecorationLine, c.textDecorationStyle, c.textDecorationThickness, c.textUnderlineOffset, c.textDecorationColor]; })()`);
add('Corner on a phone: the dot, as measured', dot.join() === `underline,dotted,${TF.thickness},${TF.offset},${TF.color}`, dot.join());
await act(`document.getElementById('bp-desktop').click()`, 500);
await act(`if (P.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); P.querySelector('[data-btab="Design"]')?.click()`, 280);

// Shape and Stretch.
await act(`P.querySelector('[data-image-mode="shape"]').click()`, 280);
rowsMatch('Shape', F.rows.shape);
add('Shape has no Corner row', R(`!P.querySelector('input[aria-label="Corner"]')`) === true);
const bx = () => R(`(() => { const r = blk.querySelector('.fluid-image-container').getBoundingClientRect(); return [r.left - q.left, r.top - q.top, r.width, r.height, q.width, q.height, W.getComputedStyle(blk.querySelector('.fluid-image-container')).clipPath]; })()`);
const off = bx();
add('Stretch off: a square, centred', Math.abs(off[2] - off[3]) <= 1 && Math.abs(off[0] - (off[4] - off[2]) / 2) <= 1 && Math.abs(off[1] - (off[5] - off[3]) / 2) <= 1, JSON.stringify(off));
await press(`P.querySelector('input[aria-label="Stretch"]').closest('label')`);
const on = bx();
add('Stretch on: fills the block', near(on.slice(0, 4), [0, 0, on[4], on[5]], 1), JSON.stringify(on));
add('The mask stays', on[6] !== 'none', on[6]);
await undo(); add('Stretch is one undo step', near(bx().slice(0, 4), off.slice(0, 4), 1), JSON.stringify(bx()));
await act(`P.querySelector('[data-image-mode="fill"]').click()`, 280);

// Lightbox: panel, Content without Link, then preview.
await press(`P.querySelector('input[aria-label="Lightbox"]').closest('label')`);
rowsMatch('Lightbox on', F.rows.lightboxOn);
await press(`P.querySelector('[data-image-sel="theme"]')`);
const theme = R(`[...document.querySelectorAll('#shape-pop [role=option]')].map((e) => e.textContent)`);
add('Lightbox Theme list', JSON.stringify(theme) === JSON.stringify(F.lightbox.themeList), JSON.stringify(theme));
await press(`[...document.querySelectorAll('#shape-pop [role=option]')].find((e) => e.textContent === 'Light Overlay')`);
add('The button reads Light Overlay', R(`P.querySelector('[data-image-sel="theme"]').textContent.trim()`) === 'Light Overlay');
await tab('Content');
add('Lightbox takes the Link rows away', R(`!P.textContent.includes('Attach link') && !P.querySelector('[data-link-toggle], .bp-link-attach')`) === true);
await tab('Design');
await act(`document.getElementById('preview').click()`, 500);
const pic = R(`(() => { const r = box.getBoundingClientRect(), f = fr.getBoundingClientRect(); return [f.left + r.left + r.width / 2, f.top + Math.max(40, r.top + 40), W.getComputedStyle(blk.querySelector('img')).cursor]; })()`);
add('Preview: the cursor is a pointer', pic[2] === 'pointer', pic[2]);
const unlocked = R(`[W.scrollY, d.documentElement.style.overflow, d.documentElement.style.paddingRight]`);
mouse(S, 'move', pic[0], pic[1]); await pause(40); mouse(S, 'down', pic[0], pic[1], { buttons: 1 }); await pause(40); mouse(S, 'up', pic[0], pic[1]); await pause(400);
const big = R(`(() => { const a = d.querySelector('.cdk-image-lightbox'); if (!a) return null; const o = W.getComputedStyle(a.querySelector('.sqs-lightbox-overlay')), c = a.querySelector('.sqs-lightbox-close').getBoundingClientRect(), i = a.querySelector('.cdk-image-lightbox-padder img').getBoundingClientRect(), g = W.innerWidth, h = W.innerHeight; return { count: !!a.querySelector('.cdk-lightbox-count'), bg: o.backgroundColor, op: o.opacity, close: [c.left, c.top, c.width, c.height], color: W.getComputedStyle(a.querySelector('.sqs-lightbox-close')).color, img: [i.left, i.top, i.width, i.height], g, h }; })()`);
add('Preview: a press opens the lightbox', !!big, 'no lightbox');
add('Page is black at 0.95', big?.bg === F.lightbox.preview.page.color && big.op === String(F.lightbox.preview.page.opacity), JSON.stringify(big));
add('Light Overlay still draws dark', big?.bg === 'rgb(0, 0, 0)', JSON.stringify(big));
add('One Lightbox picture: no counter', big?.count === false, JSON.stringify(big));
add('Close button', big && near(big.close, [big.g - 56, 19, 24, 24], 1) && big.color === F.lightbox.preview.close.color, JSON.stringify(big));
const wantH = big ? big.h - 38 : 0, wantW = wantH * (896 / 1200);
add('The picture fills the height, centred', big && near(big.img, [(big.g - wantW) / 2, 19, wantW, wantH], 1), JSON.stringify(big));
const clickAt = async (x, y) => { mouse(S, 'move', x, y); await pause(40); mouse(S, 'down', x, y, { buttons: 1 }); await pause(40); mouse(S, 'up', x, y); await pause(350); };
const frameXY = R(`(() => { const f = fr.getBoundingClientRect(); return [f.left, f.top]; })()`);
// The page under the lightbox does not scroll: a wheel of 300 over its black page leaves scrollY.
const room = R(`d.documentElement.scrollHeight - W.innerHeight - W.scrollY`);
mouse(S, 'move', frameXY[0] + 30, frameXY[1] + 400); await pause(40);
wheel(S, frameXY[0] + 30, frameXY[1] + 400, 300); await pause(600);
const held = R(`[W.scrollY, d.documentElement.style.overflow]`);
add('Lightbox: a wheel of 300 does not scroll the page', room >= 300 && held[0] === unlocked[0] && held[1] === 'hidden', JSON.stringify({ room, unlocked, held }));
if (big) await clickAt(frameXY[0] + big.close[0] + 12, frameXY[1] + big.close[1] + 12);
add('The close button ends it', R(`!d.querySelector('.cdk-image-lightbox')`) === true);
const back = R(`[W.scrollY, d.documentElement.style.overflow, d.documentElement.style.paddingRight]`);
add('Closing it gives back the old overflow and scroll', JSON.stringify(back) === JSON.stringify(unlocked), JSON.stringify({ unlocked, back }));
await clickAt(pic[0], pic[1]);
const open2 = R(`!!d.querySelector('.cdk-image-lightbox')`);
if (big) await clickAt(frameXY[0] + 30, frameXY[1] + 400);
add('A press beside the picture ends it', open2 && R(`!d.querySelector('.cdk-image-lightbox')`) === true, String(open2));
await act(`document.getElementById('preview').click()`, 400);
await clickAt(pic[0], pic[1]);
add('While editing a press does not open it', R(`!d.querySelector('.cdk-image-lightbox')`) === true);

// Nothing goes to a new block, and the page's other images are left alone.
const others = evalJs(S, `(() => JSON.stringify(fe.model.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'image' && b.id !== '${bid}' && (b.overlay || b.overlayColor || b.overlayBlend || b.lightbox || b.focal || b.stretch)).length))()`);
add('No other image changed', others === 0, String(others));

// Two Lightbox pictures: the arrow keys show the next and previous in page order, wrapping round,
// the dialog takes the shown picture's alt, and Escape gives the focus to the picture last shown.
const bid2 = `${bid}lb2`;
evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections.find((x) => x.id === '${sid}'); const a = s.blocks.find((b) => b.id === '${bid}'); a.alt = 'First room'; const c = document.createElement('canvas'); c.width = 40; c.height = 30; const g = c.getContext('2d'); g.fillStyle = '#d62'; g.fillRect(0, 0, 40, 30); s.blocks.push({ ...JSON.parse(JSON.stringify(a)), id: '${bid2}', alt: 'Second room', src: c.toDataURL('image/png') }); fe.load(next); return 'true'; })()`);
await pause(500);
await act(`document.getElementById('preview').click()`, 500);
const LB = `const lb = d.querySelector('.cdk-image-lightbox'), two = d.getElementById('block-${bid2}').querySelector('.fluid-image-container');`;
const shown = () => R(`(() => { ${LB} if (!lb) return null; return { src: lb.querySelector('.cdk-image-lightbox-padder img').src, name: lb.getAttribute('aria-label'), second: lb.querySelector('.cdk-image-lightbox-padder img').src === two.querySelector('img').src, first: lb.querySelector('.cdk-image-lightbox-padder img').src === box.querySelector('img').src, buttons: [...lb.querySelectorAll('button')].map((b) => b.getAttribute('aria-label')) }; })()`);
await act(`box.click()`, 400);
await act(`W.focus(); d.querySelector('.cdk-image-lightbox .sqs-lightbox-close')?.focus()`, 60);
let lb = shown();
add('Two pictures: Previous, Next, Captions, Zoom and Play by Close, then the strip', JSON.stringify(lb?.buttons) === '["Previous","Next","Captions","Zoom in","Play","Close","First room","Second room"]' && lb.first && lb.name === 'First room', JSON.stringify(lb));
browser(S, 'press', 'ArrowRight'); await pause(300);
lb = shown();
add('Arrow Right shows the second picture', lb?.second && lb.name === 'Second room', JSON.stringify(lb));
browser(S, 'press', 'ArrowRight'); await pause(300);
lb = shown();
add('Arrow Right on the last wraps to the first', lb?.first && lb.name === 'First room', JSON.stringify(lb));
browser(S, 'press', 'ArrowLeft'); await pause(300);
lb = shown();
add('Arrow Left wraps back to the second', lb?.second && lb.name === 'Second room', JSON.stringify(lb));
browser(S, 'press', 'Escape'); await pause(300);
add('Escape gives the focus to the picture last shown', R(`(() => { ${LB} return !lb && d.activeElement === two; })()`) === true, R(`d.activeElement?.outerHTML.slice(0, 120)`));
await act(`document.getElementById('preview').click()`, 400);

// Three Lightbox pictures: the open one says its place, '2 of 3', as a polite live region, and
// every step changes it, wrapping round.
evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections.find((x) => x.id === '${sid}'); const a = s.blocks.find((b) => b.id === '${bid}'); const c = document.createElement('canvas'); c.width = 30; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#26d'; g.fillRect(0, 0, 30, 40); s.blocks.push({ ...JSON.parse(JSON.stringify(a)), id: '${bid}lb3', alt: 'Third room', src: c.toDataURL('image/png') }); fe.load(next); return 'true'; })()`);
await pause(500);
await act(`document.getElementById('preview').click()`, 500);
const count = () => R(`(() => { const n = d.querySelector('.cdk-image-lightbox .cdk-lightbox-count'); return n && { text: n.textContent, live: n.getAttribute('aria-live'), shown: n.getBoundingClientRect().height > 0 }; })()`);
await act(`d.getElementById('block-${bid2}').querySelector('.fluid-image-container').click()`, 400);
await act(`W.focus(); d.querySelector('.cdk-image-lightbox .sqs-lightbox-close')?.focus()`, 60);
let n = count();
add('Three pictures: the second reads 2 of 3', n?.text === '2 of 3' && n.live === 'polite' && n.shown, JSON.stringify(n));
browser(S, 'press', 'ArrowRight'); await pause(300);
n = count();
add('Arrow Right makes it 3 of 3', n?.text === '3 of 3', JSON.stringify(n));
browser(S, 'press', 'ArrowRight'); await pause(300);
n = count();
add('Arrow Right again wraps to 1 of 3', n?.text === '1 of 3', JSON.stringify(n));
browser(S, 'press', 'Escape'); await pause(300);
// The strip and Play (lightbox-gallery.js): one thumbnail per picture, the shown one aria-current; a press on the
// third shows it. Play steps on every 4 seconds, wrapping round, and is named Pause; a hover on the picture pauses it,
// and once Escape closes the lightbox no timer steps on.
const strip = () => R(`(() => { const a = d.querySelector('.cdk-image-lightbox'), n = a?.querySelector('.cdk-lightbox-count'); return a && { thumbs: [...a.querySelectorAll('.cdk-lightbox-strip button')].map((t) => [t.getAttribute('aria-label'), t.getAttribute('aria-current')]), text: n?.textContent, play: a.querySelector('.cdk-lightbox-play')?.getAttribute('aria-label') }; })()`);
await act(`box.click()`, 400);
let g = strip();
add('Strip: three buttons, the first current', g?.thumbs.length === 3 && g.thumbs[0][1] === 'true' && !g.thumbs[1][1] && !g.thumbs[2][1] && g.thumbs[2][0] === 'Third room' && g.text === '1 of 3' && g.play === 'Play', JSON.stringify(g));
await act(`d.querySelectorAll('.cdk-lightbox-strip button')[2].click()`, 300);
g = strip();
add('Strip: a press on the third reads 3 of 3', g?.text === '3 of 3' && g.thumbs[2][1] === 'true' && !g.thumbs[0][1], JSON.stringify(g));
await act(`d.querySelector('.cdk-lightbox-play').click()`, 4200);
g = strip();
add('Play: 4 s later 1 of 3, named Pause', g?.text === '1 of 3' && g.play === 'Pause' && g.thumbs[0][1] === 'true', JSON.stringify(g));
const over = R(`(() => { const r = d.querySelector('.cdk-image-lightbox-padder img').getBoundingClientRect(), o = fr.getBoundingClientRect(); return [o.left + r.left + r.width / 2, o.top + r.top + r.height / 2]; })()`);
mouse(S, 'move', over[0] - 20, over[1]); await pause(30); mouse(S, 'move', over[0], over[1]); await pause(4500);
g = strip();
add('Play: a hover on the picture pauses it', g?.text === '1 of 3' && g.play === 'Play', JSON.stringify(g));
await act(`d.querySelector('.cdk-lightbox-play').click()`, 100);
browser(S, 'press', 'Escape'); await pause(300);
const shut = strip();
await act(`box.click()`, 4300);
g = strip();
add('Play: Escape closes it and no timer steps on', shut === null && g?.text === '1 of 3' && g.play === 'Play', JSON.stringify({ shut, g }));
browser(S, 'press', 'Escape'); await pause(300);
// A touch swipe left over the picture shows the next one and leaves the lightbox open; 20px does nothing.
const swipe = (x0, x1) => act(`const p = d.querySelector('.cdk-image-lightbox-padder img'), r = p.getBoundingClientRect(), y = r.top + r.height / 2, o = { bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientY: y }; p.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, clientX: ${x0} })); p.dispatchEvent(new W.PointerEvent('pointerup', { ...o, clientX: ${x1} }))`, 300);
await act(`box.click()`, 400);
lb = shown();
await swipe(300, 150);
const swiped = shown(), sw = count();
add('Touch swipe left shows the second picture', lb?.first && swiped?.second && sw?.text === '2 of 3', JSON.stringify({ lb, swiped, sw }));
await swipe(300, 280);
const still = shown();
add('A 20px swipe changes nothing', still?.second && still.src === swiped?.src, JSON.stringify(still));
browser(S, 'press', 'Escape'); await pause(300);
await act(`document.getElementById('preview').click()`, 400);

// The saved page: Back with a lightbox open closes it and keeps the visitor on the page; Escape
// goes back over the entry the lightbox added, so no lightbox marker is left in the history.
// While it is open the address names its picture (lightbox-link.js); Back returns to the address before.
evalJs(S, `(() => { localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true'; })()`);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
const H = (js) => evalJs(S, `(() => JSON.stringify(${js}))()`);
const start = H(`[location.href, history.length]`);
evalJs(S, `(() => { document.querySelector('.image-lightbox .fluid-image-container').click(); return 'true'; })()`); await pause(400);
const opened = H(`[!!document.querySelector('.cdk-image-lightbox'), !!history.state?.feLightbox, location.href]`);
evalJs(S, `(() => { history.back(); return 'true'; })()`); await pause(600);
const after = H(`[!!document.querySelector('.cdk-image-lightbox'), location.href, history.length]`);
add('Page: Back closes the lightbox and stays', opened[0] && opened[1] && opened[2] === `${start[0]}#image-${encodeURIComponent(bid)}` && !after[0] && after[1] === start[0] && after[2] >= start[1], JSON.stringify({ start, opened, after }));
evalJs(S, `(() => { document.querySelector('.image-lightbox .fluid-image-container').click(); return 'true'; })()`); await pause(400);
const again = H(`!!document.querySelector('.cdk-image-lightbox')`);
browser(S, 'press', 'Escape'); await pause(600);
const esc = H(`[!!document.querySelector('.cdk-image-lightbox'), !!history.state?.feLightbox, location.href]`);
add('Page: Escape leaves no lightbox entry', again && !esc[0] && !esc[1] && esc[2] === start[0], JSON.stringify({ again, esc }));

// Zoom (lightbox-zoom.js): a double-click on the centre zooms to 2x there and names the button Zoom out; a drag of
// 100px left moves the picture 100px left; 0 fits it again, and then Arrow Right steps to the next picture.
evalJs(S, `(() => { document.querySelector('.image-lightbox .fluid-image-container').click(); return 'true'; })()`); await pause(400);
const zoomNow = () => H(`(() => { const a = document.querySelector('.cdk-image-lightbox'); if (!a) return null; const p = a.querySelector('.cdk-image-lightbox-padder img'), t = getComputedStyle(p).transform, m = t === 'none' ? [1, 0, 0, 1, 0, 0] : t.slice(t.indexOf('(') + 1, -1).split(',').map(Number), r = p.getBoundingClientRect(); return { s: m[0], x: m[4], y: m[5], c: [r.left + r.width / 2, r.top + r.height / 2], zoom: a.querySelector('.cdk-lightbox-zoom')?.getAttribute('aria-label'), count: a.querySelector('.cdk-lightbox-count')?.textContent }; })()`);
browser(S, 'dblclick', '.cdk-image-lightbox-padder img'); await pause(400);
const z2 = zoomNow();
add('Page: a double-click zooms to 2x', Math.abs((z2?.s ?? 0) - 2) < 0.01 && Math.abs(z2.x) <= 1 && z2.zoom === 'Zoom out', JSON.stringify(z2));
if (z2) drag(S, z2.c, [z2.c[0] - 100, z2.c[1]]);
await pause(400);
const zd = zoomNow();
add('Page: a drag of 100px left moves it 100px', zd && z2 && Math.abs(zd.x - z2.x + 100) <= 1 && Math.abs(zd.s - 2) < 0.01 && !!zd.count, JSON.stringify(zd));
browser(S, 'press', '0'); await pause(300);
const z0 = zoomNow();
add('Page: 0 fits it again', z0?.s === 1 && z0.x === 0 && z0.y === 0 && z0.zoom === 'Zoom in', JSON.stringify(z0));
browser(S, 'press', 'ArrowRight'); await pause(300);
const zn = zoomNow();
add('Page: fitted, Arrow Right steps to 2 of', /^2 of \d+$/.test(zn?.count || ''), JSON.stringify(zn));
browser(S, 'press', 'Escape'); await pause(600);

// The morph (lightbox-morph.js): a 200px picture at the page's top-left grows into the lightbox, so 100ms after the
// press its lightbox picture is transformed and smaller than at rest, and by 400ms it is at rest; with less motion
// asked for it is at rest at once. Escape still leaves the focus on the picture.
const MORPH = (calmNow) => `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); ${calmNow === 'stub' ? `const mm = matchMedia; matchMedia = (q) => (/reduced-motion: reduce/.test(q) ? { matches: true, media: q } : mm.call(window, q));` : ''} scrollTo(0, 0); const c = document.querySelector('.image-lightbox .fluid-image-container'); c.style.cssText += ';position: fixed; left: 0; top: 0; width: 200px; height: 200px; z-index: 1;'; await sleep(100); c.click(); const p = document.querySelector('.cdk-image-lightbox-padder img'), at = () => [getComputedStyle(p).transform, p.getBoundingClientRect().width, p.getBoundingClientRect().height]; await sleep(0); const now = at(); await sleep(100); const t1 = at(); await sleep(300); const t4 = at(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(400); const out = { now, t1, t4, gone: !document.querySelector('.cdk-image-lightbox'), focus: document.activeElement === c }; ${calmNow === 'stub' ? 'matchMedia = mm;' : ''} c.style.position = c.style.left = c.style.top = c.style.width = c.style.height = c.style.zIndex = ''; return JSON.stringify(out); })()`;
const mo = evalJs(S, MORPH());
add('Page: at 100ms the picture is still growing', mo?.t1[0] !== 'none' && mo.t1[1] < mo.t4[1] && mo.t1[2] < mo.t4[2], JSON.stringify(mo));
add('Page: at 400ms the picture is at rest', mo?.t4[0] === 'none', JSON.stringify(mo));
add('Page: Escape after the morph leaves focus on the picture', mo?.gone && mo.focus, JSON.stringify(mo));
const calmMo = String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-reduced-motion', value: 'reduce' }], js: MORPH() })) : evalJs(S, MORPH('stub'));
add('Page: less motion opens it at rest at once', calmMo?.now[0] === 'none' && calmMo.gone && calmMo.focus, JSON.stringify(calmMo));

// The caption (lightbox-caption.js): two Lightbox pictures with alts 'Harbour at dawn' and ''. The first shows its alt under
// it, the second none; CC hides it (aria-pressed false), and after a reload the open lightbox keeps it hidden.
evalJs(S, `(() => { const m = JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})), s = m.sections.find((x) => x.id === '${sid}'); s.blocks = s.blocks.filter((b) => b.id !== '${bid}lb3'); s.blocks.find((b) => b.id === '${bid}').alt = 'Harbour at dawn'; s.blocks.find((b) => b.id === '${bid2}').alt = ''; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(m)); localStorage.removeItem('fe-lightbox-captions'); return 'true'; })()`);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
const capNow = () => H(`(() => { const a = document.querySelector('.cdk-image-lightbox'); if (!a) return null; const c = a.querySelector('.fe-lightbox-caption'), r = c?.getBoundingClientRect(), p = a.querySelector('.cdk-image-lightbox-padder img').getBoundingClientRect(); return { text: c && !c.hidden && r.height > 0 ? c.textContent : '', under: !!c && (c.hidden || r.top >= p.bottom - 1), hidden: c?.getAttribute('aria-hidden'), cc: a.querySelector('.fe-lightbox-cc')?.getAttribute('aria-pressed'), count: a.querySelector('.cdk-lightbox-count')?.textContent }; })()`);
evalJs(S, `(() => { document.querySelector('.image-lightbox .fluid-image-container').click(); return 'true'; })()`); await pause(500);
let cap = capNow();
add('Page: the caption reads the alt, under it', cap?.text === 'Harbour at dawn' && cap.under && cap.hidden === 'true' && cap.cc === 'true' && cap.count === '1 of 2', JSON.stringify(cap));
browser(S, 'press', 'ArrowRight'); await pause(300);
cap = capNow();
add('Page: a picture without alt has no caption', cap?.text === '' && cap.count === '2 of 2', JSON.stringify(cap));
browser(S, 'press', 'ArrowLeft'); await pause(300);
const capBack = capNow();
evalJs(S, `(() => { document.querySelector('.cdk-image-lightbox .fe-lightbox-cc').click(); return 'true'; })()`); await pause(300);
cap = capNow();
add('Page: CC hides the caption', capBack?.text === 'Harbour at dawn' && cap?.text === '' && cap.cc === 'false' && cap.count === '1 of 2', JSON.stringify({ capBack, cap }));
browser(S, 'press', 'Escape'); await pause(600);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
evalJs(S, `(() => { document.querySelector('.image-lightbox .fluid-image-container').click(); return 'true'; })()`); await pause(500);
cap = capNow();
add('Page: after a reload captions stay hidden', cap?.text === '' && cap.cc === 'false' && cap.count === '1 of 2', JSON.stringify(cap));
evalJs(S, `(() => { document.querySelector('.cdk-image-lightbox .fe-lightbox-cc').click(); return 'true'; })()`); await pause(300);
cap = capNow();
add('Page: CC shows it again', cap?.text === 'Harbour at dawn' && cap.cc === 'true', JSON.stringify(cap));
browser(S, 'press', 'Escape'); await pause(600);

// A picture's own address (lightbox-link.js), with the two Lightbox pictures above: a press on the second writes
// #image-<block> with no history entry beyond the lightbox's own, and Escape clears it. Loading the page at that address
// opens the lightbox on that picture, '2 of 2', with the focus inside; a hashchange to the first shows it; and Share,
// with no share sheet, puts the address on the clipboard and reads 'Link copied'.
const HASH2 = `#image-${encodeURIComponent(bid2)}`;
// An address of its own: a goto to the address already shown replaces its entry and keeps the forward one the last
// lightbox's close went back over, so the lightbox's new entry would take that one's place and the length not grow.
goto(S, `${BASE}/page.html?saved&address`); await pause(1500);
const pressed = evalJs(S, `(async () => { const before = history.length; document.getElementById('block-${bid2}').querySelector('.fluid-image-container').click(); await new Promise((r) => setTimeout(r, 400)); return JSON.stringify({ hash: location.hash, before, len: history.length, open: !!document.querySelector('.cdk-image-lightbox') }); })()`);
add('Page: a press writes the picture\'s address, no new entry', pressed?.open && pressed.hash === HASH2 && pressed.len === pressed.before + 1, JSON.stringify(pressed));
browser(S, 'press', 'Escape'); await pause(600);
const unhashed = H(`[location.hash, !!document.querySelector('.cdk-image-lightbox')]`);
add('Page: Escape clears the address', unhashed?.[0] === '' && !unhashed[1], JSON.stringify(unhashed));
goto(S, `${BASE}/page.html?saved&shared${HASH2}`); await pause(1500);
const landed = H(`(() => { const a = document.querySelector('.cdk-image-lightbox'); if (!a) return null; return { second: a.querySelector('.cdk-image-lightbox-padder img').src === document.getElementById('block-${bid2}').querySelector('img').src, count: a.querySelector('.cdk-lightbox-count')?.textContent, focus: a.contains(document.activeElement), hash: location.hash }; })()`);
add('Page: opened at #image-<block>, the lightbox shows it', landed?.second && landed.count === '2 of 2' && landed.focus && landed.hash === HASH2, JSON.stringify(landed));
evalJs(S, `(() => { location.hash = '#image-${encodeURIComponent(bid)}'; return 'true'; })()`); await pause(800);
const switched = H(`[document.querySelector('.cdk-image-lightbox .cdk-lightbox-count')?.textContent, location.hash]`);
add('Page: a hashchange to another picture shows it', switched?.[0] === '1 of 2' && switched[1] === `#image-${encodeURIComponent(bid)}`, JSON.stringify(switched));
const shared = evalJs(S, `(async () => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__copied = t; return Promise.resolve(); } }, configurable: true }); document.querySelector('.cdk-lightbox-next').click(); await new Promise((r) => setTimeout(r, 200)); document.querySelector('.cdk-image-lightbox .fe-lightbox-share').click(); await new Promise((r) => setTimeout(r, 200)); return JSON.stringify({ copied: window.__copied || '', note: document.querySelector('.cdk-image-lightbox .fe-lightbox-share-note')?.textContent, open: !!document.querySelector('.cdk-image-lightbox') }); })()`);
add('Page: Share copies the address, Link copied', shared?.open && shared.copied.endsWith(HASH2) && shared.copied.includes('/page.html?') && shared.note === 'Link copied', JSON.stringify(shared));
browser(S, 'press', 'Escape'); await pause(600);

// Only pictures drawn now: three Lightbox pictures with the second hidden on mobile. At 390px wide the first reads
// '1 of 2', Next shows the third and the strip has 2 thumbnails; at 1280px wide the same page reads '1 of 3'.
evalJs(S, `(() => { const m = JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})), s = m.sections.find((x) => x.id === '${sid}'), a = s.blocks.find((b) => b.id === '${bid}'); s.blocks = s.blocks.filter((b) => b.id !== '${bid}lb3'); const c = document.createElement('canvas'); c.width = 30; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#26d'; g.fillRect(0, 0, 30, 40); s.blocks.push({ ...JSON.parse(JSON.stringify(a)), id: '${bid}lb3', alt: 'Third room', src: c.toDataURL('image/png') }); s.blocks.find((b) => b.id === '${bid2}').layout.mobile.hidden = true; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(m)); return 'true'; })()`);
const drawnNow = () => H(`(() => { const a = document.querySelector('.cdk-image-lightbox'); if (!a) return null; const third = document.getElementById('block-${bid}lb3')?.querySelector('img'); return { count: a.querySelector('.cdk-lightbox-count')?.textContent, third: !!third && a.querySelector('.cdk-image-lightbox-padder img').src === third.src, thumbs: a.querySelectorAll('.cdk-lightbox-strip .cdk-lightbox-thumb').length }; })()`);
viewport(S, 390, 844);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
evalJs(S, `(() => { document.getElementById('block-${bid}').querySelector('.fluid-image-container').click(); return 'true'; })()`); await pause(500);
const phone1 = drawnNow();
browser(S, 'press', 'ArrowRight'); await pause(300);
const phone2 = drawnNow();
add('Phone: a picture hidden on mobile is not counted', phone1?.count === '1 of 2' && phone1.thumbs === 2, JSON.stringify(phone1));
add('Phone: Next skips it to the third picture', phone2?.count === '2 of 2' && phone2.third, JSON.stringify(phone2));
browser(S, 'press', 'Escape'); await pause(600);
viewport(S, 1280, 900);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
evalJs(S, `(() => { document.getElementById('block-${bid}').querySelector('.fluid-image-container').click(); return 'true'; })()`); await pause(500);
const desk = drawnNow();
add('Desktop: the same page counts all three', desk?.count === '1 of 3' && desk.thumbs === 3, JSON.stringify(desk));
browser(S, 'press', 'Escape'); await pause(600);
viewport(S, 1600, 1000);

// zoom lens (image-magnify.js): lensAt puts the picture's middle at the lens's middle; in Preview the pointer over a
// Zoom Lens 2x picture shows a .fe-lens of twice the drawn picture centred on it, away hides it; a linked one has none.
const mid = lensAt({ left: 0, top: 0, width: 400, height: 300 }, 200, 150, 2);
add('zoom lens: lensAt keeps the middle', mid.width === 800 && mid.height === 600 && mid.x === -400 && mid.y === -300, JSON.stringify(mid));
const lensSetup = async (href) => {
  goto(S, `${BASE}/index.html`); await pause(1600);
  evalJs(S, `(() => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections.find((x) => x.id === '${sid}'); s.blocks = s.blocks.filter((b) => b.id === '${bid}'); const a = s.blocks[0]; const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#2d6'; g.fillRect(0, 0, 200, 300); g.fillStyle = '#d62'; g.fillRect(200, 0, 200, 300); Object.assign(a, { src: c.toDataURL('image/png'), lens: true, mode: 'fill' }); delete a.lightbox; delete a.lightboxTheme; delete a.focal; delete a.href; ${href ? `a.href = '${href}';` : ''} fe.load(next); return 'true'; })()`);
  await pause(500);
  await act(`document.getElementById('preview').click()`, 500);
  await act(`blk.scrollIntoView({ block: 'center', behavior: 'instant' })`, 300);
  return R(`(() => { const r = box.getBoundingClientRect(), f = fr.getBoundingClientRect(); return [f.left + r.left + r.width / 2, f.top + r.top + r.height / 2, f.left + 4, f.top + 4, box.dataset.lens || null]; })()`);
};
const lensNow = () => R(`(() => { const l = d.querySelector('.fe-lens'), i = blk.querySelector('img').getBoundingClientRect(), f = fr.getBoundingClientRect(), k = Math.max(i.width / 400, i.height / 300); if (!l) return { on: false }; const r = l.getBoundingClientRect(); return { on: l.classList.contains('is-on'), size: l.style.backgroundSize, pos: l.style.backgroundPosition.split(' ').map(parseFloat), want: [400 * k * 2, 300 * k * 2], mid: [f.left + r.left + r.width / 2, f.top + r.top + r.height / 2], w: r.width }; })()`);
let at = await lensSetup('');
mouse(S, 'move', at[0] - 20, at[1]); await pause(60); mouse(S, 'move', at[0], at[1]); await pause(300);
let ln = lensNow();
const sized = ln.on && /^[\d.]+px [\d.]+px$/.test(String(ln.size)) && near(String(ln.size).split(' ').map(parseFloat), ln.want, 0.001) && near(ln.mid, [at[0], at[1]], 1) && ln.w === 180; // the style writes 512.531px for 512.53125
add('zoom lens: 2x in Preview, twice the picture under the pointer', at[4] === '2' && sized && near(ln.pos, [88 - ln.want[0] / 2, 88 - ln.want[1] / 2], 1), JSON.stringify({ at, ln }));
mouse(S, 'move', at[2], at[3]); await pause(300);
ln = lensNow();
add('zoom lens: pointer away hides it', ln.on === false, JSON.stringify(ln));
await act(`document.getElementById('preview').click()`, 400);
mouse(S, 'move', at[0], at[1]); await pause(300);
add('zoom lens: the canvas shows no lens', lensNow().on === false, JSON.stringify(lensNow()));
at = await lensSetup('https://example.com/');
mouse(S, 'move', at[0] - 20, at[1]); await pause(60); mouse(S, 'move', at[0], at[1]); await pause(300);
ln = lensNow();
add('zoom lens: a linked image shows no lens', at[4] === null && ln.on === false, JSON.stringify({ at, ln }));
await act(`document.getElementById('preview').click()`, 400);

// hotspots (image-hotspots.js): pointOnPicture follows a cover crop; one hotspot at 25%, 50% titled 'Lamp' is a button named
// 'Lamp' at 25% across and 50% down the picture on the published page; in Preview a press opens its card with 'Lamp',
// Escape closes it and gives the focus back to the button; the canvas draws the point and opens nothing.
const pp = pointOnPicture([0.5, 0.5], { bw: 300, bh: 300, pw: 400, ph: 300, fit: 'cover' }, 0.25, 0.5);
add('hotspots: pointOnPicture through a cover crop', pp.left === 50 && pp.top === 150 && pp.shown, JSON.stringify(pp));
goto(S, `${BASE}/index.html`); await pause(1600);
evalJs(S, `(() => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections.find((x) => x.id === '${sid}'); s.blocks = s.blocks.filter((b) => b.id === '${bid}'); const a = s.blocks[0]; const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#2d6'; g.fillRect(0, 0, 400, 300); Object.assign(a, { src: c.toDataURL('image/png'), mode: 'fit', aspect: 400 / 300, hotspots: [{ x: 0.25, y: 0.5, title: 'Lamp', text: 'A brass lamp' }] }); for (const k of ['lightbox', 'lightboxTheme', 'focal', 'href', 'lens', 'effect']) delete a[k]; fe.load(next); return 'true'; })()`);
await pause(600);
const hotOnPic = (js) => evalJs(S, `(() => { ${js} const b = root.querySelector('button.fe-hot'), i = root.querySelector('img'); if (!b || !i) return JSON.stringify(null); const r = b.getBoundingClientRect(), p = i.getBoundingClientRect(); return JSON.stringify({ name: b.getAttribute('aria-label'), at: [r.left + r.width / 2, r.top + r.height / 2], want: [p.left + p.width * 0.25, p.top + p.height * 0.5] }); })()`);
const onCanvas = hotOnPic(`const root = document.getElementById('site-frame').contentDocument.getElementById('block-${bid}');`);
add('hotspots: the canvas draws the point', onCanvas?.name === 'Lamp' && near(onCanvas.at, onCanvas.want, 2), JSON.stringify(onCanvas));
await act(`blk.scrollIntoView({ block: 'center', behavior: 'instant' })`, 300);
const pinAt = () => R(`(() => { const r = blk.querySelector('button.fe-hot').getBoundingClientRect(), f = fr.getBoundingClientRect(); return [f.left + r.left + r.width / 2, f.top + r.top + r.height / 2]; })()`);
const hotCard = () => R(`(() => { const p = blk.querySelector('button.fe-hot'), c = blk.querySelector('.fe-hot-card'); return { open: !!c && !c.hidden, text: c?.textContent || '', expanded: p?.getAttribute('aria-expanded'), focused: d.activeElement === p, preview: document.body.classList.contains('is-preview') }; })()`);
let hp = pinAt();
mouse(S, 'move', hp[0], hp[1]); await pause(30); mouse(S, 'down', hp[0], hp[1], { buttons: 1 }); await pause(30); mouse(S, 'up', hp[0], hp[1]); await pause(300);
add('hotspots: the canvas opens no card', hotCard().open === false, JSON.stringify(hotCard()));
await act(`document.getElementById('preview').click()`, 500);
await act(`blk.scrollIntoView({ block: 'center', behavior: 'instant' })`, 300);
hp = pinAt();
mouse(S, 'move', hp[0], hp[1]); await pause(30); mouse(S, 'down', hp[0], hp[1], { buttons: 1 }); await pause(30); mouse(S, 'up', hp[0], hp[1]); await pause(300);
const hotOpen = hotCard();
add('hotspots: in Preview a press opens the card', hotOpen.open && hotOpen.text.includes('Lamp') && hotOpen.expanded === 'true', JSON.stringify(hotOpen));
browser(S, 'press', 'Escape'); await pause(300);
const hotShut = hotCard();
add('hotspots: Escape closes it, the focus on the button', !hotShut.open && hotShut.expanded === 'false' && hotShut.focused && hotShut.preview, JSON.stringify(hotShut));
await act(`document.getElementById('preview').click()`, 400);
evalJs(S, `(() => { localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true'; })()`);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
const onPage = hotOnPic(`const root = document.getElementById('block-${bid}');`);
add('hotspots: published, a button named Lamp at 25%, 50%', onPage?.name === 'Lamp' && near(onPage.at, onPage.want, 2), JSON.stringify(onPage));

// compare (image-compare.js): an Image block with Compare on and a second picture holds two imgs and a slider named
// 'Before and after' at 50 on the canvas and the published page; in Preview a press on the handle and ArrowRight 10 times
// set it to 60 with the After picture cut at 60%, and End to 100.
add('compare: splitAt across a box', splitAt({ left: 100, width: 200 }, 220) === 60 && splitAt({ left: 0, width: 200 }, 900) === 100, '');
goto(S, `${BASE}/index.html`); await pause(1600);
evalJs(S, `(() => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections.find((x) => x.id === '${sid}'); s.blocks = s.blocks.filter((b) => b.id === '${bid}'); const a = s.blocks[0]; const pic = (ink) => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = ink; g.fillRect(0, 0, 400, 300); return c.toDataURL('image/png'); }; Object.assign(a, { src: pic('#2d6'), mode: 'fill', aspect: 400 / 300, compare: true, compareSrc: pic('#d26'), compareAlt: 'Later' }); for (const k of ['lightbox', 'lightboxTheme', 'focal', 'href', 'lens', 'effect', 'hotspots']) delete a[k]; fe.load(next); return 'true'; })()`);
await pause(600);
const cmpNow = (js) => evalJs(S, `(() => { ${js} const h = root?.querySelector('.fe-compare-handle'), after = root?.querySelector('img.fe-compare-after'); return JSON.stringify({ imgs: root?.querySelectorAll('img').length, role: h?.getAttribute('role'), name: h?.getAttribute('aria-label'), now: h?.getAttribute('aria-valuenow'), clip: after ? getComputedStyle(after).clipPath : null, focused: !!h && h.ownerDocument.activeElement === h }); })()`);
const inFrame = `const root = document.getElementById('site-frame').contentDocument.getElementById('block-${bid}');`;
const cmpCanvas = cmpNow(inFrame);
add('compare: the canvas draws two pictures and the handle at the middle', cmpCanvas.imgs === 2 && cmpCanvas.role === 'slider' && cmpCanvas.now === '50', JSON.stringify(cmpCanvas));
await act(`document.getElementById('preview').click()`, 500);
await act(`blk.scrollIntoView({ block: 'center', behavior: 'instant' })`, 1600); // the first swing (compare-hint.js) home again
const hd = R(`(() => { const r = blk.querySelector('.fe-compare-handle').getBoundingClientRect(), f = fr.getBoundingClientRect(); return [f.left + r.left + r.width / 2, f.top + r.top + r.height / 2]; })()`);
mouse(S, 'move', hd[0], hd[1]); await pause(30); mouse(S, 'down', hd[0], hd[1], { buttons: 1 }); await pause(30); mouse(S, 'up', hd[0], hd[1]); await pause(200);
for (let k = 0; k < 10; k++) { browser(S, 'press', 'ArrowRight'); await pause(40); }
await pause(200);
const cmp60 = cmpNow(inFrame);
add('compare: in Preview ArrowRight 10 times -> 60, After cut at 60%', cmp60.focused && cmp60.now === '60' && /60%/.test(cmp60.clip || ''), JSON.stringify(cmp60));
browser(S, 'press', 'End'); await pause(200);
const cmpEnd = cmpNow(inFrame);
add('compare: End -> 100', cmpEnd.now === '100' && /100%/.test(cmpEnd.clip || ''), JSON.stringify(cmpEnd));
await act(`document.getElementById('preview').click()`, 400);
evalJs(S, `(() => { localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true'; })()`);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
const cmpPage = cmpNow(`const root = document.getElementById('block-${bid}');`);
add("compare: published, two imgs and a slider named 'Before and after' at 50", cmpPage.imgs === 2 && cmpPage.role === 'slider' && cmpPage.name === 'Before and after' && cmpPage.now === '50', JSON.stringify(cmpPage));

// poster layout (image-layout-poster.js): Design's Layout row sets Poster, one undo step. An Image block with Layout Poster,
// Title 'Spring' and Button 'Shop' linked to /shop holds the img and over it an h2 'Spring' and an a[href='/shop'] 'Shop',
// on the canvas and the published page; Site Styles' Poster Text Alignment Center centres the title; Inline draws no title.
goto(S, `${BASE}/index.html`); await pause(1600);
const posterLoad = (extra) => evalJs(S, `(() => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections.find((x) => x.id === '${sid}'); s.blocks = s.blocks.filter((b) => b.id === '${bid}'); const a = s.blocks[0]; const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#2d6'; g.fillRect(0, 0, 400, 300); Object.assign(a, { src: c.toDataURL('image/png'), mode: 'fill', aspect: 400 / 300 }); for (const k of ['lightbox', 'lightboxTheme', 'focal', 'href', 'lens', 'effect', 'hotspots', 'compare', 'compareSrc', 'compareAlt', 'imageLayout']) delete a[k]; ${extra} fe.load(next); return 'true'; })()`);
posterLoad(`Object.assign(a, { posterTitle: 'Spring', posterButton: 'Shop', posterHref: '/shop' });`);
await pause(600);
await act(`blk.scrollIntoView({ block: 'center', behavior: 'instant' })`, 300);
const pc = R(`(() => { const r = blk.getBoundingClientRect(), f = fr.getBoundingClientRect(); return [f.left + r.left + r.width / 2, f.top + r.top + r.height / 2]; })()`);
mouse(S, 'move', pc[0], pc[1]); await pause(30); mouse(S, 'down', pc[0], pc[1], { buttons: 1 }); await pause(30); mouse(S, 'up', pc[0], pc[1]); await pause(300);
await act(`document.querySelector('#block-toolbar [data-tb="edit"]')?.click()`, 300);
await tab('Design');
const depth0 = evalJs(S, `(() => JSON.stringify(fe.undoDepth))()`);
await act(`P.querySelector('[data-image-layout="poster"]').click()`, 300);
const laid = evalJs(S, `(() => JSON.stringify({ layout: ${M}.imageLayout || null, depth: fe.undoDepth }))()`);
add('poster layout: Layout Poster is one undo step', laid.layout === 'poster' && laid.depth === depth0 + 1, JSON.stringify([depth0, laid]));
await tab('Content');
const boxes = R(`['posterTitle', 'posterSubtitle', 'posterButton', 'posterHref'].map((k) => P.querySelector('input[data-content="' + k + '"]')?.value ?? null)`);
add('poster layout: Content has the Title, Subtitle, Button and link boxes', JSON.stringify(boxes) === JSON.stringify(['Spring', '', 'Shop', '/shop']), JSON.stringify(boxes));
const posterNow = (js) => evalJs(S, `(() => { ${js} const t = root?.querySelector('h2'), b = root?.querySelector("a[href='/shop']"); return JSON.stringify({ img: !!root?.querySelector('img'), title: t?.textContent ?? null, button: b?.textContent ?? null, align: t ? getComputedStyle(t).textAlign : null, over: t && root.querySelector('img') ? (() => { const r = t.getBoundingClientRect(), i = root.querySelector('img').getBoundingClientRect(); return r.top >= i.top && r.bottom <= i.bottom && r.left >= i.left && r.right <= i.right; })() : false }); })()`);
const posterCanvas = posterNow(inFrame);
add("poster layout: the canvas draws 'Spring' and 'Shop' over the picture", posterCanvas.img && posterCanvas.title === 'Spring' && posterCanvas.button === 'Shop' && posterCanvas.over, JSON.stringify(posterCanvas));
await undo();
add('poster layout: undo gives Inline back, no title', !evalJs(S, `(() => JSON.stringify(${M}.imageLayout || null))()`) && posterNow(inFrame).title === null, JSON.stringify(posterNow(inFrame)));
posterLoad(`a.imageLayout = 'poster'; Object.assign(a, { posterTitle: 'Spring', posterButton: 'Shop', posterHref: '/shop' }); next.siteStyles = { ...(next.siteStyles || {}), imageBlocks: { poster: { TextAlignment: 'Center' } } };`);
await pause(600);
evalJs(S, `(() => { localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true'; })()`);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
const posterPage = posterNow(`const root = document.getElementById('block-${bid}');`);
add("poster layout: published, img, h2 'Spring', a[href='/shop'] 'Shop', centred", posterPage.img && posterPage.title === 'Spring' && posterPage.button === 'Shop' && posterPage.over && posterPage.align === 'center', JSON.stringify(posterPage));
goto(S, `${BASE}/index.html`); await pause(1600);
posterLoad(`Object.assign(a, { posterTitle: 'Spring', posterButton: 'Shop', posterHref: '/shop' });`);
await pause(600);
evalJs(S, `(() => { localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true'; })()`);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
const inlinePage = posterNow(`const root = document.getElementById('block-${bid}');`);
add('poster layout: Inline, published, draws no title or button', inlinePage.img && inlinePage.title === null && inlinePage.button === null, JSON.stringify(inlinePage));

// The open Lightbox's buttons at 1440, 390 and 320: none overlaps, and Tab goes in the drawn order (scout 9, slice 5;
// scripts/lib/scout9-lightbox-rows.mjs).
await lightboxRows({ S, evalJs, goto, viewport, pause, browser, add, BASE });
writeFileSync(new URL('../parity/image-design-check.json', import.meta.url), `${JSON.stringify({ check: 'image Focal point, Corner, Overlay, Lightbox, Stretch', pass, total, results }, null, 1)}\n`);
console.log(`Image design: ${pass} of ${total} checks match`);
process.exit(total && pass === total ? 0 : 1);
