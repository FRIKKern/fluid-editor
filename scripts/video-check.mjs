// T7: a video through the real menu and a real file picked in the panel, nothing uploaded, then
// every setting against parity/findings/VIDEOPLAYER.json, with CAP-T7ORDER, CAP-T7THICK4, CAP-T7SCRUB3, CAP-T7CORNERS,
// CAP-T7CORNERS2 and CAP-T7RESET.json there too. The file is a short clip the page records itself.
// Writes parity/video-check.json. Usage: FLUID_SURFACE=cdp:<port> npm run video-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, mouse, drag, browser } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { KEY } from '../app/src/model-key.js';
import { renderSection } from '../app/src/render.js';
import { demoModel } from '../app/src/demo.js';
import { parseTime, formatTime } from '../app/src/video-trim.js';
import { loopRowHtml } from '../app/src/video-loop-menu.js';
import { keptVolume, volumeToKeep } from '../app/src/media-volume.js';
import { timeShown } from '../app/src/video-time-left.js';
import { vpTime } from '../app/src/video-seek.js';

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/VIDEOPLAYER.json', import.meta.url)));
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail) => { total++; if (ok) pass++; results.push({ what, ok }); console.log(`${what.padEnd(44)} ${ok ? 'match' : `DIFF ${detail ?? ''}`}`); };
const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;

ensureVisible(S);
viewport(S, 1600, 1400);
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1800);

// A new section's empty spot, then Add Block > Video, as a person would.
const spot = evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await new Promise((res) => setTimeout(res, 350)); const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('.page-section')[1]; sec.scrollIntoView(); await new Promise((res) => setTimeout(res, 200)); const r = sec.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 40, Math.max(o.top + r.top + 30, 120)]); })()`);
const sid = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].id))()`);
mouse(S, 'move', spot[0], spot[1]); await pause(350);
const id = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const had = new Set(fe.model.sections[1].blocks.map((x) => x.id)); document.querySelector('[data-sc="add-block"]').click(); await sleep(200); document.querySelector('button[data-add="Video"]').click(); await sleep(400); return JSON.stringify(fe.model.sections[1].blocks.find((x) => !had.has(x.id))?.id ?? null); })()`);
if (!id) { console.log('Add Block > Video did not make a block'); process.exit(1); }
const q = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'); const block = () => document.getElementById('site-frame').contentDocument.querySelector('.fe-block-${id}'); const model = () => fe.model.sections[1].blocks.find((b) => b.id === '${id}'); ${body} })()`);
const settle = (ms = 300) => pause(ms);
const select = async () => { q(`fe.select('${sid}', '${id}'); await sleep(150); return 'true';`); await settle(); };
const openPanel = async () => { await select(); q(`if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(150); document.querySelector('[data-btab="Content"]')?.click(); await sleep(100); return 'true';`); await settle(); };
const toolbar = () => q(`return JSON.stringify([...document.querySelectorAll('#block-toolbar [data-tb]')].map((x) => x.dataset.tb));`);
// The bar hides while the panel is open: a fresh select closes the panel.
const closed = async () => { q(`fe.load(JSON.parse(JSON.stringify(fe.model))); await sleep(300); fe.select('${sid}', '${id}'); await sleep(200); return 'true';`); await settle(); };
const fileBox = () => q(`return JSON.stringify(panel.querySelector('input[data-video-file]')?.accept ?? null);`);

await openPanel();
add('The empty block has an Add a Video box', q(`return JSON.stringify(!!panel.querySelector('button[data-video-act="add"][aria-label="Add a Video"]'));`));
add('The file picker takes the oracle\'s types', fileBox() === F.fileAccept, fileBox());
await closed();
const emptyBar = toolbar();
await openPanel();

// A real file through the panel's own input.
const added = q(`const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); const rec = new MediaRecorder(c.captureStream(20)); const parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#a33' : '#3a3'; g.fillRect(0, 0, 640, 360); await sleep(60); } await new Promise((res) => { rec.onstop = res; rec.stop(); });
  const file = new File(parts, 'my clip.webm', { type: 'video/webm' }); window.__clipBytes = file.size; const dt = new DataTransfer(); dt.items.add(file); const input = panel.querySelector('input[data-video-file]'); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); for (let i = 0; i < 40 && !model().video?.src; i++) await sleep(100); await sleep(200); return JSON.stringify(!!model().video?.src);`);
add('A picked file becomes the block\'s video', added);
const size = () => q(`const p = block().querySelector('.native-video-player'); const b = block().getBoundingClientRect(); const r = p.getBoundingClientRect(); return JSON.stringify({ block: [b.width, b.height], player: [r.left - b.left, r.top - b.top, r.width, r.height], area: model().layout.desktop.area, style: p.getAttribute('style'), settings: JSON.parse(block().querySelector('.sqs-native-video').dataset.configSettings), loading: block().querySelector('.sqs-native-video').dataset.configLoading });`);
add('The markup is the oracle\'s', q(`return JSON.stringify(!!block().querySelector('.sqs-block-content > div > .intrinsic > .embed-block-wrapper > .sqs-native-video[data-config-settings][data-config-loading] > .native-video-player.video-player[style*="aspect-ratio"] > video'));`));
add('The video does not hold up the page: it plays', q(`const v = block().querySelector('video'); for (let i = 0; i < 20 && v.readyState < 2; i++) await sleep(100); return JSON.stringify(v.readyState >= 2 && v.videoWidth === 640);`));
add('The name and length show in the panel', q(`return JSON.stringify(panel.querySelector('.bp-vid-name')?.textContent === 'my clip.webm' && /^Video · \\d+:\\d\\d · \\d+\\.\\d MB$/.test(panel.querySelector('.bp-vid-meta')?.textContent));`));

// Ours: the line under the name holds the clip's length as m:ss and its size in MB, both kept on the block.
const clipLine = q(`const v = model().video, t = panel.querySelector('.bp-vid-meta')?.textContent, mb = Math.max(0.1, Math.round(window.__clipBytes / 104857.6) / 10).toFixed(1); return JSON.stringify({ t, length: v.length, size: v.size, bytes: window.__clipBytes, ok: v.size === window.__clipBytes && /^\\d+:[0-5]\\d$/.test(v.length) && t === 'Video · ' + v.length + ' · ' + mb + ' MB' });`);
add('The panel line holds the length and the size', clipLine.ok, JSON.stringify(clipLine));

// The Content tab's rows, in order.
const order = q(`const at = (s) => { const e = panel.querySelector(s); return e ? e.getBoundingClientRect().top : -1; }; return JSON.stringify(['.bp-vid-prev', '.bp-vid-name', '.bp-vid-meta', '[data-video-act="add"]', '.bp-video-store', '[data-video="thumb"]', '[data-video="aspect"]', '[data-video="lazy"]', '.bp-help', '.bp-vtoggles', '.bp-vtoggles + .bp-help', '.bp-video-head', '[data-video="controls"]', '[data-content="description"]'].map(at));`);
add('Content rows in the oracle\'s order', order.every((v, i) => v >= 0 && (i === 0 || v >= order[i - 1])), order.join());
await closed();
add('Toolbar with a video', toolbar().filter((x) => F.toolbar.map((n) => n.split(' ')[0].toLowerCase()).includes(x)).join() === 'edit,align,pin,duplicate,remove', toolbar().join());
add('Toolbar without one has Align too (CAP-75VIDEO.json)', emptyBar.includes('align'), emptyBar.join());
await openPanel();

// Aspect ratio at the oracle's block: 929.5 wide at 6/6/20/22.
const setSelect = async (key, value) => { q(`const s = panel.querySelector('[data-video="${key}"]'); s.value = ${JSON.stringify(value)}; s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); return 'true';`); await settle(150); };
const labels = (key) => q(`return JSON.stringify([...panel.querySelector('[data-video="${key}"]').options].map((o) => o.textContent));`);
add('Aspect ratio lists', labels('aspect').join() === F.aspect.options.join(), labels('aspect').join());
q(`const before = JSON.parse(JSON.stringify(fe.model)); before.sections[1].blocks.find((b) => b.id === '${id}').layout.desktop.area = [6, 6, 20, 22]; fe.load(before); await sleep(300); return 'true';`);
await openPanel();
const heights = {};
for (const [label, want] of Object.entries(F.aspect.values)) {
  const opt = q(`const s = panel.querySelector('[data-video="aspect"]'); return JSON.stringify([...s.options].find((o) => o.textContent === ${JSON.stringify(label)}).value);`);
  await setSelect('aspect', opt);
  const got = size();
  heights[label] = [got.block[1], got.player[3]];
  add(`${label}: writes ${want.settings}`, got.settings.aspectRatio === want.settings, got.settings.aspectRatio);
  // Auto-detect writes this clip's own shape: 640 by 360 is the oracle's clip's too.
  add(`${label}: player ${want.player[3]} tall`, near(got.player[3], want.player[3]) && near(got.player[2], want.player[2]), got.player.join());
  add(`${label}: stays at the block's top`, near(got.player[1], 0, 0.1), got.player.join());
  add(`${label}: block never shorter than the player`, got.block[1] >= got.player[3] - 0.5, got.block.join());
}
await setSelect('aspect', '16/9');
// Keep the style the oracle writes for a ratio it names.
add('16:9 writes aspect-ratio:16/9;', size().style.replace(/\s/g, '') === 'aspect-ratio:16/9;', size().style);

// The rows, each ratio by a Code block's rule, and what is below goes along: three orders (CAP-T7ORDER.json, predictions first).
const ORDER = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T7ORDER.json', import.meta.url)));
const place = () => q(`const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; const v = s.blocks.find((b) => b.id === '${id}'); v.layout.desktop.area = [6, 6, 20, 22]; v.video = { ...v.video, aspect: '16/9' }; s.blocks = [v, { id: 'below-a', type: 'shape', layout: { desktop: { area: [20, 9, 21, 19], z: 1 }, mobile: { area: [14, 2, 15, 10], z: 1 } } }, { id: 'below-b', type: 'shape', layout: { desktop: { area: [22, 11, 24, 17], z: 1 }, mobile: { area: [16, 2, 18, 10], z: 1 } } }]; s.rows.desktop = 30; fe.load(next); await sleep(300); return 'true';`);
const areas = () => q(`return JSON.stringify(fe.model.sections[1].blocks.map((b) => b.layout.desktop.area.join('/')));`);
for (const [n, list] of [[1, ['9:16', '1:1', '4:3', '3:2', '16:9']], [2, ['1:1', '9:16', '16:9']], [3, ['3:2', '16:9', '1:1', '4:3']]]) {
  place(); await openPanel();
  for (const ratio of list) {
    await setSelect('aspect', ratio.replace(':', '/'));
    const r = ORDER.reads[`order ${n} ${ratio}`], want = [r.areas[1][0], r.areas[2][0], r.areas[3][0]], tall = r.inside[0].box[3], got = areas();
    add(`Order ${n}, ${ratio}: ${want[0]}, ${tall} tall`, got.join() === want.join() && near(size().block[1], tall, 0.6), `${got.join()}, ${size().block[1]}`);
  }
}
place(); await openPanel();

// Lazy Loading.
add('Lazy Loading lists', labels('lazy').join() === F.lazy.options.join(), labels('lazy').join());
for (const [label, want] of Object.entries(F.lazy.values)) {
  const opt = q(`const s = panel.querySelector('[data-video="lazy"]'); return JSON.stringify([...s.options].find((o) => o.textContent === ${JSON.stringify(label)}).value);`);
  await setSelect('lazy', opt);
  const got = size();
  add(`Lazy ${label}: ${want.settings}, attribute ${want.attribute}`, got.settings.loading === want.settings && got.loading === want.attribute, `${got.settings.loading} ${got.loading}`);
}

// The three buttons: the name says what a press will do.
F.toggles.writes.forEach((k, i) => {
  const name = () => q(`return JSON.stringify(panel.querySelector('[data-video-toggle="${k}"]').getAttribute('aria-label'));`);
  add(`${k} starts on, named ${F.toggles.on[i]}`, name() === F.toggles.on[i] && size().settings[k] === true, name());
  q(`panel.querySelector('[data-video-toggle="${k}"]').click(); await sleep(200); return 'true';`);
  add(`${k} off, named ${F.toggles.off[i]}`, name() === F.toggles.off[i] && size().settings[k] === false, name());
  q(`panel.querySelector('[data-video-toggle="${k}"]').click(); await sleep(200); return 'true';`);
});

// Player controls.
add('Player controls lists', labels('controls').join() === F.controls.options.join(), labels('controls').join());
const SHOWN = { play: '[data-vp="play"]', mute: '[data-vp="mute"]', volume: '[data-vp="volume"]', settings: '[aria-label="Settings"]', fullscreen: '[data-vp="fullscreen"]', seek: '[data-vp="seek"]' };
for (const [label, want] of Object.entries(F.controls.values)) {
  const opt = q(`const s = panel.querySelector('[data-video="controls"]'); return JSON.stringify([...s.options].find((o) => o.textContent === ${JSON.stringify(label)}).value);`);
  await setSelect('controls', opt);
  const shown = q(`const m = ${JSON.stringify(SHOWN)}; return JSON.stringify(Object.keys(m).filter((k) => block().querySelector(m[k])));`);
  add(`Controls ${label}: ${want.shown.join(' ') || 'nothing'}`, size().settings.controls === want.settings && shown.join() === Object.keys(SHOWN).filter((k) => want.shown.includes(k)).join(), shown.join());
}
await setSelect('controls', 'minimal');

// Custom thumbnail.
const thumb = (on) => q(`const c = panel.querySelector('[data-video="thumb"]'); c.checked = ${on}; c.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); return JSON.stringify(!!panel.querySelector('[aria-label="Add an Image"]'));`);
const before = size().player;
add('Thumbnail on adds the box', thumb(true) === true);
add('The player does not change', size().player.join() === before.join(), size().player.join());
add('Off takes it away', thumb(false) === false);
// Ours only: the oracle's picture needs an upload (0005). A picture picked here becomes the poster.
thumb(true);
// A thumbnail over 20 MB is refused, as its box says: the note says so and the video takes no poster.
const bigThumb = q(`const input = panel.querySelector('input[data-video-thumb-file]'); if (!input) return JSON.stringify(null); const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(21 * 1024 * 1024)], 'big.png', { type: 'image/png' })); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); await sleep(500); return JSON.stringify({ note: (document.querySelector('#panel pre.log')?.textContent || '').split('\\n')[0], poster: model().video?.thumbSrc || null });`);
add('A 21 MB thumbnail is refused with its note', bigThumb?.note === 'That picture is over 20 MB' && !bigThumb.poster, JSON.stringify(bigThumb));
add('A picked picture becomes the poster', q(`const c = document.createElement('canvas'); c.width = 16; c.height = 9; const blob = await new Promise((res) => c.toBlob(res)); const dt = new DataTransfer(); dt.items.add(new File([blob], 't.png', { type: 'image/png' })); const input = panel.querySelector('input[data-video-thumb-file]'); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); for (let i = 0; i < 30 && !model().video.thumbSrc; i++) await sleep(100); await sleep(200); return JSON.stringify(!!block().querySelector('video').getAttribute('poster') && !!panel.querySelector('.bp-pic-img'));`));
thumb(false);
// Pick a frame (video-frame.js; ours, not read on the oracle): Back changes nothing; a frame scrubbed to 0:01 (the clip's
// end when it is shorter) becomes the thumbnail as a JPEG at the clip's own size, and one undo takes it away.
thumb(true);
const openFrame = `panel.querySelector('[data-video-act="frame"]').click(); for (let i = 0; i < 40 && panel.querySelector('[data-frame-act="use"]')?.disabled !== false; i++) await sleep(100);`;
const frameBack = q(`const was = JSON.stringify(model().video); ${openFrame} const opened = !!panel.querySelector('.bp-frame video'); panel.querySelector('[data-frame-act="back"]').click(); await sleep(200); return JSON.stringify({ opened, same: JSON.stringify(model().video) === was, gone: !panel.querySelector('.bp-frame') });`) || {};
add('Pick a frame, then Back: nothing changes', frameBack.opened && frameBack.same && frameBack.gone, JSON.stringify(frameBack));
const framePick = q(`${openFrame} const v = panel.querySelector('.bp-frame video'), s = panel.querySelector('.bp-frame-scrub'); s.value = '1'; s.dispatchEvent(new Event('input', { bubbles: true })); await sleep(400); const time = panel.querySelector('.bp-frame-time').textContent, clip = [v.videoWidth, v.videoHeight];
  panel.querySelector('[data-frame-act="use"]').click(); for (let i = 0; i < 30 && !model().video.thumbSrc; i++) await sleep(100); await sleep(200);
  const src = model().video.thumbSrc || ''; const img = new Image(); img.src = src; await img.decode().catch(() => {});
  const out = { time, clip, jpeg: src.startsWith('data:image/jpeg'), size: [img.naturalWidth, img.naturalHeight], panelPic: !!panel.querySelector('.bp-pic-img'), poster: !!block().querySelector('video')?.getAttribute('poster') };
  fe.undo(); await sleep(300); out.undone = !model().video?.thumbSrc; out.stillOn = model().video?.thumb === true; return JSON.stringify(out);`) || {};
add('Use this frame: a JPEG at the clip\'s size', framePick.jpeg && framePick.clip?.[0] > 0 && framePick.size?.join() === framePick.clip.join() && framePick.panelPic && framePick.poster && /^0:0\d \/ 0:0\d$/.test(framePick.time), JSON.stringify(framePick));
add('One undo takes the frame away', framePick.undone && framePick.stillOn, JSON.stringify(framePick));
thumb(false);

// Corner on the player, one undo step for a change.
q(`document.querySelector('[data-btab="Design"]').click(); await sleep(150); const c = panel.querySelector('input[data-stack-field="corner"]'); c.value = 20; c.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); return 'true';`);
const corner = q(`const i = block().querySelector('.intrinsic'); const s = getComputedStyle(i); const rad = (x) => getComputedStyle(x).borderTopLeftRadius; return JSON.stringify({ cls: i.classList.contains('sqs-border-radius-enabled'), radius: s.borderTopLeftRadius, overflow: s.overflow, block: rad(block().querySelector('.sqs-block')), content: rad(block().querySelector('.sqs-block-content')) });`);
add('Corner 20 clips the player', corner.cls && corner.radius === '20px' && corner.overflow === 'hidden', JSON.stringify(corner));
add('Corner 20 on the block and its content too', corner.block === '20px' && corner.content === '20px', JSON.stringify(corner));
q(`document.querySelector('[data-btab="Content"]').click(); await sleep(150); return 'true';`);

// Align Vertically, from the toolbar: the block's value changes, the player stays at the top.
await closed();
for (const [i, name] of F.alignVertically.items.entries()) {
  const value = ['flex-start', 'center', 'flex-end'][i];
  const got = q(`if (!document.querySelector('#block-toolbar [data-tb^="valign:"]')) document.querySelector('#block-toolbar [data-tb="align"]').click(); await sleep(150); const item = document.querySelector('#block-toolbar [data-tb="valign:${value}"]'); if (!item) return JSON.stringify(null); item.click(); await sleep(250); return JSON.stringify(getComputedStyle(block().querySelector('.sqs-block')).justifyContent);`);
  add(`${name} writes on the block, player at top`, got === value && near(size().player[1], 0, 0.1), `${got} ${size().player.join()}`);
}

// In the editor a click on the player selects the block: its buttons take no click.
add('The buttons take no click in the editor', q(`return JSON.stringify(getComputedStyle(block().querySelector('.vp-play')).pointerEvents === 'none');`));

// On the published page the buttons work. An iframe, so the file stays alive with this tab.
// Its copy is started by hand (Autoplay off): since 4df5ed9b an autoplaying video below the view is held paused until
// it comes into view, which is what the Autoplay rows below read; these read the controls.
await openPanel();
await setSelect('controls', 'full');
const live = q(`{ const m = JSON.parse(JSON.stringify(fe.model)), vb = m.sections[1].blocks.find((x) => x.id === '${id}'); vb.video = { ...vb.video, autoPlay: false }; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(m)); } const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; }); for (let i = 0; i < 40 && !fr.contentDocument.querySelector('.native-video-player video'); i++) await sleep(100); const d = fr.contentDocument, v = d.querySelector('.native-video-player video'); if (!v) { fr.remove(); return JSON.stringify(null); } for (let i = 0; i < 20 && v.readyState < 2; i++) await sleep(100); const out = { hover: getComputedStyle(d.querySelector('.vp-play')).pointerEvents !== 'none', placeholder: !!d.querySelector('.sqs-block-video-placeholder--empty') }; v.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(300); const was = v.paused; d.querySelector('[data-vp="play"]').click(); await sleep(150); out.play = v.paused !== was; const m = v.muted; d.querySelector('[data-vp="mute"]').click(); out.mute = v.muted !== m; const vol = d.querySelector('[data-vp="volume"]'); vol.value = 0.25; vol.dispatchEvent(new Event('input', { bubbles: true })); out.volume = v.volume === 0.25; fr.remove(); return JSON.stringify(out);`);
add('Published: the player shows, no placeholder', live && live.hover && !live.placeholder, JSON.stringify(live));
add('Published: Play pauses and plays', live?.play, JSON.stringify(live));
add('Published: Mute and Volume work', live?.mute && live?.volume, JSON.stringify(live));
// The visitor's volume is kept in this browser for the next visit (app/src/media-volume.js; ours, inferred): Volume set
// to 0.4 on the published page, then the page opened again, the video starts at 0.4. The kept setting is forgotten after.
const keptVol = q(`const VK = 'fluid-editor:media-volume'; localStorage.removeItem(VK); const open = async () => { const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; }); for (let i = 0; i < 40 && !fr.contentDocument.querySelector('.native-video-player video'); i++) await sleep(100); return fr; }; let fr = await open(); const vol = fr.contentDocument.querySelector('[data-vp="volume"]'); if (!vol) { fr.remove(); return JSON.stringify(null); } vol.value = 0.4; vol.dispatchEvent(new Event('input', { bubbles: true })); await sleep(400); const kept = localStorage.getItem(VK); fr.remove(); fr = await open(); await sleep(300); const v = fr.contentDocument.querySelector('.native-video-player video'), out = { kept, volume: v ? v.volume : null, muted: v ? v.muted : null }; fr.remove(); localStorage.removeItem(VK); return JSON.stringify(out);`);
add('Published: Volume 0.4 is kept after a reload', keptVol?.volume === 0.4, JSON.stringify(keptVol));
// A press on the published time label turns it to the time left, '-0:01', kept in this browser for the next video and
// visit (app/src/video-time-left.js; ours, inferred). The kept choice is forgotten after.
const timeLeft = q(`const TK = 'fluid-editor:video-time-left'; localStorage.removeItem(TK); { const m = JSON.parse(JSON.stringify(fe.model)), vb = m.sections[1].blocks.find((x) => x.id === '${id}'); vb.video = { ...vb.video, autoPlay: false, controls: 'full' }; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(m)); } const open = async () => { const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; }); for (let i = 0; i < 40 && !fr.contentDocument.querySelector('.native-video-player button.vp-time'); i++) await sleep(100); const v = fr.contentDocument.querySelector('.native-video-player video'); for (let i = 0; i < 40 && v && v.readyState < 1; i++) await sleep(100); await sleep(200); return fr; }; let fr = await open(); const b = fr.contentDocument.querySelector('.native-video-player button.vp-time'); if (!b) { fr.remove(); return JSON.stringify(null); } const before = b.textContent; b.click(); await sleep(200); const after = b.textContent, label = b.getAttribute('aria-label'), v = fr.contentDocument.querySelector('.native-video-player video'), paused = v.paused, kept = localStorage.getItem(TK); fr.remove(); fr = await open(); const again = fr.contentDocument.querySelector('.native-video-player button.vp-time')?.textContent ?? null; fr.remove(); localStorage.removeItem(TK); return JSON.stringify({ before, after, label, paused, kept, again });`);
add('Published: a press on the time shows time left', timeLeft && / \/ /.test(timeLeft.before) && timeLeft.after.startsWith('-') && timeLeft.paused && /left, press to show elapsed time$/.test(timeLeft.label), JSON.stringify(timeLeft));
add('Published: the time left is kept after a reload', timeLeft?.kept === '1' && timeLeft.again?.startsWith('-'), JSON.stringify(timeLeft));
// Published, an Autoplay video in the first section rests while it is out of view and plays when back; one the
// visitor paused with its Play button stays paused (video-view.js; ours, inferred).
const away = q(`const next = JSON.parse(JSON.stringify(fe.model)), b = next.sections[1].blocks.find((x) => x.id === '${id}'); b.video = { ...b.video, autoPlay: true, loop: true, muted: true }; next.sections[0].blocks = [b]; next.sections[0].rows = next.sections[1].rows; next.sections[1].blocks = next.sections[1].blocks.filter((x) => x.id !== '${id}'); localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next)); const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; }); for (let i = 0; i < 40 && !fr.contentDocument.querySelector('.native-video-player video'); i++) await sleep(100); const d = fr.contentDocument, w = fr.contentWindow, v = d.querySelector('.native-video-player video'); if (!v) { fr.remove(); return JSON.stringify(null); } d.body.style.paddingBottom = '4000px'; const until = async (f, ms) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await sleep(20); return f() ? Math.round(performance.now() - t) : null; }; const out = { autoplay: v.autoplay, first: await until(() => !v.paused, 3000) !== null }; w.scrollTo({ top: w.scrollY + v.getBoundingClientRect().bottom + 200, behavior: 'instant' }); await sleep(50); out.gone = v.getBoundingClientRect().bottom < 0; out.paused = await until(() => v.paused, 500); w.scrollTo({ top: 0, behavior: 'instant' }); out.back = await until(() => !v.paused, 1000) !== null; d.querySelector('[data-vp="play"]').click(); await sleep(200); out.byHand = v.paused; w.scrollTo({ top: w.scrollY + v.getBoundingClientRect().bottom + 200, behavior: 'instant' }); await sleep(400); w.scrollTo({ top: 0, behavior: 'instant' }); await sleep(600); out.stays = v.paused; fr.remove(); return JSON.stringify(out);`);
add('Published: Autoplay pauses out of view in 500 ms', away?.autoplay && away.first && away.gone && away.paused !== null, JSON.stringify(away));
add('Published: and plays again when back', away?.back, JSON.stringify(away));
add('Published: paused by hand, it stays paused', away?.byHand && away.stays, JSON.stringify(away));
await setSelect('controls', 'minimal');
await openPanel();

// One undo step: a change comes back with a single undo, and the Controls set to Minimal before it stays.
const undoOne = q(`const was = model().video.loop, controls = model().video.controls; panel.querySelector('[data-video-toggle="loop"]').click(); await sleep(200); const off = model().video.loop; fe.undo(); await sleep(250); return JSON.stringify({ was, off, loop: model().video?.loop, controls: [controls, model().video?.controls] });`);
add('A setting is one undo step', undoOne?.off === false && undoOne.loop === undoOne.was && undoOne.controls.every((c) => c === 'minimal'), JSON.stringify(undoOne));

// T7, 25. The player's Settings, in preview only (CAP-T7SETTINGS.json). The look is ours; the sizes are the oracle's.
await openPanel();
await setSelect('controls', 'full');
const shown = () => q(`const s = (x) => { const c = getComputedStyle(block().querySelector(x)); return [c.opacity, c.pointerEvents]; }; return JSON.stringify({ play: s('.vp-play'), bar: s('.vp-bar') });`);
add('Edit mode: the controls do not show', shown().play.join() === '0,none' && shown().bar.join() === '0,none', JSON.stringify(shown()));
const inPlayer = (body) => q(`const d = document.getElementById('site-frame').contentDocument, p = block().querySelector('.native-video-player'), v = p.querySelector('video'), m = p.querySelector('.vp-menu'), set = p.querySelector('[data-vp="settings"]'), box = (x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.width, r.height, r.right, r.bottom]; }, press = async (x) => { p.querySelector(x).click(); await sleep(120); }; ${body}`);
q(`document.getElementById('preview').click(); await sleep(350); return 'true';`);
add('Preview: the controls show and take a press', inPlayer(`v.pause(); set.scrollIntoView({ block: 'center' }); await sleep(150); const r = set.getBoundingClientRect(), on = d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return JSON.stringify(!!on?.closest('[data-vp="settings"]') && getComputedStyle(p.querySelector('.vp-bar')).opacity === '1');`));
const home = inPlayer(`v.pause(); await sleep(100); await press('[data-vp="settings"]'); const M = box(m), b = box(p.querySelector('.vp-bar')), last = box([...p.querySelectorAll('.vp-bar .vp-btn')].pop()), row = m.querySelector('.vp-home .vp-row'); return JSON.stringify({ open: !m.hidden, exp: set.getAttribute('aria-expanded'), w: M[2], h: M[3], right: M[4] - last[4], above: last[1] - M[5], row: row.getBoundingClientRect().height, rowAt: row.getBoundingClientRect().top - M[1], text: row.innerText.split(/\\s+/).join(' '), link: m.querySelector('.vp-home [data-vp-link]')?.textContent, playing: !v.paused });`);
add('Settings opens a menu, expanded', home.open && home.exp === 'true', JSON.stringify(home));
// The oracle's menu is 48.4 tall with its one row; ours adds Copy link under Speed (video-time-link.js), one row more.
add('Menu 164 by 48.4 + 32.4 (Copy link, ours), first row 32.4 at +8', near(home.w, 164) && near(home.h, 48.4 + 32.4) && near(home.row, 32.4) && near(home.rowAt, 8) && /^Copy link( at \d+:\d\d)?$/.test(home.link || ''), JSON.stringify(home));
// Published, Full controls: Settings lists Speed, Copy link and Loop (video-loop-menu.js, ours); a press on Loop ticks it
// and the video loops. The canvas and Preview keep their menu (above). The row's markup: ticked when on, greyed for the owner's Loop.
const loopLive = q(`{ const m = JSON.parse(JSON.stringify(fe.model)), vb = m.sections[1].blocks.find((x) => x.id === '${id}'); vb.video = { ...vb.video, autoPlay: false, loop: false, controls: 'full' }; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(m)); } const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; }); for (let i = 0; i < 40 && !fr.contentDocument.querySelector('.native-video-player [data-vp="settings"]'); i++) await sleep(100); const d = fr.contentDocument, p = d.querySelector('.native-video-player'), v = p?.querySelector('video'); if (!v || !p.querySelector('[data-vp="settings"]')) { fr.remove(); return JSON.stringify(null); } v.pause(); p.querySelector('[data-vp="settings"]').click(); await sleep(150); const rows = [...p.querySelectorAll('.vp-home .vp-row')].map((x) => (x.firstElementChild?.textContent ?? x.textContent).trim().replace(/ at .*$/, '')); const row = p.querySelector('.vp-home [data-vp-loop]'), out = { rows, was: v.loop, role: row?.getAttribute('role') }; row?.click(); await sleep(100); out.checked = row?.getAttribute('aria-checked'); out.loop = v.loop; out.open = !p.querySelector('.vp-menu').hidden; fr.remove(); return JSON.stringify(out);`);
add('Published: Settings lists Speed, Copy link, Loop', loopLive?.rows.join() === 'Speed,Copy link,Loop' && loopLive.role === 'menuitemcheckbox', JSON.stringify(loopLive));
add('Published: a press on Loop ticks it, the video loops', loopLive?.was === false && loopLive.checked === 'true' && loopLive.loop === true, JSON.stringify(loopLive));
add('The Loop row: ticked when on, greyed for the owner\'s Loop', loopRowHtml(true, false).includes('aria-checked="true"') && loopRowHtml(false, true).includes('aria-disabled="true"') && !loopRowHtml(false, false).includes('aria-disabled'), loopRowHtml(false, true));
add('Its right edge is the last button\'s, 12 above', near(home.right, 0) && near(home.above, 12), JSON.stringify(home));
add('The row says Speed Normal, and play stays off', home.text === 'Speed Normal' && !home.playing, JSON.stringify(home));
const list = inPlayer(`await press('[data-vp-menu="speed"]'); const M = box(m); return JSON.stringify({ w: M[2], h: M[3], labels: [...m.querySelectorAll('.vp-speeds [data-vp-rate]')].map((x) => x.textContent), on: m.querySelector('[aria-checked="true"]').textContent, home: m.querySelector('.vp-home').hidden, back: !!m.querySelector('.vp-back'), open: !m.hidden, playing: !v.paused });`);
add('Speed swaps to the list, 160 by 275.1', list.home && list.back && near(list.w, 160) && near(list.h, 275.1), JSON.stringify(list));
add('The speeds, Normal on', list.labels.join() === '0.5x,0.75x,Normal,1.25x,1.5x,1.75x,2x' && list.on === 'Normal' && list.open && !list.playing, JSON.stringify(list));
const picked = inPlayer(`await press('[data-vp-rate="1.5"]'); const r = v.playbackRate, t = m.querySelector('.vp-home .vp-row').innerText.split(/\\s+/).join(' '), shownHome = !m.querySelector('.vp-home').hidden; await press('[data-vp-rate="1"]'); return JSON.stringify({ r, t, shownHome, back: v.playbackRate });`);
add('A pick sets the speed and goes home (inferred)', picked.r === 1.5 && picked.t === 'Speed 1.5x' && picked.shownHome && picked.back === 1, JSON.stringify(picked));
const esc = inPlayer(`d.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(120); return JSON.stringify({ open: !m.hidden, exp: set.getAttribute('aria-expanded'), preview: document.body.classList.contains('is-preview') });`);
add('Escape closes the menu, Preview stays on', !esc.open && esc.exp === 'false' && esc.preview === true, JSON.stringify(esc));
mouse(S, 'move', 2, 2); await pause(200);
// Escape gives the focus back to Settings (b5ba193d), and a focus-visible control keeps the bar up; the mouse watcher here has none.
const run = inPlayer(`d.activeElement?.blur(); v.muted = true; await v.play(); await sleep(250); const c = getComputedStyle(p.querySelector('.vp-bar')).opacity, big = getComputedStyle(p.querySelector('.vp-play')).opacity, cls = p.classList.contains('is-playing'); const seek = p.querySelector('.vp-seek'); seek.focus(); await sleep(50); const kept = getComputedStyle(p.querySelector('.vp-bar')).opacity, tab = getComputedStyle(p.querySelector('.vp-play')).display !== 'none'; seek.blur(); v.pause(); await sleep(150); const c2 = getComputedStyle(p.querySelector('.vp-bar')).opacity, big2 = getComputedStyle(p.querySelector('.vp-play')).opacity; v.muted = false; return JSON.stringify({ c, big, cls, c2, big2, kept, tab });`);
add('Playing hides them, paused shows them', run.cls && run.c === '0' && run.big === '0' && run.c2 === '1' && run.big2 === '1', JSON.stringify(run));
add('Playing keeps Pause in the tab order, the bar while focused', run.tab && run.kept === '1', JSON.stringify(run));
// Full controls show the played time and the length beside Seek, '0:00 / 0:01', hidden from a screen reader (ours).
const clock = inPlayer(`v.pause(); const fmt = (x) => { x = Math.floor(x); const h = Math.floor(x / 3600), mm = Math.floor(x / 60) % 60, ss = String(x % 60).padStart(2, '0'); return h ? h + ':' + String(mm).padStart(2, '0') + ':' + ss : mm + ':' + ss; }; const el = p.querySelector('.vp-time'); if (!el) return JSON.stringify(null); if (!Number.isFinite(v.duration)) { v.currentTime = 1e9; for (let i = 0; i < 20 && !Number.isFinite(v.duration); i++) await sleep(50); } v.currentTime = 0; await sleep(250); const start = el.textContent, len = fmt(v.duration); const seek = p.querySelector('.vp-seek'); seek.value = 50; seek.dispatchEvent(new Event('input', { bubbles: true })); await sleep(250); return JSON.stringify({ start, len, after: el.textContent, now: fmt(v.currentTime) + ' / ' + len, moved: v.currentTime > 0, hidden: el.getAttribute('aria-hidden'), beside: el.previousElementSibling === seek });`);
add('Full controls show 0:00 / the length', clock && clock.start === '0:00 / ' + clock.len && clock.hidden === 'true' && clock.beside, JSON.stringify(clock));
add('A seek to 50 moves the shown time', clock?.moved && clock.after === clock.now, JSON.stringify(clock));
// Published, Full controls (video-seek.js; ours, inferred): once the clip has loaded, Seek's band is all of it; the
// mouse at the bar's middle shows the time there, as the player writes it; a double-click on the paused picture goes
// full screen and leaves it paused, another comes out. Play stops taking the press, so it lands on the picture.
const fmtJs = `const fmt = (x) => { x = Math.floor(x); const h = Math.floor(x / 3600), mm = Math.floor(x / 60) % 60, ss = String(x % 60).padStart(2, '0'); return h ? h + ':' + String(mm).padStart(2, '0') + ':' + ss : mm + ':' + ss; };`;
const seekLive = q(`{ const m = JSON.parse(JSON.stringify(fe.model)), vb = m.sections[1].blocks.find((x) => x.id === '${id}'); vb.video = { ...vb.video, autoPlay: false }; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(m)); } document.getElementById('vs-frame')?.remove(); const fr = document.createElement('iframe'); fr.id = 'vs-frame'; fr.allow = 'fullscreen'; fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px;z-index:99999;border:0'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; }); for (let i = 0; i < 40 && !fr.contentDocument.querySelector('.native-video-player video'); i++) await sleep(100); const d = fr.contentDocument, v = d.querySelector('.native-video-player video'); if (!v) return JSON.stringify(null); v.pause(); v.preload = 'auto'; if (!Number.isFinite(v.duration)) { v.currentTime = 1e9; for (let i = 0; i < 40 && !Number.isFinite(v.duration); i++) await sleep(50); } v.currentTime = 0; const s = d.querySelector('.vp-seek'); for (let i = 0; i < 60 && s.style.getPropertyValue('--vp-loaded') !== '100%'; i++) await sleep(50); d.querySelector('.vp-play').style.pointerEvents = 'none'; v.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(100); const r = s.getBoundingClientRect(); return JSON.stringify({ d: v.duration, loaded: s.style.getPropertyValue('--vp-loaded'), x: r.left + r.width / 2, y: r.top + r.height / 2 });`);
add('Published: Seek\'s loaded band is 100%', seekLive?.loaded === '100%', JSON.stringify(seekLive));
// The published page scrolls smoothly (site.css), so the player is scrolled to at once: else the bar is measured mid-scroll.
// The pointer comes onto the bar from the picture, as a mouse does: the bar shows its controls on the player's hover first.
if (seekLive) { mouse(S, 'move', seekLive.x, seekLive.y - 80); await pause(200); mouse(S, 'move', seekLive.x - 4, seekLive.y); await pause(100); mouse(S, 'move', seekLive.x, seekLive.y); await pause(200); }
const hoverTip = seekLive && q(`${fmtJs} const d = document.getElementById('vs-frame').contentDocument, v = d.querySelector('.native-video-player video'), t = d.querySelector('.vp-tip'); return JSON.stringify({ text: t && !t.hidden ? t.textContent : null, want: [v.duration / 2 - 0.02, v.duration / 2, v.duration / 2 + 0.02].map(fmt) });`);
add('Published: the bar\'s middle shows the time there', hoverTip?.text && hoverTip.want.includes(hoverTip.text), JSON.stringify(hoverTip));
mouse(S, 'move', 2, 2); await pause(100);
const fsState = () => q(`const d = document.getElementById('vs-frame').contentDocument, p = d.querySelector('.native-video-player'), v = p.querySelector('video'); return JSON.stringify({ full: d.fullscreenElement === p, paused: v.paused });`);
let fsOn = null, fsOff = null;
if (seekLive) {
  browser(S, 'frame', '#vs-frame'); browser(S, 'dblclick', '.native-video-player video'); browser(S, 'frame', 'main'); await pause(500); fsOn = fsState();
  browser(S, 'frame', '#vs-frame'); browser(S, 'dblclick', '.native-video-player video'); browser(S, 'frame', 'main'); await pause(500); fsOff = fsState();
}
q(`document.getElementById('vs-frame')?.remove(); return 'true';`);
add('Published: a double-click goes full screen, still paused', fsOn?.full && fsOn.paused, JSON.stringify(fsOn));
add('Published: another double-click leaves full screen', fsOff && !fsOff.full && fsOff.paused, JSON.stringify(fsOff));
// The keyboard, with the focus on Play: K plays and pauses, M mutes, ArrowRight and ArrowLeft seek 5 s (ours, J14).
// The clip may be shorter than 5 s: ArrowRight then goes to its end.
const keys = inPlayer(`v.pause(); v.muted = true; v.currentTime = 0; await sleep(150); const b = p.querySelector('[data-vp="play"]'); b.focus(); const key = async (k) => { b.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); await sleep(200); }; await key('k'); const k1 = { playing: !v.paused, name: b.getAttribute('aria-label') }; await key('k'); const k2 = { playing: !v.paused, name: b.getAttribute('aria-label') }; const m0 = v.muted; await key('m'); const m1 = v.muted; await key('m'); v.pause(); v.currentTime = 0; await sleep(150); const t0 = v.currentTime; await key('ArrowRight'); const t1 = v.currentTime, want = Math.min(5, v.duration); await key('ArrowLeft'); return JSON.stringify({ k1, k2, m0, m1, mBack: v.muted, t0, t1, want, t2: v.currentTime, seekText: p.querySelector('.vp-seek').getAttribute('aria-valuetext') });`);
add('Keys: K plays, named Pause; K again pauses', keys?.k1.playing && keys.k1.name === 'Pause' && !keys.k2.playing && keys.k2.name === 'Play', JSON.stringify(keys));
add('Keys: M flips muted', keys?.m0 === true && keys.m1 === false && keys.mBack === true, JSON.stringify(keys));
add('Keys: ArrowRight seeks about 5 s, ArrowLeft back', keys && keys.t1 > keys.t0 && near(keys.t1 - keys.t0, keys.want, 0.3) && near(keys.t2, 0, 0.3), JSON.stringify(keys));
// More keys (video-keys.js; ours, J14), Mute off: 5 goes to half the clip, Home to 0, End to its end; ArrowDown and
// ArrowUp move the volume 5%, the Volume slider reading '95%'; > and < step the speed along the Settings list.
const keys2 = inPlayer(`v.pause(); v.muted = false; v.volume = 1; v.playbackRate = 1; await sleep(100); if (!Number.isFinite(v.duration)) { v.currentTime = 1e9; for (let i = 0; i < 40 && !Number.isFinite(v.duration); i++) await sleep(50); } v.currentTime = 0; await sleep(150); const b = p.querySelector('[data-vp="play"]'); b.focus(); const key = async (k, shiftKey = false) => { b.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true })); await sleep(200); }; const dur = v.duration; await key('5'); const half = v.currentTime; await key('Home'); const home = v.currentTime; await key('End'); const end = v.currentTime; v.pause(); await key('ArrowDown'); const down = { vol: v.volume, text: p.querySelector('.vp-volume').getAttribute('aria-valuetext') }; await key('ArrowUp'); const up = v.volume; const checked = () => m.querySelector('[data-vp-rate][aria-checked="true"]')?.textContent; await key('>', true); const faster = { r: v.playbackRate, on: checked(), now: m.querySelector('.vp-now').textContent }; await key('<', true); const back = { r: v.playbackRate, on: checked(), now: m.querySelector('.vp-now').textContent }; v.pause(); v.muted = true; v.currentTime = 0; return JSON.stringify({ d: dur, half, home, end, down, up, faster, back });`);
add('Keys: 5 goes to half the clip, Home to 0, End to its end', keys2 && near(keys2.half, keys2.d / 2, 0.1) && near(keys2.home, 0, 0.05) && near(keys2.end, keys2.d, 0.05), JSON.stringify(keys2));
add('Keys: ArrowDown 95%, the slider says so; ArrowUp back to 100%', keys2?.down.vol === 0.95 && keys2.down.text === '95%' && keys2.up === 1, JSON.stringify(keys2));
add('Keys: > 1.25x, < Normal, the list marked to match', keys2?.faster.r === 1.25 && keys2.faster.on === '1.25x' && keys2.faster.now === '1.25x' && keys2.back.r === 1 && keys2.back.on === 'Normal' && keys2.back.now === 'Normal', JSON.stringify(keys2));
q(`document.getElementById('preview').click(); await sleep(350); return 'true';`);
add('Back in edit mode a press selects: no menu, no play', inPlayer(`p.querySelector('[data-vp="settings"]').click(); await sleep(120); return JSON.stringify(m.hidden && v.paused);`));
await openPanel();
await setSelect('controls', 'minimal');
add('Minimal controls have no Settings menu or time', q(`return JSON.stringify(!block().querySelector('.vp-menu') && !block().querySelector('.vp-time'));`));

// T7, 24. The ? by Video Storage (CAP-T7TIP.json, CAP-T7TIP2.json). The words are ours.
await openPanel();
const tip = (body) => q(`const t = panel.querySelector('.bp-video-store [aria-label="Open storage dialog"]'), o = () => document.querySelector('.video-tip-over'), x = () => document.querySelector('.video-tip-box'); ${body}`);
const tipAt = tip(`const P = panel.getBoundingClientRect(), r = t.getBoundingClientRect(); t.focus(); return JSON.stringify({ x: r.left - P.left, w: r.width, h: r.height, tip: !!o() });`);
add('The ? is a named button, 36 by 36', tipAt.w === 36 && tipAt.h === 36 && near(tipAt.x, 247), JSON.stringify(tipAt));
const store = tip(`const b = panel.querySelector('.bp-video-store'), B = b.getBoundingClientRect(), r = t.getBoundingClientRect(), left = b.querySelectorAll('span')[1].getBoundingClientRect(), line = getComputedStyle(b, '::after'); return JSON.stringify({ y: r.top - B.top, gap: r.left - left.right, tall: B.height, line: line.height, under: B.height - parseFloat(line.bottom) });`);
add('The ? sits 9 down, clear of the minutes left', near(store.y, 9) && store.gap >= 0, JSON.stringify(store));
add('A line under the text, as tall as the store is', near(store.tall, 78) && store.line === '1px' && near(store.under, 56), JSON.stringify(store));
const tipOpen = tip(`t.click(); await sleep(150); const P = panel.getBoundingClientRect(), r = t.getBoundingClientRect(), b = x().getBoundingClientRect(), O = o().getBoundingClientRect(), c = getComputedStyle(o()); return JSON.stringify({ over: [O.left, O.top, O.width === innerWidth, O.height === innerHeight], bg: c.backgroundColor, top: !!document.elementFromPoint(20, 20)?.closest('.video-tip-over'), left: b.left - P.left, w: b.width, h: b.height, past: b.bottom - r.top, words: x().textContent });`);
add('A press: a dark overlay over everything', tipOpen.over.join() === '0,0,true,true' && tipOpen.bg === 'rgba(43, 43, 43, 0.6)' && tipOpen.top, JSON.stringify(tipOpen));
add('The tip sits on the button, 320 by 66', near(tipOpen.left, 10) && tipOpen.w === 320 && tipOpen.h === 66 && near(tipOpen.past, 2), JSON.stringify(tipOpen));
add('The tip has no Learn more, and our words', !/learn more/i.test(tipOpen.words) && tipOpen.words.length > 0, tipOpen.words);
const tipEsc = tip(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(150); return JSON.stringify({ tip: !!o() || !!x(), panel: !panel.hidden, focus: document.activeElement === panel.querySelector('[aria-label="Open storage dialog"]'), sel: !!block().closest('.fe-block') });`);
add('Escape closes it; the panel and the focus stay', !tipEsc.tip && tipEsc.panel && tipEsc.focus, JSON.stringify(tipEsc));
// The ? says whether its tip is open, and the tip is a dialog named Video Storage.
const tipName = tip(`const was = t.getAttribute('aria-expanded'); t.click(); await sleep(150); const open = t.getAttribute('aria-expanded'), name = x()?.getAttribute('aria-label'); o()?.click(); await sleep(150); return JSON.stringify({ was, open, name, after: panel.querySelector('[aria-label="Open storage dialog"]').getAttribute('aria-expanded') });`);
add('Video Storage tip: the ? says closed, open, closed', tipName.was === 'false' && tipName.open === 'true' && tipName.name === 'Video Storage' && tipName.after === 'false', JSON.stringify(tipName));
const tipOver = tip(`const was = JSON.stringify(fe.model); t.click(); await sleep(100); o().click(); await sleep(100); return JSON.stringify({ tip: !!o() || !!x(), panel: !panel.hidden, same: was === JSON.stringify(fe.model) });`);
add('A press on the overlay closes it (inferred); nothing changes', !tipOver.tip && tipOver.panel && tipOver.same, JSON.stringify(tipOver));

// T7, with a file (CAP-T7DESIGN3.json): 929.5 wide, 14 rows. Blocks below are pushed by the rows it gains.
const design = async (area, others = []) => {
  q(`const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1], b = s.blocks.find((x) => x.id === '${id}'); delete b.design; delete b.designMobile; b.layout.desktop.area = ${JSON.stringify(area)}; const mk = (a, n) => ({ ...JSON.parse(JSON.stringify(next.sections[0].blocks.find((x) => x.type === 'text'))), id: 'below' + n, layout: { desktop: { area: a, zIndex: 1 }, mobile: { area: a, zIndex: 1 } } }); s.blocks = [b, ...${JSON.stringify(others)}.map(mk)]; s.rows.desktop = 60; fe.load(next); await sleep(300); return 'true';`);
  await openPanel();
  q(`document.querySelector('[data-btab="Design"]').click(); await sleep(150); return 'true';`);
};
const vr = () => q(`const bk = block(), B = bk.getBoundingClientRect(), i = bk.querySelector('.intrinsic'), R = i.getBoundingClientRect(), c = getComputedStyle(i), in_ = bk.querySelector('.sqs-block-video-placeholder--empty, .embed-block-wrapper').getBoundingClientRect(), sb = bk.querySelector('.sqs-block'), rad = (x) => getComputedStyle(x).borderRadius; return JSON.stringify({ area: model().layout.desktop.area.join('/'), phone: model().layout.mobile.area.join('/'), block: [B.width, B.height], sqs: sb.getBoundingClientRect().height, box: [R.width, R.height], border: c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor, bg: c.backgroundColor, radius: [rad(i), rad(sb), rad(bk.querySelector('.sqs-block-content'))], overflow: c.overflow, cls: i.className, inner: [in_.left - B.left, in_.top - B.top, in_.width, in_.height], rows: [...panel.querySelectorAll('.bp-pane .sp-label, .sp-label')].map((x) => x.textContent), others: fe.model.sections[1].blocks.filter((x) => x.id !== '${id}').map((x) => x.layout.desktop.area.join('/')) });`);
const press = (label) => q(`const c = panel.querySelector('[aria-label="${label}"]'); if (!c) return JSON.stringify('no ${label}'); c.click(); await sleep(250); return 'true';`);
const typeIn = (sel, v) => q(`const c = panel.querySelector('${sel}'); if (!c) return JSON.stringify('no field'); c.value = '${v}'; c.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); return 'true';`);
const nearAll = (a, b, tol = 0.7) => a.length === b.length && a.every((v, i) => near(v, b[i], tol));
const startArea = size().area;
await design([6, 6, 20, 22], [[20, 9, 21, 19], [22, 11, 24, 17]]);
let r = vr();
add('File: 929.5 by 522.8, 14 rows', near(r.block[0], 929.5) && near(r.box[1], 522.8) && r.area === '6/6/20/22', JSON.stringify(r));
press('Solid Stroke'); r = vr();
add('File, Solid: .intrinsic 576.9, a 6px line', near(r.box[1], 576.9) && r.border === '6px solid rgb(255, 255, 255)', JSON.stringify(r));
add('File, Solid: the player 806 by 453.3, 61.7 in', nearAll(r.inner, [61.7, 61.7, 806, 453.3]), JSON.stringify(r.inner));
add('File, Solid: one row more, blocks below pushed', r.area === '6/6/21/22' && r.others.join() === '21/9/22/19,23/11/25/17', JSON.stringify([r.area, r.others]));
const undone = q(`fe.undo(); await sleep(300); const b = model(); return JSON.stringify({ a: b.layout.desktop.area.join('/'), s: b.design?.stroke ?? null, o: fe.model.sections[1].blocks.filter((x) => x.id !== '${id}').map((x) => x.layout.desktop.area.join('/')) });`);
add('One undo takes back the line, its row and the push', undone.a === '6/6/20/22' && undone.s === null && undone.o.join() === '20/9/21/19,22/11/24/17', JSON.stringify(undone));
await design([6, 6, 20, 22]);
press('Add fill'); r = vr();
add('File, fill: .intrinsic 571.6', near(r.box[1], 571.6) && r.bg === 'rgb(255, 255, 255)', JSON.stringify(r));
add('File, fill: the player 818 by 460.1, 55.7 in', nearAll(r.inner, [55.7, 55.7, 818, 460.1]), JSON.stringify(r.inner));
await design(startArea);
q(`document.querySelector('[data-btab="Content"]').click(); await sleep(150); return 'true';`);

// Remove: back to the placeholder, Lazy Loading kept.
await openPanel();
await setSelect('lazy', 'eager');
q(`panel.querySelector('[data-video-act="remove"]').click(); await sleep(300); return 'true';`);
const gone = q(`const b = block().getBoundingClientRect(); return JSON.stringify({ ph: !!block().querySelector('.sqs-block-video-placeholder--empty'), player: !!block().querySelector('.native-video-player'), w: b.width, h: b.height, add: !!panel.querySelector('[aria-label="Add a Video"]'), lazy: panel.querySelector('[data-video="lazy"]')?.value, aspect: !!panel.querySelector('[data-video="aspect"]'), controls: !!panel.querySelector('[data-video="controls"]'), toggles: !!panel.querySelector('.bp-vtoggles') });`);
add('Remove brings the placeholder back', gone.ph && !gone.player && gone.add, JSON.stringify(gone));
add('The empty block goes to the oracle\'s size', near(gone.w, F.remove.box[0]) && near(gone.h, F.remove.box[1]), `${gone.w} by ${gone.h}`);
add('Lazy Loading keeps its value', gone.lazy === 'eager', gone.lazy);
add('Aspect, buttons and controls go', !gone.aspect && !gone.toggles && !gone.controls, JSON.stringify(gone));

// T7, 22 and 23. The empty block's Design tab, 459.3 wide, 1/2/9/10 (CAP-T7CORNER.json, CAP-T7DESIGN.json, CAP-T7DESIGN2.json).
await design([1, 2, 9, 10]);
r = vr();
const fresh = { phone: r.phone };
const places = q(`const P = panel.getBoundingClientRect(), at = (x) => { const e = panel.querySelector(x); if (!e) return null; const c = e.getBoundingClientRect(); return [c.left - P.left, c.width, c.height, c.top - P.top]; }; return JSON.stringify({ fill: at('[aria-label="Add fill"]'), seg: at('[aria-label="No Stroke"]'), uni: at('[aria-label="Uniform corner radii"]'), ind: at('[aria-label="Individual corner radii"]'), field: at('input[data-stack-field="corner"]')?.length && at('.st-corner-field'), val: panel.querySelector('input[data-stack-field="corner"]')?.value, sw: !!panel.querySelector('[data-design="background"], [data-design="stroke"]'), lone: !!panel.querySelector('input[type="number"][data-design="corner"]'), reset: !!panel.querySelector('.st-corner-field [aria-label="Reset to default value"]'), segs: [...panel.querySelectorAll('[aria-label$="Stroke"]')].map((x) => x.getAttribute('aria-label')) });`);
add('Empty: 459.3 wide, .sqs-block 298.5, 1/2/9/10', near(r.block[0], 459.3) && near(r.sqs, 298.5) && r.area === '1/2/9/10', JSON.stringify(r));
add('Empty: Background, Stroke, Corner, in that order', r.rows.filter((x) => ['Background', 'Padding', 'Stroke', 'Thickness', 'Color', 'Corner'].includes(x)).join() === 'Background,Stroke,Corner', r.rows.join());
add('Background is a + button, no switch', places.fill && places.fill[1] === 36 && places.fill[2] === 36 && near(places.fill[0], 262) && !places.sw, JSON.stringify(places));
add('Stroke is three segments', places.segs.join() === 'No Stroke,Solid Stroke,Dashed Stroke' && places.seg && near(places.seg[0], 119) && near(places.seg[1], 56.7) && near(places.seg[2], 38), JSON.stringify(places));
add('Corner: Uniform, Individual and a 0px field', places.uni && near(places.uni[0], 119) && places.uni[1] === 41 && places.uni[2] === 38 && places.ind && places.val === '0px' && near(places.field[0], 210) && places.field[1] === 88 && places.field[2] === 44 && !places.lone, JSON.stringify(places));
add('The rows sit at the oracle\'s heights: 114, 164, 215, 212', places.fill && near(places.fill[3], 114, 1) && near(places.seg[3], 164, 1) && near(places.uni[3], 215, 1) && near(places.field[3], 212, 1), JSON.stringify(places));
add('Corner 0: no note', !q(`return JSON.stringify(!!panel.querySelector('.bp-vhint'));`));
add('No Reset while the corner is 0', !places.reset, JSON.stringify(places));

typeIn('input[data-stack-field="corner"]', '20'); r = vr();
add('Corner 20 rounds the dark placeholder', r.radius.join() === '20px,20px,20px' && r.cls.includes('sqs-border-radius-enabled') && r.overflow === 'hidden', JSON.stringify(r));
const hint = () => q(`return JSON.stringify(panel.querySelector('.bp-vhint')?.textContent ?? null);`);
add('Corner above 0: the note about the controls', hint() === 'Design settings may obscure video controls.', hint());
add('Corner 20 keeps its rows, and shows Reset', r.area === '1/2/9/10' && q(`return JSON.stringify(!!panel.querySelector('.st-corner-field [aria-label="Reset to default value"]') && panel.querySelector('input[data-stack-field="corner"]').value === '20px');`), r.area);
press('Individual corner radii');
const each = q(`const f = [...panel.querySelectorAll('.st-corners input')]; const vals = f.map((x) => x.value), names = f.map((x) => x.getAttribute('aria-label')); f[1].value = '5'; f[1].dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); const g = panel.querySelectorAll('.st-corners input')[2]; g.value = '40'; g.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); return JSON.stringify({ vals, names, main: panel.querySelector('input[data-stack-field="corner"]').value, r: getComputedStyle(block().querySelector('.intrinsic')).borderRadius });`);
add('Individual: four fields from the one value', each.vals.join() === '20,20,20,20' && each.names.join() === 'Top left corner radius,Top right corner radius,Bottom right corner radius,Bottom left corner radius', JSON.stringify(each));
add('20, 5, 40, 20 on the placeholder, the field says Mixed', each.r === '20px 5px 40px' + ' 20px' && each.main === 'Mixed', JSON.stringify(each));
press('Uniform corner radii'); r = vr();
add('Uniform: back to the first value', r.radius[0] === '20px', JSON.stringify(r.radius));

press('Solid Stroke'); r = vr();
add('Solid: 1/2/10/10, the phone stays', r.area === '1/2/10/10' && r.phone === fresh.phone, JSON.stringify([r.area, r.phone, fresh.phone]));
add('Solid: 459.3 by 322, a white 6px line', nearAll(r.box, [459.3, 322]) && r.border === '6px solid rgb(255, 255, 255)' && r.cls.includes('sqs-stroke-enabled'), JSON.stringify(r));
add('Solid: the placeholder 33.6 in, 392.2 by 254.9', nearAll(r.inner, [33.6, 33.6, 392.2, 254.9]), JSON.stringify(r.inner));
add('Solid: the block is 358.8, the corner stays', near(r.block[1], 358.8) && r.radius[0] === '20px', JSON.stringify(r));
add('Solid: Padding, Thickness and Color rows', r.rows.filter((x) => ['Background', 'Padding', 'Stroke', 'Thickness', 'Color', 'Corner'].includes(x)).join() === 'Background,Padding,Stroke,Thickness,Color,Corner', r.rows.join());
const rowsAt = q(`const P = panel.getBoundingClientRect(), at = (x) => { const c = panel.querySelector(x).getBoundingClientRect(); return [c.left - P.left, c.top - P.top, c.width, c.height]; }; return JSON.stringify({ y: at('input[data-design="padY"]').slice(0, 1), pad: at('.st-pads .st-pad'), thick: at('.bp-vfield'), color: at('[aria-label="Color"]'), solid: at('[aria-label="Solid Stroke"]'), field: at('.st-corner-field') });`);
add('Solid: a row every 51, Thickness 182 wide, Color 44', nearAll(rowsAt.pad, [116, 161, 88, 44], 1) && near(rowsAt.solid[1], 215, 1) && nearAll(rowsAt.thick, [116, 263, 182, 44], 1) && nearAll(rowsAt.color, [254, 314, 44, 44], 1) && near(rowsAt.field[1], 365, 1), JSON.stringify(rowsAt));
add('Padding reads 6% 6%, Thickness 6px', q(`return JSON.stringify(panel.querySelector('input[data-design="padY"]').value === '6%' && panel.querySelector('input[data-design="padX"]').value === '6%' && panel.querySelector('input[data-design="strokePx"]').value === '6px');`));
press('Dashed Stroke'); r = vr();
add('Dashed: the same with dashes', r.border === '6px dashed rgb(255, 255, 255)' && r.area === '1/2/10/10' && near(r.box[1], 322), JSON.stringify(r));
press('Solid Stroke');
typeIn('input[data-design="strokePx"]', '10'); r = vr();
add('Thickness 10: 324.8, 37.6 in, same rows', near(r.box[1], 324.8) && nearAll(r.inner, [37.6, 37.6, 384.2, 249.7]) && r.area === '1/2/10/10', JSON.stringify(r));
// The <> on Thickness: shows on a hover, a pull moves the value 0.4 a pixel, down to 0 (CAP-T7THICK.json, CAP-T7THICK4.json).
const THICK4 = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T7THICK4.json', import.meta.url)));
const thickAt = () => q(`const f = panel.querySelector('input[data-design="strokePx"]').parentElement.getBoundingClientRect(); return JSON.stringify([f.left + 40, f.top + f.height / 2]);`);
const grip = () => q(`const g = panel.querySelector('.bp-vfield .bp-vscrub'); const c = g.getBoundingClientRect(); return JSON.stringify({ shown: getComputedStyle(g).display !== 'none', x: c.left + c.width / 2, y: c.top + c.height / 2, w: c.width, h: c.height }); `);
mouse(S, 'move', 5, 5); q(`document.activeElement?.blur(); await sleep(60); return 'true';`);
add('<>: none with no hover or focus', !grip().shown, JSON.stringify(grip()));
{ const [x, y] = thickAt(); mouse(S, 'move', x, y); await pause(150); }
add('<>: shows on a hover, 44 square', grip().shown && grip().w === 44 && grip().h === 44, JSON.stringify(grip()));
for (const [name, dx] of [['left 5', -5], ['right 5', 5], ['right 40', 40], ['left 12', -12], ['left 80', -80], ['right 12', 12]]) {
  { const [x, y] = thickAt(); mouse(S, 'move', x, y); await pause(100); }
  const g = grip();
  drag(S, [g.x, g.y], [g.x + dx, g.y], { steps: 12, holdMs: 100 }); await pause(200);
  const shows = q(`return JSON.stringify(panel.querySelector('input[data-design="strokePx"]').value);`), held = q(`return JSON.stringify(fe.model.sections[1].blocks.find((b) => b.id === '${id}').design?.strokePx ?? 6);`);
  add(`<> ${name}: ${THICK4.reads[name].rows.Thickness[0]}`, shows === THICK4.reads[name].rows.Thickness[0] && `${held}px` === shows, `${shows} ${held}`);
}
typeIn('input[data-design="strokePx"]', '10');
press('No Stroke'); r = vr();
add('No Stroke: back to 1/2/9/10, corner kept', r.area === '1/2/9/10' && r.radius[0] === '20px' && near(r.box[1], 298.5), JSON.stringify(r));
add('No Stroke: Padding and Thickness rows go', !r.rows.includes('Padding') && !r.rows.includes('Thickness'), r.rows.join());

await design([1, 2, 9, 10]);
press('Add fill'); r = vr();
add('Add fill opens the colours at once', q(`const p = document.getElementById('shape-pop'), x = panel.getBoundingClientRect(), c = p.getBoundingClientRect(); return JSON.stringify(!p.hidden && p.classList.contains('is-color') && c.left >= x.right - 1);`));
add('Fill: white, 317.8, rows stay 8', r.bg === 'rgb(255, 255, 255)' && near(r.box[1], 317.8) && near(r.sqs, 317.8) && r.area === '1/2/9/10', JSON.stringify(r));
add('Fill: the placeholder 27.6 in, 404.2 by 262.7', nearAll(r.inner, [27.6, 27.6, 404.2, 262.7]), JSON.stringify(r.inner));
add('Fill: a Padding row, a swatch named Color, Remove color', r.rows.includes('Padding') && q(`return JSON.stringify(!!panel.querySelector('button[aria-label="Color"]') && !!panel.querySelector('button[aria-label="Remove color"]') && !panel.querySelector('[aria-label="Add fill"]'));`), r.rows.join());
add('The Design tab closes the colours', q(`document.querySelector('[data-btab="Design"]').click(); await sleep(200); return JSON.stringify(document.getElementById('shape-pop').hidden);`));
typeIn('input[data-design="padY"]', '10'); r = vr();
add('Padding 10: 354.6, one row more', near(r.box[1], 354.6) && r.area === '1/2/10/10', JSON.stringify(r));
typeIn('input[data-design="padX"]', '20'); r = vr();
add('Padding 20 across: 271, 1/2/7/10', near(r.box[1], 271) && r.area === '1/2/7/10', JSON.stringify(r));
add('Padding 10 20: the placeholder', nearAll(r.inner, [91.9, 45.9, 275.6, 179.1]), JSON.stringify(r.inner));
press('Show individual padding controls');
const four = q(`const f = [...panel.querySelectorAll('.st-pads-four input')]; return JSON.stringify({ v: f.map((x) => x.value), names: f.map((x) => x.getAttribute('aria-label')), back: !!panel.querySelector('[aria-label="Show vertical and horizontal padding controls"]') });`);
add('Four fields: top, left, bottom, right', four.v.join() === '10%,20%,10%,20%' && four.names.join() === 'Padding top,Padding left,Padding bottom,Padding right' && four.back, JSON.stringify(four));
typeIn('input[data-design="padT"]', '0'); r = vr();
add('A field of the four moves its side alone', near(r.inner[1], 0) && near(r.inner[0], 91.9), JSON.stringify(r.inner));
press('Show vertical and horizontal padding controls');
add('Back to two fields (inferred)', q(`return JSON.stringify(!!panel.querySelector('input[data-design="padY"]') && !panel.querySelector('.st-pads-four'));`));
press('Remove color'); r = vr();
add('Remove color: + again, no white, no Padding (inferred)', r.bg === 'rgba(0, 0, 0, 0)' && !r.rows.includes('Padding') && q(`return JSON.stringify(!!panel.querySelector('[aria-label="Add fill"]'));`), JSON.stringify(r));
typeIn('input[data-stack-field="corner"]', '20'); q(`panel.querySelector('.st-corner-field [aria-label="Reset to default value"]').click(); await sleep(250); return 'true';`); r = vr();
add('Reset takes the corner back to 0', r.radius[0] === '0px' && !r.cls.includes('sqs-border-radius-enabled') && q(`return JSON.stringify(panel.querySelector('input[data-stack-field="corner"]').value === '0px');`), JSON.stringify(r.radius));
typeIn('input[data-stack-field="corner"]', '20');
q(`document.getElementById('preview').click(); await sleep(350); return 'true';`);
add('Preview: the placeholder stays, rounded', q(`const e = block().querySelector('.sqs-block-video-placeholder--empty'), c = getComputedStyle(e); return JSON.stringify(c.display !== 'none' && e.getBoundingClientRect().height > 100 && getComputedStyle(block().querySelector('.intrinsic')).borderRadius === '20px');`));
q(`document.getElementById('preview').click(); await sleep(350); return 'true';`);

// A pull on Corner and Padding: the same 0.4 a pixel as Thickness, from one place each, with no <> showing (CAP-T7SCRUB3.json).
{
  const SC = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T7SCRUB3.json', import.meta.url))).reads;
  await design([1, 2, 9, 10]);
  press('Solid Stroke');
  const fieldBox = (sel) => q(`const f = panel.querySelector('${sel}').getBoundingClientRect(); return JSON.stringify([f.left, f.top + f.height / 2]);`);
  const values = () => q(`return JSON.stringify({ Corner: [panel.querySelector('input[aria-label="Corner"]').value], Padding: [panel.querySelector('input[data-design="padY"]').value, panel.querySelector('input[data-design="padX"]').value] });`);
  const pull = async (name, sel, along, dx) => { const [x, y] = fieldBox(sel); mouse(S, 'move', x + along, y); await pause(80); drag(S, [x + along, y], [x + along + dx, y], { steps: 8, holdMs: 60 }); await pause(200); const v = values(), r = SC[name].rows; add(`Pull, ${name}: ${r.Corner[0]}, ${r.Padding.join(' ')}`, v.Corner[0] === r.Corner[0] && v.Padding.join() === r.Padding.join(), JSON.stringify(v)); };
  // Along the field, as the read: its left at 788 for Corner and the second Padding, 694 for the first.
  await pull('corner, 862, right 30, no focus first', '.st-corner-field', 862 - 788, 30);
  await pull('corner, 862, left 10', '.st-corner-field', 862 - 788, -10);
  await pull('corner, 871 on the edge, right 30', '.st-corner-field', 871 - 788, 30);
  await pull('corner, 830 on the text, right 30', '.st-corner-field', 830 - 788, 30);
  await pull('padding 1, 769, right 30', '.st-pad', 769 - 694, 30);
  await pull('padding 1, 776 on the edge, right 30', '.st-pad', 776 - 694, 30);
  await pull('padding 1, 745 on the text, right 30', '.st-pad', 745 - 694, 30);
  await pull('padding 2, 863, right 30', '.st-pad:nth-child(2)', 863 - 788, 30);
  await pull('padding 2, 871 on the edge, right 30', '.st-pad:nth-child(2)', 871 - 788, 30);
  add('No <> on Corner or Padding', q(`const c = panel.querySelector('.st-corner-field .bp-vscrub'), p = panel.querySelector('.st-pad .bp-vscrub'); return JSON.stringify(!c.textContent && !p.textContent && !c.children.length && !p.children.length);`), 'a glyph');
  // The last pull left the panel for the video's own frame, and still ended at the right value above.
  for (const [what, sel, along, key, was] of [['Corner', '.st-corner-field', 862 - 788, 'corner', 8], ['Padding', '.st-pad:nth-child(2)', 871 - 788, 'padX', 18]]) {
    const [x, y] = fieldBox(sel);
    drag(S, [x + along, y], [x + along - 5, y], { steps: 4, holdMs: 60 });
    await pause(200);
    const r = q(`const d = () => model().design['${key}']; const pulled = d(); fe.undo(); await sleep(300); return JSON.stringify([pulled, d()]);`);
    add(`A pull on ${what} is one undo step`, r[0] === was - 2 && r[1] === was, JSON.stringify(r));
    await openPanel();
    q(`document.querySelector('[data-btab="Design"]').click(); await sleep(150); return 'true';`);
  }
  mouse(S, 'move', 5, 5);
}

// The four Corner fields: the same pull from anywhere on each, and a press with no pull goes into the field (CAP-T7CORNERS.json, CAP-T7CORNERS2.json).
{
  const read = (n) => JSON.parse(readFileSync(new URL(`../parity/findings/${n}.json`, import.meta.url))).reads;
  const CO = read('CAP-T7CORNERS'), C2 = read('CAP-T7CORNERS2');
  await design([1, 2, 9, 10]);
  press('Solid Stroke');
  press('Individual corner radii');
  const row = () => q(`return JSON.stringify([panel.querySelector('input[aria-label="Corner"]').value, ...[...panel.querySelectorAll('.st-corners input')].map((i) => i.value)]);`);
  const at = (n) => q(`const f = panel.querySelectorAll('.st-corners input')[${n}].getBoundingClientRect(); return JSON.stringify([f.left, f.top + f.height / 2, f.width]);`);
  const pullOn = async (n, along, dx) => { const [x, y] = at(n); mouse(S, 'move', x + along, y); await pause(80); drag(S, [x + along, y], [x + along + dx, y], { steps: 8, holdMs: 60 }); await pause(220); };
  const same = (name, want, extra = '') => { const v = row(); add(`Four Corner fields, ${name}: ${want.join(' ')}`, v.join() === want.join(), `${JSON.stringify(v)} ${extra}`); };
  const box = at(0); add('Four Corner fields: 46 apart', near(at(1)[0] - box[0], 46) && near(at(3)[0] - box[0], 138), JSON.stringify(box));
  for (const [n, name, x0] of [[0, 'top left', 700], [1, 'top right', 746], [2, 'bottom right', 792], [3, 'bottom left', 838]]) {
    await pullOn(n, 16, 30); same(`${name}, its middle`, CO[`${name}, ${x0 + 16}, right 30`].rows.Corner);
    await pullOn(n, 26, 30); same(`${name}, its right`, CO[`${name}, ${x0 + 26}, right 30`].rows.Corner);
    await pullOn(n, 6, 30); same(`${name}, its left`, CO[`${name}, ${x0 + 6}, right 30`].rows.Corner);
    await pullOn(n, 26, -10); same(`${name}, left 10`, CO[`${name}, ${x0 + 26}, left 10`].rows.Corner);
  }
  await design([1, 2, 9, 10]);
  press('Solid Stroke');
  press('Individual corner radii');
  const focusOn = () => q(`return JSON.stringify(document.activeElement.getAttribute('aria-label'));`);
  { const [x, y] = at(0); drag(S, [x + 16, y], [x + 16, y], { steps: 1, holdMs: 40 }); await pause(150); }
  add('Four Corner fields: a press with no pull goes into the field', focusOn() === C2['press, no pull'].panelCss[0].label && row().join() === C2['press, no pull'].rows.Corner.join(), `${focusOn()} ${row()}`);
  q(`const i = document.activeElement; i.value = '5'; i.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150); return 'true';`);
  same('typed', C2['typed 5'].rows.Corner);
  await pullOn(0, 16, 30); same('a pull after that', C2['a pull after that'].rows.Corner);
  add('Four Corner fields: a pull leaves the focus on it', focusOn() === C2['a pull after that'].panelCss[0].label, focusOn());
  await pullOn(1, 16, 38); same('a pull off the field', C2['a pull off the field'].rows.Corner);
  add('Four Corner fields: another pull moves the focus', focusOn() === C2['a pull off the field'].panelCss[0].label, focusOn());
  await pullOn(2, 16, -108); same('a pull below 0', C2['a pull below 0'].rows.Corner);
  const undone = q(`const c = () => model().design.corners.join(); const was = c(); fe.undo(); await sleep(300); return JSON.stringify([was, c()]);`);
  add('Four Corner fields: a pull is one undo step', undone[0] === '17,15,0,0' && undone[1] === '17,0,0,0', JSON.stringify(undone));
  mouse(S, 'move', 5, 5);
}

// The colours on a video: the top row and Reset to theme (CAP-T7COLOR.json to CAP-T7COLOR10.json).
{
  const pop = () => q(`const p = document.getElementById('shape-pop'), c = p.getBoundingClientRect(), at = (x) => { const e = p.querySelector(x); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left - c.left, r.top - c.top, r.width, r.height]; }; const bg = panel.querySelector('button[aria-label="Color"][data-shape-act="bgColor"] i'), st = panel.querySelector('button[aria-label="Color"][data-shape-act="strokeColor"] i'), a = panel.querySelector('[data-shape-act="bgColor"]'), b = panel.querySelector('[data-shape-act="strokeColor"]'); return JSON.stringify({ open: !p.hidden, top: c.top, bottom: c.bottom, h: c.height, strip: at('.sh-tabs button'), plus: at('[data-color-custom]'), bar: at('.sh-opacity'), reset: at('[data-color-reset]'), ring: [...p.querySelectorAll('[data-color-pick]')].filter((i) => i.checked).map((i) => i.dataset.colorPick), n: p.querySelectorAll('[data-color-pick]').length, format: p.querySelector('[data-color-format]')?.value, hex: p.querySelector('[aria-label="Hex"]')?.value, alpha: !!p.querySelector('[aria-label="Alpha"]'), red: p.querySelector('[aria-label="Red"]')?.value, fill: bg && getComputedStyle(bg).backgroundColor, stroke: st && getComputedStyle(st).backgroundColor, under: a?.getBoundingClientRect().bottom, under2: b?.getBoundingClientRect().bottom });`);
  const tap = (sel) => q(`const c = document.querySelector('${sel}'); if (!c) return JSON.stringify('no ${sel}'); c.click(); await sleep(250); return 'true';`);
  const pick = (hex) => tap(`#shape-pop [data-color-pick="${hex}"]`), reset = () => tap('#shape-pop [data-color-reset]'), closePop = () => tap('[data-btab="Design"]');
  const reselect = async () => { q(`fe.select(null); await sleep(150); return 'true';`); await openPanel(); q(`document.querySelector('[data-btab="Design"]').click(); await sleep(150); return 'true';`); };
  const white = 'rgb(255, 255, 255)', black = 'rgb(0, 0, 0)', yellow = 'rgb(255, 207, 90)', none = 'rgba(0, 0, 0, 0)';
  await design([12, 2, 20, 10]); // low enough that the screen's top doesn't stop the colours
  press('Add fill');
  let p = pop(), v = vr();
  add('Colours on a new fill: level with the swatch, 182 tall', near(p.bottom, p.under) && near(p.h, 182), JSON.stringify(p));
  add('The top row: 274 by 32, one choice, Color', nearAll(p.strip || [], [13, 13, 274, 32]) && q(`const t = document.querySelector('.sh-tabs button'); return JSON.stringify(t.getAttribute('role') === 'radio' && t.getAttribute('aria-checked') === 'true' && t.getAttribute('aria-label') === 'Color');`), JSON.stringify(p.strip));
  add('The swatches, the bar and Reset below it', nearAll(p.plus, [249, 59, 34, 34], 1.5) && near(p.bar[1], 110, 4) && nearAll(p.reset, [11, 143, 278, 28], 1), JSON.stringify(p));
  add('The swatch framed while they are open, with Remove color', q(`const c = panel.querySelector('.st-color'); return JSON.stringify(c.classList.contains('is-open') && getComputedStyle(c.querySelector('.st-color-x')).opacity === '1');`));
  add('White ringed, white on the block', p.ring.join() === '#FFFFFF' && v.bg === white && p.fill === white, JSON.stringify([p.ring, v.bg, p.fill]));
  const first = p;
  pick('#FFCF5A'); p = pop(); v = vr();
  add('A swatch: on the block, ringed, the same place', v.bg === yellow && p.ring.join() === '#FFCF5A' && p.fill === yellow && near(p.top, first.top), JSON.stringify([v.bg, p]));
  const pressed = q(`const was = JSON.stringify(fe.model); document.querySelector('.sh-tabs button').click(); await sleep(200); return JSON.stringify(JSON.stringify(fe.model) === was && !document.getElementById('shape-pop').hidden);`);
  add('A press on the top row changes nothing', pressed);
  reset(); p = pop(); v = vr();
  add('Reset: 116 tall, the bottom held', near(p.h, 116) && near(p.bottom, first.bottom), JSON.stringify(p));
  add('Reset: no bar, no Reset, nothing ringed', !p.bar && !p.reset && !p.ring.length, JSON.stringify(p));
  add('Reset: the swatch black, the block white', p.fill === black && v.bg === white, JSON.stringify([p.fill, v.bg]));
  pick('#FFCF5A'); p = pop();
  add('A swatch after Reset grows around the middle', near(p.h, 182) && near(p.top, first.top + 33), JSON.stringify(p));
  const grown = p;
  reset(); p = pop();
  add('Reset from there holds that bottom', near(p.h, 116) && near(p.bottom, grown.bottom), JSON.stringify(p));
  closePop(); p = pop();
  add('The Design tab closes them, the swatch stays black', !p.open && p.fill === black, JSON.stringify(p));
  add('And the frame goes', q(`return JSON.stringify(!panel.querySelector('.st-color.is-open'));`));
  q(`panel.querySelector('[data-shape-act="bgColor"]').click(); await sleep(200); return 'true';`); p = pop();
  add('Open again: as Reset left them, level with the swatch', near(p.h, 116) && near(p.bottom, p.under) && !p.reset, JSON.stringify(p));
  const plain = p;
  tap('#shape-pop [data-color-custom]'); p = pop();
  add('Custom color with nothing picked: Hex at #000000, no Alpha, no bar, no Reset', p.format === 'hex' && p.hex === '#000000' && !p.alpha && !p.bar && !p.reset, JSON.stringify(p));
  add('Six swatches, the sixth ringed, around the middle', p.n === 6 && p.ring.length === 1 && near(p.h, 434) && near(p.top + p.h / 2, plain.top + plain.h / 2), JSON.stringify(p));
  closePop(); press('Remove color'); press('Add fill'); p = pop(); v = vr();
  add('Add fill after a Reset: no fill, a black swatch, nothing picked', v.bg === none && p.fill === black && !p.reset && near(p.h, 116), JSON.stringify([v.bg, p]));
  await reselect(); p = pop(); v = vr();
  add('Selected again: still no fill, a white swatch', v.bg === none && p.fill === white, JSON.stringify([v.bg, p.fill]));
  q(`panel.querySelector('[data-shape-act="bgColor"]').click(); await sleep(200); return 'true';`); p = pop();
  add('Its colours: white ringed, with Reset', p.ring.join() === '#FFFFFF' && !!p.reset, JSON.stringify(p));
  await design([1, 2, 9, 10]);
  press('Add fill'); closePop(); press('Remove color'); press('Add fill'); p = pop(); v = vr();
  add('Add fill again with no Reset: white, with Reset', v.bg === white && !!p.reset && p.ring.join() === '#FFFFFF', JSON.stringify([v.bg, p]));
  pick('#FFCF5A'); closePop(); press('Remove color'); press('Add fill'); p = pop(); v = vr();
  add('Remove color keeps the colour for the next fill', v.bg === yellow && p.ring.join() === '#FFCF5A', JSON.stringify([v.bg, p.ring]));
  reset(); p = pop(); v = vr();
  add('Reset once more: white', v.bg === white && p.fill === black, JSON.stringify([v.bg, p.fill]));
  await reselect(); p = pop(); v = vr();
  add('Selected again after Reset: white, a white swatch', v.bg === white && p.fill === white, JSON.stringify([v.bg, p.fill]));
  q(`panel.querySelector('[data-shape-act="bgColor"]').click(); await sleep(200); return 'true';`); p = pop();
  add('Its colours: white ringed, with Reset, the bar', p.ring.join() === '#FFFFFF' && !!p.reset && !!p.bar, JSON.stringify(p));
  closePop(); press('Remove color'); press('Add fill'); v = vr();
  add('And Remove, Add fill after that: white', v.bg === white, v.bg);
  pick('#B564F7'); tap('#shape-pop [data-color-custom]'); p = pop();
  add('Custom color on a pick: RGB, Alpha, the bar, Reset', p.format === 'rgb' && p.red === '181' && p.alpha && !!p.bar && !!p.reset && near(p.h, 501), JSON.stringify(p));
  const big = p;
  reset(); p = pop(); v = vr();
  add('Reset in Custom color: back to the swatches, 39 lower', near(p.h, 116) && near(p.bottom, big.bottom + 39) && p.plus && v.bg === white, JSON.stringify(p));
  // Twice more on the oracle, and again from where that left it: the swatch row 424 below its place in Custom color, each time (CAP-T7RESET.json, CAP-T7RESET2.json).
  const RS = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T7RESET.json', import.meta.url))).reads, colorTop = (r) => r.panelCss.find((e) => e.label === 'Color').box[1];
  pick('#B564F7'); tap('#shape-pop [data-color-custom]'); const big2 = pop();
  add('Custom color again, from there', near(big2.top, big.top + colorTop(RS['custom again']) - colorTop(RS.custom)), JSON.stringify([big.top, big2.top]));
  reset(); p = pop();
  add('Reset in Custom color again: the same move', near(p.bottom, big2.bottom + 39) && near(p.top - big2.top, colorTop(RS['reset in custom again']) - colorTop(RS['custom again'])), JSON.stringify([big2.bottom, p.bottom, p.top]));
  const undone = q(`fe.undo(); await sleep(300); return JSON.stringify({ open: !document.getElementById('shape-pop').hidden, bg: model().design.bgColor });`);
  add('Undo: the colour back, the colours closed', !undone.open && undone.bg === 'rgb(181, 100, 247)', JSON.stringify(undone));

  await design([1, 2, 9, 10]);
  press('Solid Stroke');
  q(`panel.querySelector('[data-shape-act="strokeColor"]').click(); await sleep(200); return 'true';`); p = pop(); v = vr();
  add('A stroke\'s colours: no top row, no bar, Reset, white ringed', !p.strip && !p.bar && !!p.reset && p.ring.join() === '#FFFFFF' && near(p.h, 108) && near(p.bottom, p.under2), JSON.stringify(p));
  const strokeFirst = p;
  pick('#FFCF5A'); p = pop(); v = vr();
  add('A swatch on the stroke, still no bar', v.border.includes(yellow) && !p.bar && !!p.reset && p.stroke === yellow, JSON.stringify([v.border, p]));
  reset(); p = pop(); v = vr();
  add('Reset: the stroke white, the swatch black, the bottom held', v.border.includes(white) && p.stroke === black && !p.reset && near(p.bottom, strokeFirst.bottom), JSON.stringify([v.border, p]));
  closePop(); press('Add fill'); p = pop(); v = vr();
  add('Add fill after that: the stroke goes black', v.border.includes(black) && p.stroke === black, JSON.stringify([v.border, p.stroke]));
  await design([1, 2, 9, 10]);
  press('Solid Stroke');
  q(`panel.querySelector('[data-shape-act="strokeColor"]').click(); await sleep(200); return 'true';`);
  reset(); closePop(); await reselect(); p = pop(); v = vr();
  add('Selected again after a stroke\'s Reset: white', v.border.includes(white) && p.stroke === white, JSON.stringify([v.border, p.stroke]));

  await design([1, 2, 9, 10]);
  press('Add fill'); pick('#FFCF5A'); closePop();
  q(`fe.setBp('mobile'); await sleep(400); return 'true';`);
  q(`panel.querySelector('[data-shape-act="bgColor"]').click(); await sleep(200); return 'true';`); p = pop();
  add('A phone: desktop\'s colour flows down, with Reset and the bar', p.ring.join() === '#FFCF5A' && !!p.reset && !!p.bar && !!p.strip, JSON.stringify(p));
  reset(); p = pop();
  add('Reset on a phone: the same as on desktop', p.fill === black && !p.reset, JSON.stringify(p));
  closePop();
  q(`fe.setBp('desktop'); await sleep(400); return 'true';`); p = pop();
  add('Desktop keeps its colour', p.fill === yellow, JSON.stringify(p.fill));
  q(`fe.setBp('mobile'); await sleep(400); return 'true';`); p = pop();
  add('The phone keeps its Reset', p.fill === black, JSON.stringify(p.fill));
  q(`fe.setBp('desktop'); await sleep(400); return 'true';`);
}

// An Embed block's Custom thumbnail, for a video link only. Ours: the oracle's embedded-video thumbnail was not read.
{
  const eid = 'probe-embed-thumb';
  const e = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'); const block = () => document.getElementById('site-frame').contentDocument.querySelector('.fe-block-${eid}'); const model = () => fe.model.sections[1].blocks.find((b) => b.id === '${eid}'); const sw = () => panel.querySelector('input[aria-label="Custom thumbnail"]'); const setUrl = async (u) => { const i = panel.querySelector('input[data-content="embedUrl"]'); i.focus(); i.value = u; i.dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); }; ${body} })()`);
  e(`if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); } const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = [{ id: '${eid}', type: 'embed', layout: { desktop: { area: [1, 2, 13, 14], z: 50, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 9, 10], z: 50, justify: 'flex-start', align: 'flex-start' } } }]; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await sleep(400); fe.select(s.id, '${eid}'); await sleep(200); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(250); document.querySelector('[data-btab="Content"]')?.click(); await sleep(100); return 'true';`);
  await settle();
  const off0 = e(`return JSON.stringify({ disabled: sw()?.disabled, tip: panel.textContent.includes('Only available for embedded videos.') });`);
  add('Embed, no link: the thumbnail switch is off', off0.disabled === true && off0.tip, JSON.stringify(off0));
  const yt = e(`await setUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'); return JSON.stringify({ disabled: sw()?.disabled, tip: panel.textContent.includes('Only available for embedded videos.'), invalid: !!model().embedInvalid, frame: block().querySelector('.fe-embed-video iframe')?.getAttribute('src') });`);
  add('Embed, a YouTube link: the switch is on offer', yt.disabled === false && !yt.tip && !yt.invalid && /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/.test(yt.frame || ''), JSON.stringify(yt));
  add('Embed thumbnail on: the Add an Image box', e(`sw().click(); await sleep(300); return JSON.stringify(model().embedThumb === true && !!panel.querySelector('[data-embed-act="thumb"][aria-label="Add an Image"]') && !!panel.querySelector('input[data-embed-thumb-file]'));`));
  const shot = e(`const c = document.createElement('canvas'); c.width = 16; c.height = 9; const blob = await new Promise((res) => c.toBlob(res)); const dt = new DataTransfer(); dt.items.add(new File([blob], 't.png', { type: 'image/png' })); const input = panel.querySelector('input[data-embed-thumb-file]'); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); for (let i = 0; i < 30 && !model().embedThumbSrc; i++) await sleep(100); await sleep(300); const t = block().querySelector('.fe-embed-thumb'), img = t?.querySelector('img'), play = t?.querySelector('.fe-embed-play'), r = (x) => x?.getBoundingClientRect(); return JSON.stringify({ img: !!img?.getAttribute('src')?.startsWith('data:image/'), panelPic: !!panel.querySelector('.bp-pic-img'), play: !!play, over: !!play && r(play).left >= r(img).left && r(play).right <= r(img).right && r(play).top >= r(img).top && r(play).bottom <= r(img).bottom, noFrame: !block().querySelector('iframe') });`);
  add('Embed: a picked PNG shows on the canvas over a play mark', shot.img && shot.panelPic && shot.play && shot.over && shot.noFrame, JSON.stringify(shot));
  const swapped = e(`document.getElementById('preview').click(); await sleep(350); block().querySelector('.fe-embed-thumb').click(); await sleep(200); const f = block().querySelector('.fe-embed-video iframe'); const out = { frame: f?.getAttribute('src') || null, thumb: !!block().querySelector('.fe-embed-thumb') }; document.getElementById('preview').click(); await sleep(350); return JSON.stringify(out);`);
  add('Embed preview: a press swaps the player in', /autoplay=1/.test(swapped.frame || '') && !swapped.thumb, JSON.stringify(swapped));
  e(`fe.select(fe.model.sections[1].id, '${eid}'); await sleep(200); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(250); document.querySelector('[data-btab="Content"]')?.click(); await sleep(100); return 'true';`);
  const other = e(`await setUrl('https://example.com'); return JSON.stringify({ disabled: sw()?.disabled, checked: sw()?.checked, tip: panel.textContent.includes('Only available for embedded videos.'), invalid: !!model().embedInvalid, thumb: !!block().querySelector('.fe-embed-thumb') });`);
  add('Embed, https://example.com: the switch stays off', other.disabled === true && !other.checked && other.tip && other.invalid && !other.thumb, JSON.stringify(other));
  // A post link plays in the service's own post player (embed-posts.js, ours); a profile is no post.
  const post = e(`await setUrl('https://www.instagram.com/p/C1a2b3/'); const f = block().querySelector('.fe-embed-video iframe'); const out = { src: f?.getAttribute('src') || null, title: f?.getAttribute('title') || null, style: block().querySelector('.fe-embed-video')?.getAttribute('style') || '', invalid: !!model().embedInvalid }; await setUrl('https://www.instagram.com/someone/'); out.profile = !!model().embedInvalid; out.profileFrame = !!block().querySelector('.fe-embed-video iframe'); return JSON.stringify(out);`);
  add("Embed, an Instagram post link: Instagram's post player, 540 px; a profile asks for a valid URL", post.src === 'https://www.instagram.com/p/C1a2b3/embed' && post.title === 'Instagram post' && post.style.includes('height:540px') && !post.invalid && post.profile && !post.profileFrame, JSON.stringify(post));
}

// Published, a YouTube embed with no Custom thumbnail shows its still and loads the player on a press (app/src/embed-still.js);
// Vimeo keeps its frame, and the editor's Preview keeps the YouTube frame. Ours, inferred.
{
  const st = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const was = JSON.parse(JSON.stringify(fe.model)), next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1];
    const lay = (y) => ({ desktop: { area: [1, y, 13, y + 12], z: 50, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, y, 9, y + 8], z: 50, justify: 'flex-start', align: 'flex-start' } });
    s.blocks = [{ id: 'still-yt', type: 'embed', layout: lay(2), embedUrl: 'https://youtu.be/dQw4w9WgXcQ' }, { id: 'still-vm', type: 'embed', layout: lay(16), embedUrl: 'https://vimeo.com/76979871' }]; s.rows = { desktop: 40, mobile: 40 };
    localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next));
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; });
    const d = fr.contentDocument; for (let i = 0; i < 30 && !d.querySelector('#block-still-vm'); i++) await sleep(100);
    const yt = d.querySelector('#block-still-yt'), btn = yt?.querySelector('button[aria-label="Play video"]');
    const out = { found: !!yt, frame: !!yt?.querySelector('iframe'), img: btn?.querySelector('img')?.getAttribute('src') || null, vimeo: d.querySelector('#block-still-vm iframe')?.getAttribute('src') || null };
    btn?.click(); await sleep(200); out.played = yt?.querySelector('iframe')?.getAttribute('src') || null; out.left = !!yt?.querySelector('.fe-embed-thumb'); fr.remove();
    fe.load(next); await sleep(400); document.getElementById('preview').click(); await sleep(350);
    out.preview = document.getElementById('site-frame').contentDocument.querySelector('.fe-block-still-yt iframe')?.getAttribute('src') || null;
    document.getElementById('preview').click(); await sleep(350); fe.load(was); await sleep(400);
    return JSON.stringify(out); })()`);
  add('Published YouTube embed: no player, a Play video button over its still', st.found && !st.frame && st.img === 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', JSON.stringify(st));
  add('Published YouTube embed: a press loads the player, autoplaying', /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/.test(st.played || '') && /autoplay=1/.test(st.played || '') && !st.left, JSON.stringify(st));
  add('Published Vimeo embed: its frame at once', /player\.vimeo\.com\/video\/76979871/.test(st.vimeo || ''), JSON.stringify(st));
  add('Preview: the YouTube embed holds its frame', /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/.test(st.preview || ''), JSON.stringify(st));
}

// A section's Video background gets a Pause button on the published page (app/src/bg-video.js; ours, not read on the oracle).
{
  const bg = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); const rec = new MediaRecorder(c.captureStream(20)); const parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#33a' : '#aa3'; g.fillRect(0, 0, 320, 180); await sleep(60); } await new Promise((res) => { rec.onstop = res; rec.stop(); });
    const src = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(new Blob(parts, { type: 'video/webm' })); });
    const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.bgKind = 'Video'; s.bgVideo = src; delete s.bgFallback; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next));
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; });
    const d = fr.contentDocument; for (let i = 0; i < 40 && !d.querySelector('.section-background-video-toggle'); i++) await sleep(100);
    const sec = d.querySelectorAll('.page-section')[1], v = sec?.querySelector('.section-background-video'), btn = sec?.querySelector(':scope > button.section-background-video-toggle');
    if (!v || !btn) { fr.remove(); return JSON.stringify({ video: !!v, button: !!btn }); }
    for (let i = 0; i < 30 && v.paused; i++) await sleep(100);
    const out = { first: btn.getAttribute('aria-label'), playing: !v.paused, last: sec.lastElementChild === btn, above: +getComputedStyle(btn).zIndex > 0 };
    btn.click(); await sleep(200); out.paused = v.paused; out.second = btn.getAttribute('aria-label'); out.pressed = btn.getAttribute('aria-pressed');
    btn.click(); await sleep(300); out.replayed = !v.paused; out.third = btn.getAttribute('aria-label'); out.unpressed = btn.getAttribute('aria-pressed');
    fr.remove(); return JSON.stringify(out); })()`);
  add('Background video: a Pause button after the content', bg.first === 'Pause' && bg.playing && bg.last && bg.above, JSON.stringify(bg));
  add('Background video: Pause pauses it, the button is Play', bg.paused === true && bg.second === 'Play' && bg.pressed === 'true', JSON.stringify(bg));
  add('Background video: Play plays it again', bg.replayed === true && bg.third === 'Pause' && bg.unpressed === 'false', JSON.stringify(bg));
}

// Below the published page's first section a Video block and an Embed video link (Vimeo: a YouTube one shows its still) wait to load (preload none or metadata,
// loading=lazy); the same blocks in section 1, and every copy on the editor's canvas, load at once.
{
  const lz = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const next = JSON.parse(JSON.stringify(fe.model)); while (next.sections.length < 3) next.sections.push({ ...JSON.parse(JSON.stringify(next.sections[1])), id: 'lz' + next.sections.length, blocks: [] });
    const layout = JSON.parse(JSON.stringify(next.sections.flatMap((s) => s.blocks).find((b) => b.layout)?.layout));
    const vid = (id) => ({ id, type: 'video', layout, video: { src: 'clip.mp4', controls: 'full' } }), emb = (id) => ({ id, type: 'embed', layout, embedUrl: 'https://vimeo.com/76979871' });
    next.sections[0].blocks.push(vid('lzv1'), emb('lze1')); next.sections[1].blocks.push(vid('lzv2')); next.sections[2].blocks.push(emb('lze3'));
    const read = (d) => ({ v1: d.querySelector('#block-lzv1 video')?.getAttribute('preload'), e1: d.querySelector('#block-lze1 iframe')?.getAttribute('loading'), v2: d.querySelector('#block-lzv2 video')?.getAttribute('preload'), e3: d.querySelector('#block-lze3 iframe')?.getAttribute('loading'), found: ['lzv1', 'lze1', 'lzv2', 'lze3'].every((i) => d.querySelector('#block-' + i + ' video, #block-' + i + ' iframe')) });
    localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next));
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; });
    for (let i = 0; i < 30 && !fr.contentDocument.querySelector('#block-lze3'); i++) await sleep(100);
    const page = read(fr.contentDocument); fr.remove();
    fe.load(next); await sleep(400); const canvas = read(document.getElementById('site-frame').contentDocument);
    return JSON.stringify({ page, canvas }); })()`);
  const { page = {}, canvas = {} } = lz || {};
  add('Below the first section: the video waits', page.found && ['none', 'metadata'].includes(page.v2), JSON.stringify(page));
  add('Below the first section: the embed player waits', page.found && page.e3 === 'lazy', JSON.stringify(page));
  add('In the first section both load at once', page.found && page.v1 == null && page.e1 == null, JSON.stringify(page));
  add('The editor canvas loads every player at once', canvas.found && [canvas.v1, canvas.e1, canvas.v2, canvas.e3].every((x) => x == null), JSON.stringify(canvas));
}

// A waiting video without Autoplay or a thumbnail loads its metadata and first picture once scrolled near (app/src/video-view.js;
// ours, inferred): Minimal controls in the third section, none and readyState 0 at load; centred, metadata and a picture.
{
  const nr = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); const rec = new MediaRecorder(c.captureStream(20)); const parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#a33' : '#3aa'; g.fillRect(0, 0, 320, 180); await sleep(60); } await new Promise((res) => { rec.onstop = res; rec.stop(); });
    const src = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(new Blob(parts, { type: 'video/webm' })); });
    const next = JSON.parse(JSON.stringify(fe.model)); while (next.sections.length < 3) next.sections.push({ ...JSON.parse(JSON.stringify(next.sections[1])), id: 'nr' + next.sections.length, blocks: [] });
    const layout = JSON.parse(JSON.stringify(next.sections.flatMap((s) => s.blocks).find((b) => b.layout)?.layout));
    const vid = (id) => ({ id, type: 'video', layout, video: { src, controls: 'minimal', autoPlay: false } });
    next.sections[0].blocks.push(vid('nrv1')); next.sections[2].blocks.push(vid('nrv3'));
    // Two tall sections above, so the third starts well past one screen below the view.
    for (const s of next.sections.slice(0, 2)) s.rows = { desktop: 160, mobile: 160 };
    localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next));
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; });
    const d = fr.contentDocument; for (let i = 0; i < 30 && !d.querySelector('#block-nrv3 video'); i++) await sleep(100);
    const v1 = d.querySelector('#block-nrv1 video'), v3 = d.querySelector('#block-nrv3 video'); if (!v1 || !v3) { fr.remove(); return JSON.stringify({ found: false }); }
    await sleep(500);
    const out = { found: true, top: v3.getBoundingClientRect().top, load: { preload: v3.getAttribute('preload'), ready: v3.readyState }, first0: v1.getAttribute('preload') };
    v3.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(1000); // the page glides (site.css): at once, or 1 s is mid-glide
    out.near = { preload: v3.getAttribute('preload'), ready: v3.readyState, poster: v3.hasAttribute('poster') }; out.first1 = v1.getAttribute('preload');
    fr.remove(); return JSON.stringify(out); })()`);
  const n = nr || {};
  add('Scrolled near: at load the video waits', n.found && n.top > 1800 && n.load?.preload === 'none' && n.load.ready === 0, JSON.stringify(n));
  add('Scrolled near: metadata and a first picture', n.found && n.near?.preload === 'metadata' && n.near.ready >= 1 && !n.near.poster, JSON.stringify(n));
  add('Scrolled near: the first section\'s copy is unchanged', n.found && n.first0 == null && n.first1 == null, JSON.stringify(n));
}

// One soundtrack at a time on the published page (app/src/video-solo.js; ours, inferred): two Video blocks with Mute off
// and a muted autoplay loop. The first starts by a real press (so the frame may play sound), then the second's Play:
// the first pauses, the second plays, and the muted loop plays throughout.
{
  const at = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); const rec = new MediaRecorder(c.captureStream(20)); const parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#3a3' : '#a3a'; g.fillRect(0, 0, 320, 180); await sleep(60); } await new Promise((res) => { rec.onstop = res; rec.stop(); });
    const src = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(new Blob(parts, { type: 'video/webm' })); });
    const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[0], base = next.sections.flatMap((x) => x.blocks).find((b) => b.layout)?.layout;
    const vid = (id, col, video) => { const layout = JSON.parse(JSON.stringify(base)); layout.desktop = { ...layout.desktop, area: [col, 2, col + 7, 10] }; return { id, type: 'video', layout, video: { src, controls: 'minimal', loop: true, ...video } }; };
    s.blocks = [vid('soloa', 2, { muted: false, autoPlay: false }), vid('solob', 9, { muted: false, autoPlay: false }), vid('soloc', 16, { muted: true, autoPlay: true })]; s.rows = { desktop: 40, mobile: 40 };
    localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next));
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px;z-index:2147483647'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; }); window.__solo = fr;
    const d = fr.contentDocument; for (let i = 0; i < 40 && d.querySelectorAll('.sqs-block-video video').length < 3; i++) await sleep(100);
    const a = d.querySelector('#block-soloa video'), cv = d.querySelector('#block-soloc video'); if (!a || !cv) return JSON.stringify(null);
    for (let i = 0; i < 30 && (a.readyState < 2 || cv.paused); i++) await sleep(100);
    const r = a.closest('.native-video-player').getBoundingClientRect(), o = fr.getBoundingClientRect(); return JSON.stringify([o.left + r.left + r.width / 2, o.top + r.top + r.height / 2]); })()`);
  if (at) { mouse(S, 'move', at[0], at[1]); await pause(60); mouse(S, 'down', at[0], at[1], { buttons: 1 }); await pause(40); mouse(S, 'up', at[0], at[1]); await pause(400); }
  const solo = at && evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const fr = window.__solo, d = fr.contentDocument, [a, b, c] = ['soloa', 'solob', 'soloc'].map((i) => d.querySelector('#block-' + i + ' video'));
    for (let i = 0; i < 20 && a.paused; i++) await sleep(50);
    const out = { aFirst: !a.paused && !a.muted, cFirst: !c.paused && c.muted, bFirst: b.paused };
    b.closest('.native-video-player').querySelector('[data-vp="play"]').click(); for (let i = 0; i < 20 && b.paused; i++) await sleep(50); await sleep(200);
    Object.assign(out, { aPaused: a.paused, bPlaying: !b.paused && !b.muted, cPlaying: !c.paused });
    fr.remove(); delete window.__solo; return JSON.stringify(out); })()`);
  if (!at) evalJs(S, `(() => { window.__solo?.remove(); return 'true'; })()`);
  const s = solo || {};
  add('Solo: the first video plays with sound', s.aFirst === true && s.bFirst === true, JSON.stringify(s));
  add('Solo: the second\'s Play pauses the first', s.aPaused === true && s.bPlaying === true, JSON.stringify(s));
  add('Solo: a muted autoplay loop keeps playing', s.cFirst === true && s.cPlaying === true, JSON.stringify(s));
}

// A published video left part way offers to resume on the next visit (app/src/video-resume.js; ours, inferred): a Full
// controls clip over 25 s played to 12 s and paused, the page reloaded: 'Resume from 0:12' and 'Start over'; Resume
// seeks there and plays; once it has ended a reload offers nothing.
{
  const rs = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const c = document.createElement('canvas'); c.width = 160; c.height = 90; const g = c.getContext('2d'); const rec = new MediaRecorder(c.captureStream(10), { videoBitsPerSecond: 100000 }); const parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start(); for (let i = 0; i < 270; i++) { g.fillStyle = i % 2 ? '#a3a' : '#3aa'; g.fillRect(0, 0, 160, 90); await sleep(100); } await new Promise((res) => { rec.onstop = res; rec.stop(); });
    const src = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(new Blob(parts, { type: 'video/webm' })); });
    for (const k of Object.keys(localStorage)) if (k.startsWith('fe-video-place:')) localStorage.removeItem(k);
    const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[0], layout = JSON.parse(JSON.stringify(next.sections.flatMap((x) => x.blocks).find((b) => b.layout)?.layout));
    s.blocks = [{ id: 'resumev', type: 'video', layout, video: { src, controls: 'full', autoPlay: false, loop: false, muted: true } }]; s.rows = { desktop: 40, mobile: 40 };
    localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next));
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; });
    const video = async () => { let v = null; for (let i = 0; i < 40 && !(v = fr.contentDocument.querySelector('#block-resumev video')); i++) await sleep(100); if (v) for (let i = 0; i < 30 && v.readyState < 1; i++) await sleep(100); return v; };
    const reload = async () => { await new Promise((res) => { fr.onload = res; fr.contentWindow.location.reload(); }); const v = await video(); await sleep(400); return v; };
    const named = (t) => [...fr.contentDocument.querySelectorAll('#block-resumev button')].find((b) => b.textContent.trim() === t) || null;
    const known = async (v) => { if (!Number.isFinite(v.duration)) { v.currentTime = 1e9; for (let i = 0; i < 60 && !Number.isFinite(v.duration); i++) await sleep(50); } return v.duration; };
    let v = await video(); if (!v) { fr.remove(); return JSON.stringify(null); }
    v.muted = true; const out = { d: await known(v) };
    v.currentTime = 11.8; for (let i = 0; i < 40 && v.seeking; i++) await sleep(50);
    await v.play().catch(() => {}); for (let i = 0; i < 150 && v.currentTime < 12; i++) await sleep(20); v.pause(); out.left = v.currentTime; await sleep(300);
    v = await reload(); const d = fr.contentDocument, go = named('Resume from 0:12'), over = named('Start over');
    out.resume = !!go; out.over = !!over; out.focus = d.activeElement === go || d.activeElement === over; out.polite = d.querySelector('#block-resumev [aria-live="polite"]')?.textContent || null;
    if (go) { go.click(); for (let i = 0; i < 100 && (v.paused || v.seeking); i++) await sleep(30); out.at = v.currentTime; out.playing = !v.paused; }
    v.muted = true; v.currentTime = 1e9; for (let i = 0; i < 100 && !v.ended; i++) await sleep(50); out.ended = v.ended; await sleep(300);
    await reload(); out.after = [...fr.contentDocument.querySelectorAll('#block-resumev button')].some((b) => /^Resume from/.test(b.textContent.trim()));
    fr.remove(); return JSON.stringify(out); })()`);
  const r = rs || {};
  add('Resume: a clip over 25 s, left at 12 s', r.d > 25 && r.left >= 12 && r.left < 13, JSON.stringify(r));
  add('Resume: the reload offers Resume from 0:12 and Start over', r.resume === true && r.over === true && r.focus === false && !!r.polite, JSON.stringify(r));
  add('Resume: a press seeks to 0:12 and plays', r.playing === true && Math.abs(r.at - 12) <= 0.5, JSON.stringify(r));
  add('Resume: once it has ended a reload offers nothing', r.ended === true && r.after === false, JSON.stringify(r));
}

// A video the visitor started keeps playing in a corner player when scrolled away (app/src/video-mini.js; ours,
// inferred): a Video block started by its Play button, the page scrolled 3000 px past: it plays on inside .fe-video-dock
// at the window's bottom right; Close pauses it and puts it back; scrolled back while playing it returns playing. An
// autoplaying video beside it gets no dock.
{
  const mn = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); const rec = new MediaRecorder(c.captureStream(20)); const parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#33a' : '#aa3'; g.fillRect(0, 0, 320, 180); await sleep(60); } await new Promise((res) => { rec.onstop = res; rec.stop(); });
    const src = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(new Blob(parts, { type: 'video/webm' })); });
    const next = JSON.parse(JSON.stringify(fe.model)); while (next.sections.length < 6) next.sections.push({ ...JSON.parse(JSON.stringify(next.sections[1] || next.sections[0])), id: 'mn' + next.sections.length, blocks: [] });
    const base = next.sections.flatMap((x) => x.blocks).find((b) => b.layout)?.layout;
    const vid = (id, col, video) => { const layout = JSON.parse(JSON.stringify(base)); layout.desktop = { ...layout.desktop, area: [col, 2, col + 7, 10] }; return { id, type: 'video', layout, video: { src, controls: 'minimal', loop: true, muted: true, ...video } }; };
    next.sections[0].blocks = [vid('minia', 2, { autoPlay: false }), vid('minib', 12, { autoPlay: true })]; next.sections[0].rows = { desktop: 40, mobile: 40 };
    for (const s of next.sections.slice(1)) s.rows = { desktop: 160, mobile: 160 };
    localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next));
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; });
    const d = fr.contentDocument, w = fr.contentWindow; for (let i = 0; i < 40 && d.querySelectorAll('.sqs-block-video video').length < 2; i++) await sleep(100);
    const a = d.querySelector('#block-minia video'), b = d.querySelector('#block-minib video'); if (!a || !b) { fr.remove(); return JSON.stringify(null); }
    for (let i = 0; i < 30 && (a.readyState < 2 || b.paused); i++) await sleep(100);
    const at = () => { const k = d.querySelector('.fe-video-dock'); if (!k || k.hidden) return null; const r = k.getBoundingClientRect(); return { right: d.documentElement.clientWidth - r.right, bottom: d.documentElement.clientHeight - r.bottom, width: r.width, holds: a.closest('.fe-video-dock') === k, b: !!b.closest('.fe-video-dock') }; };
    const play = async () => { a.closest('.native-video-player').querySelector('[data-vp="play"]').click(); for (let i = 0; i < 20 && a.paused; i++) await sleep(50); };
    const out = {};
    await play(); out.started = !a.paused;
    w.scrollTo(0, 3000); await sleep(800);
    out.away = { paused: a.paused, dock: at(), bDocked: !!b.closest('.fe-video-dock'), docks: d.querySelectorAll('.fe-video-dock video').length };
    d.querySelector('.fe-video-dock [data-dock="close"]')?.click(); await sleep(300);
    out.closed = { paused: a.paused, home: !!a.closest('#block-minia .native-video-player'), dock: at() };
    w.scrollTo(0, 0); await sleep(500); await play(); w.scrollTo(0, 3000); await sleep(800); out.again = !!at()?.holds;
    w.scrollTo(0, 0); await sleep(800);
    out.back = { paused: a.paused, home: !!a.closest('#block-minia .native-video-player'), dock: at() };
    fr.remove(); return JSON.stringify(out); })()`);
  const m = mn || {}, k = m.away?.dock;
  add('Corner player: started by Play, scrolled 3000 px, plays on', m.started === true && m.away?.paused === false && k?.holds === true, JSON.stringify(m));
  add('Corner player: 320 wide at the bottom right', !!k && near(k.width, 320, 1) && near(k.right, 16, 2) && near(k.bottom, 16, 2), JSON.stringify(k));
  add('Corner player: an autoplaying video gets no dock', m.away?.bDocked === false && m.away?.docks === 1, JSON.stringify(m.away));
  add('Corner player: Close pauses it and puts it back', m.closed?.paused === true && m.closed.home === true && !m.closed.dock, JSON.stringify(m.closed));
  add('Corner player: scrolled back it returns playing', m.again === true && m.back?.paused === false && m.back.home === true && !m.back.dock, JSON.stringify(m));
}

// Times in a published Video's Description jump the video there (app/src/video-chapters.js; ours): a 100 s clip whose
// Description is '0:00 Intro', '1:30 Chorus', 'see (2:05)': a press on '1:30' seeks to 90 s and plays; 2:05, past the
// end, is plain text once the length is known; the two named lines draw chapter ticks on Seek.
{
  const ch = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const n = 8000 * 100, wav = new DataView(new ArrayBuffer(44 + n)), put = (o, t) => [...t].forEach((c, i) => wav.setUint8(o + i, c.charCodeAt(0)));
    put(0, 'RIFF'); wav.setUint32(4, 36 + n, true); put(8, 'WAVEfmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true); wav.setUint32(24, 8000, true); wav.setUint32(28, 8000, true); wav.setUint16(32, 1, true); wav.setUint16(34, 8, true); put(36, 'data'); wav.setUint32(40, n, true); for (let i = 0; i < n; i++) wav.setUint8(44 + i, 128);
    const src = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(new Blob([wav.buffer], { type: 'audio/wav' })); });
    for (const k of Object.keys(localStorage)) if (k.startsWith('fe-video-place:')) localStorage.removeItem(k);
    const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[0], layout = JSON.parse(JSON.stringify(next.sections.flatMap((x) => x.blocks).find((b) => b.layout)?.layout));
    s.blocks = [{ id: 'chapv', type: 'video', layout, description: '0:00 Intro\\n1:30 Chorus\\nsee (2:05)', video: { src, controls: 'full', autoPlay: false, loop: false, muted: true } }]; s.rows = { desktop: 40, mobile: 40 };
    localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next));
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; });
    const d = fr.contentDocument; let v = null; for (let i = 0; i < 40 && !(v = d.querySelector('#block-chapv video')); i++) await sleep(100); if (!v) { fr.remove(); return JSON.stringify(null); }
    for (let i = 0; i < 40 && !(v.duration > 0); i++) await sleep(100); await sleep(100);
    const out = { d: v.duration, buttons: [...d.querySelectorAll('#block-chapv .fe-chapter')].map((b) => b.textContent), ticks: !!d.querySelector('#block-chapv .vp-seek')?.style.getPropertyValue('--vp-ticks') };
    const go = [...d.querySelectorAll('#block-chapv .fe-chapter')].find((b) => b.textContent === '1:30');
    if (go) { go.click(); for (let i = 0; i < 100 && (v.paused || v.seeking); i++) await sleep(30); out.at = v.currentTime; out.paused = v.paused; }
    fr.remove(); return JSON.stringify(out); })()`);
  const c = ch || {};
  add('Chapters: a 100 s clip, 0:00 and 1:30 are buttons, 2:05 text', near(c.d, 100, 1) && JSON.stringify(c.buttons) === '["0:00","1:30"]', JSON.stringify(c));
  add('Chapters: pressing 1:30 seeks to 90 s and plays', c.paused === false && c.at >= 90 && c.at < 91, JSON.stringify(c));
  add('Chapters: two named lines draw ticks on Seek', c.ticks === true, JSON.stringify(c));
}

// A published Button to a YouTube video plays it in a lightbox over the page (app/src/video-link.js; ours): the Embed
// block's player address, autoplaying from the link's t=; the page stays; Escape ends it and the focus is back on the
// Button. The same Button set to open in a new tab opens no lightbox (the test stops that tab).
{
  const vl = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const page = async (newTab) => {
      const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[0], layout = JSON.parse(JSON.stringify(next.sections.flatMap((x) => x.blocks).find((b) => b.layout)?.layout));
      s.blocks = [{ id: 'vlink', type: 'button', layout, label: 'Watch', href: 'https://youtu.be/abc123?t=42', newTab }]; s.rows = { desktop: 40, mobile: 40 };
      localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(next));
      const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; fr.src = 'page.html?saved'; document.body.append(fr); await new Promise((res) => { fr.onload = res; });
      const d = fr.contentDocument, w = fr.contentWindow; let a = null; for (let i = 0; i < 40 && !(a = d.querySelector('#block-vlink a.sqs-block-button-element')); i++) await sleep(100);
      return { fr, d, w, a };
    };
    const out = {};
    { const { fr, d, w, a } = await page(false); if (!a) { fr.remove(); return JSON.stringify(null); }
      const at = w.location.href; a.focus(); a.click(); await sleep(200);
      const box = d.querySelector('[role="dialog"]');
      out.src = box?.querySelector('iframe')?.getAttribute('src') || null; out.stayed = w.location.href === at;
      d.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(100);
      out.gone = !d.querySelector('[role="dialog"]'); out.focus = d.activeElement === a; fr.remove(); }
    { const { fr, d, w, a } = await page(true); if (!a) { fr.remove(); return JSON.stringify(out); }
      w.addEventListener('click', (e) => { out.newTabLeft = !e.defaultPrevented; e.preventDefault(); });
      a.click(); await sleep(200); out.newTabDialog = !!d.querySelector('[role="dialog"]'); fr.remove(); }
    return JSON.stringify(out); })()`);
  const v = vl || {};
  add('Video link: a Button to YouTube opens a player dialog', /^https:\/\/www\.youtube-nocookie\.com\/embed\/abc123\?/.test(v.src || '') && /[?&]start=42\b/.test(v.src) && /[?&]autoplay=1\b/.test(v.src), JSON.stringify(v));
  add('Video link: the page stays where it is', v.stayed === true, JSON.stringify(v));
  add('Video link: Escape ends it, the focus is on the Button', v.gone === true && v.focus === true, JSON.stringify(v));
  add('Video link: a new-tab Button opens no dialog', v.newTabDialog === false && v.newTabLeft === true, JSON.stringify(v));
}

// trim: a Video block's Start at and End at (video-trim.js; ours, not read on the oracle). A 10 s clip the page records
// itself, Start at 0:02 and End at 0:05, Loop off: Preview plays those three seconds and the time reads the part alone.
add('trim: parseTime and formatTime', parseTime('1:05') === 65 && formatTime(3725) === '1:02:05', `${parseTime('1:05')} ${formatTime(3725)}`);
{
  const tid = 'probe-video-trim';
  const t = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'); const block = () => document.getElementById('site-frame').contentDocument.querySelector('.fe-block-${tid}'); const model = () => fe.model.sections[1].blocks.find((b) => b.id === '${tid}'); const box = (k) => panel.querySelector('[data-video-trim="' + k + '"]'); const type = async (k, x) => { const i = box(k); i.focus(); i.value = x; i.dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); }; ${body} })()`);
  const rows = t(`if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await sleep(350); }
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); const rec = new MediaRecorder(c.captureStream(20)); const parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start(); const t0 = performance.now(); for (let i = 0; performance.now() - t0 < 10300; i++) { g.fillStyle = 'hsl(' + (i * 7 % 360) + ' 60% 50%)'; g.fillRect(0, 0, 320, 180); await sleep(50); } await new Promise((res) => { rec.onstop = res; rec.stop(); });
    const src = URL.createObjectURL(new Blob(parts, { type: 'video/webm' }));
    const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = [{ id: '${tid}', type: 'video', layout: { desktop: { area: [1, 2, 13, 14], z: 50, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 9, 10], z: 50, justify: 'flex-start', align: 'flex-start' } }, video: { src, name: 'ten.webm', length: '0:10', controls: 'full', autoPlay: false, loop: false } }]; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await sleep(400);
    fe.select(s.id, '${tid}'); await sleep(200); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(250); document.querySelector('[data-btab="Content"]')?.click(); await sleep(150);
    return JSON.stringify({ start: !!box('start'), end: !!box('end'), set: panel.querySelectorAll('[data-video-trim-set]').length });`);
  add('trim: Start at and End at rows, each with Set from preview', rows.start && rows.end && rows.set === 2, JSON.stringify(rows));
  const set = t(`await type('start', '0:02'); await type('end', '0:05'); const got = [model().video.start, model().video.end, box('start').value, box('end').value], v = block().querySelector('video'), attrs = [v.dataset.trimStart, v.dataset.trimEnd];
    await type('end', '0:01'); return JSON.stringify({ got, attrs, refused: [box('end').value, model().video.end] });`);
  add('trim: Start at 0:02 and End at 0:05 go on the player', set.got?.join() === '2,5,0:02,0:05' && set.attrs?.join() === '2,5', JSON.stringify(set));
  add('trim: End at 0:01 is refused, the box shows 0:05 again', set.refused?.join() === '0:05,5', JSON.stringify(set));
  const run = t(`document.getElementById('preview').click(); await sleep(400); const p = block().querySelector('.native-video-player'), v = p.querySelector('video'); v.muted = true;
    p.querySelector('[data-vp="play"]').click(); await sleep(150); const first = v.currentTime, playing = !v.paused;
    for (let i = 0; i < 80 && !v.paused; i++) await sleep(100); await sleep(150);
    const out = { first, playing, paused: v.paused, at: v.currentTime, time: p.querySelector('.vp-time')?.textContent ?? null };
    document.getElementById('preview').click(); await sleep(350); return JSON.stringify(out);`);
  add('trim: Preview: Play starts at 0:02', run.playing && near(run.first, 2, 0.3), JSON.stringify(run));
  add('trim: Preview: it pauses by 5.2', run.paused && run.at >= 4.8 && run.at <= 5.2, JSON.stringify(run));
  add('trim: Preview: the time reads 0:03 at its end', /^0:03\b/.test(run.time || ''), JSON.stringify(run));
  const undo = t(`fe.undo(); await sleep(300); return JSON.stringify({ start: model().video?.start ?? null, end: model().video?.end ?? null });`);
  add('trim: one undo takes End at back only', undo.start === 2 && undo.end === null, JSON.stringify(undo));
}

// Stored settings keep the panel's Mute (plain Node): Mute off with Autoplay on is stored off, though the player plays muted;
// with Autoplay off too, the player's button is named Mute.
const vbase = demoModel().sections[0], vlayout = vbase.blocks[0].layout;
const played = (video) => { const h = renderSection({ ...vbase, blocks: [{ id: 'v', layout: vlayout, type: 'video', video: { src: 'clip.mp4', controls: 'full', ...video } }] }, { sections: [] }); const raw = (h.match(/data-config-settings="([^"]*)"/) || [])[1]; return { settings: raw ? JSON.parse(raw.replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null, mute: (h.match(/data-vp="mute" aria-label="([^"]*)"/) || [])[1] }; };
const autoOn = played({ autoPlay: true, muted: false }), autoOff = played({ autoPlay: false, muted: false });
add('Mute off is stored off with Autoplay on', autoOn.settings?.muted === false && autoOn.settings.autoPlay === true, JSON.stringify(autoOn));
add('Mute off and Autoplay off: the button is named Mute', autoOff.mute === 'Mute' && autoOff.settings?.muted === false, JSON.stringify(autoOff));
// The kept volume's stored text (plain Node): read back, refused when unreadable, and volume 0 kept as muted.
const kv = keptVolume('{"v":0.4,"m":false}'), k0 = volumeToKeep(0, false);
add('Kept volume reads { volume: 0.4, muted: false }', kv?.volume === 0.4 && kv.muted === false, JSON.stringify(kv));
add('Kept volume: junk reads as none', keptVolume('junk') === null, JSON.stringify(keptVolume('junk')));
add('Kept volume: 0 is kept as muted', k0.v === 0 && k0.m === true, JSON.stringify(k0));
// The time left's text (plain Node): '-2:37' of 4:00 at 1:23, the plain time off, and a stream's time played alone.
add('Time left: 1:23 of 4:00 reads -2:37', timeShown(83, 240, true, vpTime) === '-2:37', timeShown(83, 240, true, vpTime));
add('Time left off: 1:23 of 4:00 reads 1:23 / 4:00', timeShown(83, 240, false, vpTime) === '1:23 / 4:00', timeShown(83, 240, false, vpTime));
add('Time left: an unknown length reads 1:23', timeShown(83, NaN, true, vpTime) === '1:23', timeShown(83, NaN, true, vpTime));
// The panel's chapter rows (plain Node, app/src/video-chapter-rows.js): each Description line with a time is a row, and a
// row's edit, an added row, a removed row and a sort rewrite only those lines; a row past the clip's end is marked.
{
  const cr = await import('../app/src/video-chapter-rows.js'), chText = 'Intro\n0:00 Start\n1:30 Chorus';
  const rows = cr.chaptersFromText(chText), added = cr.addChapter('0:00 Start', 60, 'Verse'), past = cr.chapterRowsHtml('2:00 End', 60);
  add('Chapter rows: two times read from the Description', JSON.stringify(rows) === JSON.stringify([{ line: 1, t: 0, name: 'Start' }, { line: 2, t: 90, name: 'Chorus' }]), JSON.stringify(rows));
  add('Chapter rows: 1:30 edited to 1:35', cr.setChapter(chText, 1, 95, 'Chorus').endsWith('1:35 Chorus'), cr.setChapter(chText, 1, 95, 'Chorus'));
  add('Chapter rows: Add chapter writes the next line', added === '0:00 Start\n1:00 Verse', added);
  add('Chapter rows: Remove takes its line out', cr.removeChapter(added, 1) === '0:00 Start', cr.removeChapter(added, 1));
  add('Chapter rows: sorted by time', cr.sortChapters('1:00 B\n0:10 A') === '0:10 A\n1:00 B', cr.sortChapters('1:00 B\n0:10 A'));
  add('Chapter rows: a row past the end is marked', /bp-vchap-row is-past/.test(past) && /Chapters/.test(past), past);
}
// The starting speed (plain Node, app/src/video-start-speed.js): the block's speed, the visitor's own kept speed winning,
// a speed not on the player's list read as Normal, and Normal not written into the page.
{
  const ss = await import('../app/src/video-start-speed.js');
  add('starting speed: 1.5x starts at 1.5', ss.startRate({ startRate: 1.5 }, null) === 1.5, String(ss.startRate({ startRate: 1.5 }, null)));
  add('starting speed: the visitor\'s own 0.75 wins', ss.startRate({ startRate: 1.5 }, 0.75) === 0.75, String(ss.startRate({ startRate: 1.5 }, 0.75)));
  add('starting speed: none set is 1', ss.startRate({}, null) === 1, String(ss.startRate({}, null)));
  add('starting speed: 3 is not a player speed, so 1', ss.startRate({ startRate: 3 }, null) === 1, String(ss.startRate({ startRate: 3 }, null)));
  add('starting speed: 1.5x writes data-start-rate', ss.speedAttr({ startRate: 1.5 }) === ' data-start-rate="1.5"' && ss.speedAttr({ startRate: 1 }) === '', JSON.stringify([ss.speedAttr({ startRate: 1.5 }), ss.speedAttr({ startRate: 1 })]));
  let threw = null; try { new Function(ss.START_RATE_SCRIPT); } catch (e) { threw = e.message; }
  add('starting speed: its page script parses', threw === null, threw ?? 'ok');
}
// The Cookie Banner Preview's held-back backgrounds (plain Node, app/src/cookie-preview-bg.js): only a section with a
// linked background video waits, as a video, and its note names the kind.
{
  const cb = await import('../app/src/cookie-preview-bg.js');
  const held = cb.gatedBackgrounds([{ id: 's1', bgKind: 'Video', bgVideoLink: 'https://vimeo.com/1' }, { id: 's2', bgKind: 'Video' }, { id: 's3' }]), note = cb.bgNoteHtml('Videos');
  add('cookie preview backgrounds: only s1 waits, for videos', JSON.stringify(held) === JSON.stringify([{ id: 's1', kind: 'videos' }]), JSON.stringify(held));
  add('cookie preview backgrounds: the note names Videos', note.includes('Background video waits for Videos') && note.includes('role="note"'), note);
}
// A clip uploaded in the Block Editor, then Save and a reload (scout 7 slice 3): the tab kept the clip, not the page, so the
// block and the Block Editor say so in words, with Add a Video, and the failure line says it once. Before the reload the
// clip plays and nothing is said. Keeping the clips is a later step.
{
  const LOST = 'This video was not kept after the page was reloaded. Add it again.';
  goto(S, `${BASE}/index.html`); await pause(1500);
  const R = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'); const fd = () => document.getElementById('site-frame').contentDocument; ${body} })()`);
  const up = R(`const m = JSON.parse(JSON.stringify(fe.model)), layout = { area: [1, 2, 9, 10], z: 1, align: 'center', justify: 'center' };
    m.sections[0].blocks = [{ id: 'keptv', type: 'video', layout: { desktop: layout, mobile: JSON.parse(JSON.stringify(layout)) } }]; fe.load(m); await sleep(300);
    fe.select(m.sections[0].id, 'keptv'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300); panel.querySelector('[data-btab="Content"]')?.click(); await sleep(150);
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'), rec = new MediaRecorder(c.captureStream(20)), parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start();
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#a33' : '#3a3'; g.fillRect(0, 0, 320, 180); await sleep(60); } await new Promise((res) => { rec.onstop = res; rec.stop(); });
    const dt = new DataTransfer(); dt.items.add(new File(parts, 'synthetic clip.webm', { type: 'video/webm' })); const input = panel.querySelector('input[data-video-file]'); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 40 && !fe.model.sections[0].blocks[0].video?.src; i++) await sleep(100); await sleep(300);
    // A clip the page made itself, not through Add a Video, still plays: its address is read and found (video-lost.js).
    const own = URL.createObjectURL(new Blob(parts, { type: 'video/webm' })), mine = JSON.parse(JSON.stringify(fe.model));
    mine.sections[0].blocks.push({ id: 'ownv', type: 'video', layout: { desktop: { area: [10, 2, 18, 10], z: 2, align: 'center', justify: 'center' }, mobile: { area: [1, 11, 9, 19], z: 2, align: 'center', justify: 'center' } }, video: { src: own, name: 'own.webm' } });
    fe.load(mine); await sleep(600);
    const ownPlays = !!fd().querySelector('[data-block-id="ownv"] video') && !fd().querySelector('[data-block-id="ownv"] .fe-video-lost');
    fe.load(JSON.parse(JSON.stringify({ ...mine, sections: mine.sections.map((x, k) => (k ? x : { ...x, blocks: x.blocks.filter((b) => b.id !== 'ownv') })) }))); await sleep(300);
    const said = !!fd().querySelector('[data-block-id="keptv"] .fe-video-lost') || !!panel.querySelector('.bp-vid-lost');
    document.getElementById('save').click(); await sleep(600);
    return JSON.stringify({ src: fe.model.sections[0].blocks[0].video?.src?.slice(0, 5) || null, player: !!fd().querySelector('[data-block-id="keptv"] video'), said, ownPlays });`);
  goto(S, `${BASE}/index.html`); await pause(1800);
  const after = R(`for (let i = 0; i < 30 && !fd()?.querySelector('[data-block-id="keptv"] .fe-video-lost'); i++) await sleep(100);
    const b = fd().querySelector('[data-block-id="keptv"]'), words = b?.querySelector('.fe-video-lost')?.textContent || null, player = !!b?.querySelector('video');
    const line = document.querySelector('.fail-line:not([hidden]) .fail-line-text')?.textContent || null;
    fe.select(fe.model.sections[0].id, 'keptv'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300); panel.querySelector('[data-btab="Content"]')?.click(); await sleep(200);
    return JSON.stringify({ kept: fe.model.sections[0].blocks[0]?.video?.src?.slice(0, 5) || null, words, player, line, panel: panel.querySelector('.bp-vid-lost')?.textContent || null, add: panel.querySelector('[data-video-act="add"]')?.getAttribute('aria-label') || null });`);
  add('Reload: a clip that played says on the block, in the Block Editor and the failure line it was not kept',
    up.src === 'blob:' && up.player && !up.said && up.ownPlays && after.kept === 'blob:' && after.words === LOST && !after.player && after.line === LOST && after.panel === LOST && after.add === 'Add a Video', JSON.stringify({ up, after }));
}
// The rows this check runs. A row added or dropped changes the total, and the check fails until CASES says so; then
// npm run check (check-cases-total) fails until parity/video-check.json is stored again. 101 rows came in from 11-30 to
// 12-04 with the stored file left at 231, and nothing said so.
const CASES = 330;
writeFileSync(new URL('../parity/video-check.json', import.meta.url), JSON.stringify({ pass, total, results }, null, 2) + '\n');
console.log(`\nVideo: ${pass}/${total}${total === CASES ? '' : ` (expected ${CASES} cases)`}`);
console.log(JSON.stringify(heights));
process.exit(total && pass === total && total === CASES ? 0 : 1);
