// T15: a new Text through the real menu, then Stroke, Background, Padding, Corner, Blur and More
// actions in the oracle's order, against parity/findings/BLOCKDESIGN.json.
// Writes parity/block-design-check.json. Usage: FLUID_SURFACE=cdp:<port> npm run block-design-check.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { evalJs, goto, viewport, pause, ensureVisible, mouse, browser, cdp } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/BLOCKDESIGN.json', import.meta.url)));
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail) => { total++; if (ok) pass++; results.push({ what, ok: !!ok }); console.log(`${what.padEnd(46)} ${ok ? 'match' : `DIFF ${detail ?? ''}`}`); };
const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;

ensureVisible(S);
viewport(S, 1600, 1000);
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1800);
const spot = evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await new Promise((res) => setTimeout(res, 350)); const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('.page-section')[1]; sec.scrollIntoView(); await new Promise((res) => setTimeout(res, 200)); const r = sec.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 40, Math.max(o.top + r.top + 30, 120)]); })()`);
const sid = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].id))()`);
mouse(S, 'move', spot[0], spot[1]); await pause(350);
const id = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.querySelector('[data-sc="add-block"]').click(); await sleep(200); document.querySelector('button[data-add="Text"]').click(); await sleep(400); return JSON.stringify(fe.model.sections[1].blocks.at(-1)?.id ?? null); })()`);
const q = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'); const pop = document.getElementById('shape-pop'); const fr = document.getElementById('site-frame'); const block = () => fr.contentDocument.querySelector('.fe-block-${id}'); const model = () => fe.model.sections[1].blocks.find((b) => b.id === '${id}'); ${body} })()`);
const openDesign = () => q(`if (document.activeElement?.closest?.('#site-frame')) document.activeElement.blur(); fe.select('${sid}', '${id}'); await sleep(150); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); return 'true';`);
const read = () => q(`const f = block(), W = fr.contentWindow, sq = f.querySelector('.sqs-block'), c = W.getComputedStyle(sq), h = W.getComputedStyle(f.querySelector('.sqs-html-content')), fe2 = W.getComputedStyle(f), a = model().layout.desktop.area; return JSON.stringify({ h: f.getBoundingClientRect().height, area: a.join('/'), border: c.borderTopStyle === 'none' ? 'none' : c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor, bg: c.backgroundColor, radius: c.borderTopLeftRadius, radiusTR: c.borderTopRightRadius, pad: parseFloat(h.paddingTop), padL: parseFloat(h.paddingLeft), cls: sq.className, op: fe2.opacity, blurB: fe2.backdropFilter, blurF: fe2.filter });`);
const click = (sel, wait = 260) => q(`const e = (${sel}); if (!e) throw new Error('no element: ' + ${JSON.stringify(sel)}); e.click(); await sleep(${wait}); return 'true';`);
const dset = (k, v) => click(`panel.querySelector('[data-dset="${k}"][data-v="${v}"]')`);
const act = (name) => click(`panel.querySelector('[data-shape-act="${name}"]')`);
const onoff = (key) => click(`panel.querySelector('input[data-design="${key}"]')`);
const type = (sel, v) => { q(`const e = ${sel}; e.value = '${v}'; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(260); return 'true';`); };
const labels = () => q(`return JSON.stringify([...panel.querySelectorAll('.sp-label, .bp-subhead, .bp-thead > span:first-child')].map((e) => e.textContent.trim()));`);
// Rows of ours, not on the oracle's Text panel, are left out of the oracle's list: Read more (7bfecbfe) and Count Up Numbers (#1096) too.
const rowsOk = (want) => { const got = labels().filter((x) => !['Opacity', 'Rotate', 'Scale', 'Offset', 'Skew', 'Anchor', 'Columns', 'Drop Cap', 'Lines', 'Font', 'Callout', 'Read more', 'Count Up Numbers'].includes(x)); return [want.join() === got.join(), got.join()]; };

openDesign();
let r = read();
add('A new Text lands at 1/2/3/10, 71 tall', r.area === F.start.area && near(r.h, F.start.h), `${r.area} ${r.h}`);
let t = rowsOk(F.rowsOff); add('Rows with nothing on', t[0], t[1]);

for (const step of F.sequence) {
  if (step.do === 'stroke solid') dset('stroke', 'solid');
  if (step.do === 'stroke color #B564F7') {
    t = rowsOk(F.rowsWithStroke); add('Rows with a stroke', t[0], t[1]);
    act('strokeColor');
    const p = q(`return JSON.stringify({ sw: [...pop.querySelectorAll('.sh-swatch input')].map((x) => x.getAttribute('aria-label')), on: pop.querySelector('input:checked')?.getAttribute('aria-label'), plus: !!pop.querySelector('[aria-label="Custom color"]'), bar: !!pop.querySelector('[aria-label="Opacity slider"]'), reset: !!pop.querySelector('[data-color-reset]') });`);
    const w = F.strokeColorPopup;
    add('Stroke Color: swatches, +, bar, Reset', p.sw.join() === w.swatches.map((h) => `Color ${h}`).join() && p.on === `Color ${w.checked}` && p.plus === w.custom && p.bar === w.opacity && p.reset === w.reset, JSON.stringify(p));
    click(`pop.querySelector('[aria-label="Color #B564F7"]')`);
    click(`panel.querySelector('[data-shape-act="strokeColor"]')`);
  }
  if (step.do === 'thickness L') dset('strokeSize', 'L');
  if (step.do === 'thickness S') dset('strokeSize', 'S');
  if (step.do === 'thickness M') dset('strokeSize', 'M');
  if (step.do === 'stroke dashed') dset('stroke', 'dashed');
  if (step.do === 'stroke none') dset('stroke', '');
  if (step.do === 'background on') onoff('background');
  if (step.do === 'padding S') { t = rowsOk(F.rowsWithBackground); add('Rows with a background', t[0], t[1]); dset('pad', 'S'); }
  if (step.do === 'padding L') dset('pad', 'L');
  if (step.do === 'background off') onoff('background');
  await pause(150);
  r = read();
  const fails = [];
  if (!near(r.h, step.h)) fails.push(`h ${r.h}`);
  if (step.border && r.border !== step.border) fails.push(r.border);
  if (step.bg && r.bg !== step.bg) fails.push(r.bg);
  if (step.pad != null && !near(r.pad, step.pad)) fails.push(`pad ${r.pad}`);
  if (step.cls && !r.cls.includes(step.cls)) fails.push(r.cls);
  add(`${step.do}: height, border, padding`, !fails.length, fails.join(' '));
}

// Background Color.
onoff('background'); act('bgColor');
const bgp = q(`return JSON.stringify({ on: pop.querySelector('input:checked')?.getAttribute('aria-label'), plus: !!pop.querySelector('[aria-label="Custom color"]'), bar: !!pop.querySelector('[aria-label="Opacity slider"]'), reset: !!pop.querySelector('[data-color-reset]') });`);
add('Background Color: white, +, bar, no Reset', bgp.on === `Color ${F.backgroundColorPopup.checked}` && bgp.plus && bgp.bar && !bgp.reset, JSON.stringify(bgp));
click(`pop.querySelector('[aria-label="Color ${F.backgroundColorPopup.picked.swatch}"]')`);
r = read();
add('A swatch fills it, Reset appears', r.bg === F.backgroundColorPopup.picked.bg && q(`return JSON.stringify(!!pop.querySelector('[data-color-reset]'));`), r.bg);
click(`pop.querySelector('[data-color-reset]')`);
add('Reset to theme gives white', read().bg === F.backgroundColorPopup.resetGoesTo, read().bg);
act('bgColor');

// Corner, on a background.
const CORNER = `panel.querySelector('input[data-stack-field="corner"]')`;
type(CORNER, F.corner.typed);
r = read();
add('Corner 12 rounds the block', r.radius === F.corner.radius, r.radius);
click(`panel.querySelector('[data-stack="corners:1"]')`);
add('Individual shows four fields', q(`return JSON.stringify([...panel.querySelectorAll('.st-corners input')].map((x) => x.getAttribute('aria-label')));`).join() === F.corner.fields.join());
F.corner.individual.typed.forEach((v, n) => type(`panel.querySelector('input[data-stack-field="c${n}"]')`, v));
r = read();
add('Corners differ, Uniform reads Mixed', r.radius === '8px' && r.radiusTR === '14px' && q(`return JSON.stringify(${CORNER}.value);`) === F.corner.individual.uniformField, `${r.radius} ${r.radiusTR}`);
click(`panel.querySelector('[data-stack="corners:0"]')`);
r = read();
add('Back to Uniform: the top left\'s', r.radius === '8px' && r.radiusTR === '8px', `${r.radius} ${r.radiusTR}`);
onoff('background');

// Blur.
onoff('blur');
const blur0 = q(`return JSON.stringify({ seg: [...panel.querySelectorAll('.bp-seg2[aria-label="Blur type"] button')].map((x) => x.textContent.trim()), on: panel.querySelector('.bp-seg2[aria-label="Blur type"] .is-on')?.textContent.trim(), note: panel.querySelector('.bp-blur-note')?.textContent, range: (() => { const e = panel.querySelector('input[type="range"][data-design="blurPx"]'); return e && [e.min, e.max, e.step, e.value].map(Number); })(), text: panel.querySelector('input[type="text"][data-design="blurPx"]')?.value });`);
const b = F.blur;
add('Blur: Element or Backdrop, note, 0 to 100', blur0.seg.join() === b.options.join() && blur0.on === b.default && blur0.note === b.note && blur0.range.join() === [b.amount.min, b.amount.max, b.amount.step, b.amount.start].join() && blur0.text === '15px', JSON.stringify(blur0));
add('It starts as a backdrop at 15px', read().blurB === 'blur(15px)', read().blurB);
type(`panel.querySelector('input[type="text"][data-design="blurPx"]')`, b.typed);
r = read();
add('Amount 40: backdrop', r.blurB === b.backdrop.backdropFilter && r.blurF === b.backdrop.filter, `${r.blurB} ${r.blurF}`);
dset('blurKind', 'element');
r = read();
add('Element: filter, no note', r.blurB === b.element.backdropFilter && r.blurF === b.element.filter && !q(`return JSON.stringify(!!panel.querySelector('.bp-blur-note'));`), `${r.blurB} ${r.blurF}`);
dset('blurKind', '');
r = read();
add('Back to Backdrop keeps the amount', r.blurB === b.backdrop.backdropFilter && r.blurF === b.backdrop.filter, `${r.blurB} ${r.blurF}`);
onoff('blur');
r = read();
add('Blur off clears both', r.blurB === 'none' && r.blurF === 'none', `${r.blurB} ${r.blurF}`);

// Custom Thickness and Padding, on a stroke.
// The oracle read these on a fresh block, so start from one.
q(`const n = JSON.parse(JSON.stringify(fe.model)); const x = n.sections[1].blocks.find((o) => o.id === '${id}'); delete x.design; delete x.designMobile; x.layout.desktop.area = [1, 2, 3, 10]; fe.load(n); await sleep(350); return 'true';`);
openDesign();
dset('stroke', 'solid');
dset('strokeSize', 'custom');
const th = q(`const e = panel.querySelector('.sh-range input[type="range"]'); return JSON.stringify({ r: [e.min, e.max, e.step].map(Number), w: e.getBoundingClientRect().width, t: panel.querySelector('.sh-range input[type="text"]').value });`);
const c = F.thicknessCustom;
add('Three dots: a range from 0 to 50, 212 wide', th.r.join() === [c.range.min, c.range.max, c.range.step].join() && th.w === c.range.width && th.t === c.startsAt, JSON.stringify(th));
type(`panel.querySelector('.sh-range input[type="text"]')`, c.typed);
r = read();
add('Thickness 30: border, height, padding', r.border.startsWith(c.border) && near(r.h, c.h) && near(r.pad, c.pad), JSON.stringify(r));
dset('pad', 'L'); dset('pad', 'custom');
const pc = F.paddingCustom;
const ranges = q(`return JSON.stringify([...panel.querySelectorAll('.bp-range')].map((e) => { const x = e.querySelector('input[type="range"]'); return { l: e.querySelector('.sp-label').textContent, r: [x.min, x.max, x.step, x.value].map(Number), w: x.getBoundingClientRect().width, t: e.querySelector('input[type="text"]').value }; }));`);
add('Custom Padding: two ranges from 0 to 20', ranges.map((x) => x.l).join() === pc.labels.join() && ranges.every((x) => x.r.join() === `${pc.range.min},${pc.range.max},${pc.range.step},12` && x.t === '12%'), JSON.stringify(ranges));
type(`panel.querySelector('input[type="text"][data-design="padY"]')`, pc.typed['Top & Bottom']);
type(`panel.querySelector('input[type="text"][data-design="padX"]')`, pc.typed['Left & Right']);
r = read();
add('Typed 5 and 15: top and left padding', near(r.pad, pc.withStroke30.padTop) && near(r.padL, pc.withStroke30.padLeft), `${r.pad} ${r.padL}`);
dset('stroke', '');

// A block pulled tall keeps what the fit did not take.
q(`const n = JSON.parse(JSON.stringify(fe.model)); const x = n.sections[1].blocks.find((o) => o.id === '${id}'); delete x.design; delete x.designMobile; x.layout.desktop.area = [1, 2, 9, 10]; fe.load(n); await sleep(350); return 'true';`);
openDesign();
const want = F.rowsRule.steps.slice(1);
const doRule = [() => onoff('background'), () => dset('pad', 'S'), () => dset('pad', 'L'), () => onoff('background')];
want.forEach(([name, area], n) => { doRule[n](); const got = read().area; add(`Pulled tall, ${name}: ${area}`, got === area, got); });

// More actions.
q(`const f = panel.querySelector('input[data-design="opacity"]'); f.value = 50; f.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); return 'true';`);
add('Opacity 50 lands', read().op === '0.5', read().op);
act('more');
const more = q(`const b = panel.querySelector('.bp-more').getBoundingClientRect(), o = [...pop.querySelectorAll('[role=option]')], p = pop.getBoundingClientRect(); return JSON.stringify({ names: o.map((x) => x.textContent), pasteOff: pop.querySelector('[data-more="paste"]').disabled, dx: p.left - b.left, dy: p.top - b.top, w: p.width, h: o[0].getBoundingClientRect().height });`);
const m = F.moreActions;
add('More actions: Copy and Paste, placed', more.names.join() === m.options.join() && more.dx === m.menu.offsetFromButton[0] && more.dy === m.menu.offsetFromButton[1] && more.w === m.menu.width && more.h === m.menu.rowHeight, JSON.stringify(more));
click(`pop.querySelector('[data-more="copy"]')`);
add('A pick closes it', q(`return JSON.stringify(pop.hidden);`));
q(`const f = panel.querySelector('input[data-design="opacity"]'); f.value = 100; f.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); return 'true';`);
act('more');
add('Paste is greyed until transforms are copied', more.pasteOff === true && q(`return JSON.stringify(pop.querySelector('[data-more="paste"]').disabled);`) === false);
click(`pop.querySelector('[data-more="paste"]')`);
add('Paste brings 50 back, one undo step', read().op === '0.5' && q(`fe.undo(); await sleep(300); return JSON.stringify(getComputedStyle(block()).opacity === '1');`), read().op);

// Reset to default value shows while its field has focus, and a hover shows nothing (CAP-L6RESET.json), with real keys and a real mouse.
const RS = JSON.parse(readFileSync(new URL('../parity/findings/CAP-L6RESET.json', import.meta.url))).reads;
await openDesign();
const rstOf = (key) => q(`const f = panel.querySelector('input[data-design="${key}"]'); f.scrollIntoView({ block: 'center' }); const box = f.closest('.sc-box'), e = box.querySelector('.sc-reset'), r = e.getBoundingClientRect(), c = getComputedStyle(e), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), b = box.getBoundingClientRect(); return JSON.stringify({ on: c.opacity === '1' && c.pointerEvents !== 'none', pointer: c.pointerEvents, onTop: !!hit?.closest('.sc-reset'), v: String(parseFloat(f.value.replace(/,/g, ''))), focus: document.activeElement === f, at: [r.left + r.width / 2, r.top + r.height / 2], box: [b.left + b.width / 2, b.top + b.height / 2] });`);
const typeRst = (key, text) => { browser(S, 'fill', `#block-panel input[data-design="${key}"]`, text); browser(S, 'press', 'Enter'); };
const realPress = async (at) => { mouse(S, 'move', at[0], at[1]); await pause(60); mouse(S, 'down', at[0], at[1], { buttons: 1 }); await pause(40); mouse(S, 'up', at[0], at[1]); await pause(280); };
let rs = rstOf('rotate');
add('Reset at the default: not shown, no pointer', !rs.on && rs.pointer === RS['at default'].reset.pointer && !rs.onTop, JSON.stringify(rs));
typeRst('rotate', '30'); await pause(300); rs = rstOf('rotate');
add('Reset with the field focused: on top', rs.on && rs.pointer === RS['desktop 30, focused'].reset.pointer && rs.onTop === RS['desktop 30, focused'].reset.onTop && rs.focus, JSON.stringify(rs));
await realPress(rs.at); rs = rstOf('rotate');
add('Reset pressed: back to 0', rs.v === '0' && !rs.on && q(`return JSON.stringify(getComputedStyle(block()).transform === 'none');`), JSON.stringify(rs));
typeRst('sx', '150'); await pause(300);
typeRst('sy', '80'); await pause(300); rs = rstOf('sy');
await realPress(rs.at);
const scaleRead = RS['desktop scale Y reset'].rows.Scale;
add('Scale Y Reset: Y goes back, X stays', `${rstOf('sx').v}%` === scaleRead[0] && `${rstOf('sy').v}%` === scaleRead[1], `${rstOf('sx').v} ${rstOf('sy').v}`);
typeRst('rotate', '30'); await pause(300);
browser(S, 'press', 'Tab'); await pause(300);
q(`document.activeElement?.blur?.(); return 'true';`);
rs = rstOf('rotate');
mouse(S, 'move', rs.box[0], rs.box[1]); await pause(150);
const hov = rstOf('rotate');
add('Field blurred, hovered: nothing to press', !hov.on && hov.pointer === RS['blurred, hovered'].reset.pointer && hov.onTop === RS['blurred, hovered'].reset.onTop, JSON.stringify(hov));
mouse(S, 'move', hov.at[0], hov.at[1]); await pause(100);
const onIt = rstOf('rotate');
add('Blurred, hovered on the spot: nothing to press', !onIt.on && !onIt.onTop, JSON.stringify(onIt));
await realPress(onIt.at);
add('Blurred, a press there leaves 30', rstOf('rotate').v === '30', rstOf('rotate').v);

// A transform field's parts, against what the oracle's field measured (CAP-T6FIELDS.json).
const TF = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T6FIELDS.json', import.meta.url)));
await openDesign();
const dIn = (k) => `panel.querySelector('input[data-design="${k}"]')`;
const part = (k) => q(`const i = ${dIn(k)}, b = i.closest('.sc-box'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(), c = getComputedStyle(b), rs = b.querySelector('.sc-reset'), rr = rs.getBoundingClientRect(), rc = getComputedStyle(rs), ar = b.querySelector('.sc-arrows'), bar = b.querySelector('.sc-bar'), bi = bar.querySelector('i'); return JSON.stringify({ text: i.value, type: i.type, box: [r.width, r.height], radius: c.borderRadius, bg: c.backgroundColor, outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, pad: getComputedStyle(i).paddingLeft, arrows: ar ? [getComputedStyle(ar).opacity, ar.getBoundingClientRect().left - r.left, ar.getBoundingClientRect().top - r.top, getComputedStyle(ar).color] : null, letter: b.querySelector('.an-axis')?.textContent ?? null, letterColor: b.querySelector('.an-axis') ? getComputedStyle(b.querySelector('.an-axis')).color : null, reset: [rr.left - r.left, rr.top - r.top, rr.width, rr.height, rc.backgroundColor, rc.borderRadius, rc.color], glyph: [rs.querySelector('svg').getBoundingClientRect().left - rr.left, rs.querySelector('svg').getBoundingClientRect().width], bar: Math.round((bi.getBoundingClientRect().left - r.left) * 10) / 10, barOn: getComputedStyle(bar).opacity, barColor: getComputedStyle(bi).backgroundColor, focus: document.activeElement === i, caret: [i.selectionStart, i.selectionEnd], at: [r.left, r.top] });`);
q(`document.activeElement?.blur?.(); return 'true';`);
const texts = () => q(`return JSON.stringify(['opacity', 'rotate', 'sx', 'tx', 'kx'].map((k) => panel.querySelector('input[data-design="' + k + '"]').value));`);
const fresh2 = async () => { for (const k of ['rotate', 'sx', 'sy', 'tx', 'ty', 'kx', 'ky', 'opacity']) { q(`const i = ${dIn(k)}; i.value = ${k === 'sx' || k === 'sy' || k === 'opacity' ? 100 : 0}; i.dispatchEvent(new Event('change', { bubbles: true })); await sleep(120); return 'true';`); } q(`document.activeElement?.blur?.(); return 'true';`); mouse(S, 'move', 5, 500); await pause(100); };
await fresh2();
const tv = TF.values;
const sameT = (what, a, b) => add(what, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} against ${JSON.stringify(b)}`);
sameT('Fields: one text with its unit, as read', texts(), [tv.Opacity, tv.Rotate, tv.Scale, tv.Offset, tv.Skew]);
let pa = part('rotate'), pb = part('sx');
add('Field: text, not a number box', pa.type === 'text');
sameT('Field: box, single and pair', [pa.box, pb.box], [TF.field.single, TF.field.pair]);
sameT('Field: fill, radius, text inset', [pa.bg, pa.radius, pa.pad], [TF.field.background, `${TF.field.radius}px`, `${TF.field.input.left}px`]);
sameT('Field: Reset is a black chip, as read', pa.reset, [175, 14, 16, 16, TF.reset.background, `${TF.reset.radius}px`, 'rgb(255, 255, 255)']);
sameT('Field: its cross, 22 wide, 3 out', pa.glyph, [-3, 22]);
sameT('Single: <> hidden at rest, on the place read', pa.arrows, ['0', 149, 8, TF.arrows.color]);
add('Pair: a letter and no <>', pb.arrows === null && pb.letter === 'X' && pb.letterColor === TF.letter.color, JSON.stringify([pb.arrows, pb.letter, pb.letterColor]));
// Its place read again: part('sx') scrolled the panel, so the place read before it is stale and the mouse would miss the field.
pa = part('rotate');
mouse(S, 'move', pa.at[0] + 20, pa.at[1] + 22); await pause(120);
const hv = part('rotate');
add('Hover: <> on, no ring', hv.arrows[0] === '1' && hv.outline.startsWith('none'), JSON.stringify(hv));
await realPress([pa.at[0] + 20, pa.at[1] + 22]); mouse(S, 'move', 5, 500); await pause(120);
pa = part('rotate');
add('Focus, mouse away: <> stays, fill stays', pa.focus && pa.arrows[0] === '1' && pa.bg === TF.field.background, JSON.stringify(pa));
add('Focus: a 2px ring outside', pa.outline === 'solid 2px rgb(14, 14, 14)', pa.outline);
add('Focus at the default: no Reset to press', rstOf('rotate').on === false, JSON.stringify(rstOf('rotate')));
typeRst('rotate', '30'); await pause(250);
pa = part('rotate');
add('Typed: keeps focus, caret at the end', pa.text === '30°' && pa.focus && pa.caret.join() === '3,3', JSON.stringify([pa.text, pa.focus, pa.caret]));
for (const [k, L, want, typed] of [['sx', 'Scale0', '500%', '500'], ['sy', 'Scale1', '50%', '50'], ['tx', 'Offset0', '2,000px', '2000'], ['ty', 'Offset1', '-2,000px', '-2000'], ['kx', 'Skew0', '70°', '70'], ['ky', 'Skew1', '-70°', '-70']]) {
  typeRst(k, typed); await pause(220);
  const fp = part(k);
  add(`${L} ${typed}: shows and its bar, as read`, fp.text === want && fp.text === TF.bar.readsPast[L].shows && Math.abs(fp.bar - TF.bar.readsPast[L].barLeft) < 0.15, JSON.stringify([fp.text, fp.bar, TF.bar.readsPast[L]]));
}
typeRst('tx', '2,500'); await pause(220);
add('A value with a comma reads as the number', part('tx').text === '2,500px', part('tx').text);
await fresh2();
// A real drag: the ring and bar in it, the focus on the input after it.
for (const [k, L] of [['rotate', 'Rotate0'], ['sx', 'Scale0'], ['tx', 'Offset0'], ['kx', 'Skew0'], ['opacity', 'Opacity0']]) {
  const at = part(k), R = TF.drag.fields[L], x = at.at[0] + at.box[0] / 2, y = at.at[1] + 4;
  mouse(S, 'move', x, y); await pause(70); mouse(S, 'down', x, y, { buttons: 1 }); await pause(50); mouse(S, 'move', x + 10, y, { buttons: 1 }); await pause(90); mouse(S, 'move', x + 20, y, { buttons: 1 }); await pause(170);
  const dr = part(k);
  add(`${L} in a drag: value, bar, ring, as read`, dr.text === R.after20px && Math.abs(dr.bar - R.barLeft) < 0.15 && dr.barOn === '1' && dr.outline.startsWith('solid 2px') && dr.barColor === TF.bar.color, JSON.stringify([dr.text, dr.bar, dr.barOn, dr.outline, R]));
  mouse(S, 'up', x + 20, y); await pause(260);
  const af = part(k);
  add(`${L} let go: bar gone, focus on the input, caret at the end`, af.text === R.after20px && af.barOn === '0' && af.focus && af.caret.join() === `${R.after20px.length},${R.after20px.length}`, JSON.stringify([af.text, af.barOn, af.focus, af.caret]));
}
await fresh2();

// The panel's tabs, a Back row and Animation's foot stay put, so a row moved into view must not land under them:
// by Tab, and by a scroll to it (FORMFIELDS.json panelTabs: the oracle's scroller starts below them).
const STAYS = '.sp-tabs, .bp-sub, .bp-ishape-head, .an-foot';
const covered = `const stays = [...panel.querySelectorAll(${JSON.stringify(STAYS)})]; const coverOf = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return null; const o = stays.find((t) => { if (t.contains(e)) return false; const q = t.getBoundingClientRect(); return Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1 && r.left < q.right && r.right > q.left; }); return o ? (e.getAttribute('aria-label') || e.dataset.design || e.dataset.afield || e.textContent.trim().slice(0, 20) || e.tagName) + ' under ' + o.className : null; };`;
const FOCUSABLE = `[...panel.querySelectorAll('button, input:not([type=hidden]), select, textarea, [tabindex="0"]')].filter((e) => e.getBoundingClientRect().width > 0 && !e.disabled)`;
// minStops: the fewest Tab stops a walk must make, so a walk with nothing to check fails.
async function neverUnder(name, overflow = true, minStops = 3) {
  const scrolls = q(`return JSON.stringify(panel.scrollHeight - panel.clientHeight);`);
  if (overflow) add(`${name}: the panel scrolls`, scrolls > 0, scrolls);
  const bad = q(`${covered} const out = []; let n = 0; for (const e of ${FOCUSABLE}) { if (e.closest(${JSON.stringify(STAYS)})) continue; panel.scrollTop = panel.scrollHeight; e.scrollIntoView({ block: 'nearest' }); await sleep(10); const a = coverOf(e); if (a) out.push(a); panel.scrollTop = 0; e.scrollIntoView({ block: 'nearest' }); await sleep(10); const b = coverOf(e); if (b) out.push(b); n++; } panel.scrollTop = 0; return JSON.stringify({ out, n });`);
  add(`${name}: a scroll to a row`, bad.n > 0 && !bad.out.length, `${bad.n} rows scrolled to; ${bad.out.slice(0, 3).join(' ; ')}`);
  // Keyboard Tab through the rows, from the top.
  q(`panel.scrollTop = 0; const f = ${FOCUSABLE}[0]; f.focus(); await sleep(30); return 'true';`);
  const under = []; let steps = 0;
  for (; steps < 80; steps++) {
    browser(S, 'press', 'Tab'); await pause(35);
    const h = q(`${covered} const e = document.activeElement; if (!panel.contains(e)) return JSON.stringify({ out: true }); await sleep(0); return JSON.stringify({ c: coverOf(e) });`);
    if (h.out) break;
    if (h.c) under.push(h.c);
  }
  add(`${name}: Tab, ${steps} stops`, !under.length && steps >= minStops, under.slice(0, 3).join(' ; '));
  // And back up with Shift+Tab, from the bottom: that is where a row can meet the tabs.
  q(`const all = ${FOCUSABLE}; all.at(-1).focus(); await sleep(30); return 'true';`);
  const back = []; let up = 0;
  for (; up < 80; up++) {
    browser(S, 'press', 'Shift+Tab'); await pause(35);
    const h = q(`${covered} const e = document.activeElement; if (!panel.contains(e)) return JSON.stringify({ out: true }); return JSON.stringify({ c: coverOf(e) });`);
    if (h.out) break;
    if (h.c) back.push(h.c);
  }
  add(`${name}: Shift+Tab, ${up} stops`, !back.length && up >= minStops, back.slice(0, 3).join(' ; '));
  q(`document.activeElement?.blur?.(); panel.scrollTop = 0; return 'true';`);
}
const addOpen = (name) => q(`const s = fe.model.sections[1]; fe.addBlock(s.id, ${JSON.stringify(name)}); await sleep(300); const b = s.blocks.at(-1); fe.select(s.id, b.id); await sleep(150); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(350); return JSON.stringify(b.id);`);
openDesign(); await pause(200);
await neverUnder('Text Design, tabs alone');
addOpen('Form');
q(`const b = fe.model.sections[1].blocks.at(-1); const f = b.fields[0]; for (let k = 0; k < 10; k++) b.fields.push(JSON.parse(JSON.stringify(f))); return 'true';`);
await click(`panel.querySelector('[data-btab="Content"]')`);
await click(`panel.querySelector('[data-ff="list"]')`);
await neverUnder('Form field list, a Back row, no tabs');
addOpen('Image');
q(`fe.model.sections[1].blocks.at(-1).mode = 'shape'; const s = fe.model.sections[1]; fe.select(s.id, s.blocks[0].id); await sleep(100); fe.select(s.id, s.blocks.at(-1).id); await sleep(150); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(200); return 'true';`);
await click(`panel.querySelector('[data-image-nav="shape"]')`);
// Back, the Basic/Abstract tabs and the shape grid are one Tab stop each (roving tabindex, shape-grid-keys.js): from Back, two stops.
await neverUnder('Image Shape, a Back row, no tabs', true, 2);
addOpen('Shape');
await click(`panel.querySelector('[data-btab="Animation"]')`);
await click(`panel.querySelector('[data-anim="add"]')`);
await click(`panel.querySelector('[data-anim-tile="hover-1"]')`);
await click(`panel.querySelector('[data-anim="gear"]')`);
await click(`[...panel.querySelectorAll('.an-tab')].find((e) => e.textContent === 'End')`);
await neverUnder('Animation End, a foot below', false);

// Blend Mode mixes with the section under the block (parity/findings/CAP-89MULTIPLY.json): on the
// oracle a white Shape on Multiply shows the section's colour. Read by pixel from a screenshot.
const pixelAt = (file, x, y) => {
  const png = readFileSync(file); let p = 8, w = 0, bpp = 4; const idat = [];
  while (p < png.length) { const len = png.readUInt32BE(p), type = png.toString('latin1', p + 4, p + 8), d = png.subarray(p + 8, p + 8 + len); if (type === 'IHDR') { w = d.readUInt32BE(0); bpp = d[9] === 6 ? 4 : 3; } if (type === 'IDAT') idat.push(d); p += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp; let prev = Buffer.alloc(stride), row;
  for (let r = 0; r <= y; r++) {
    const f = raw[r * (stride + 1)], src = raw.subarray(r * (stride + 1) + 1, (r + 1) * (stride + 1)); row = Buffer.alloc(stride);
    for (let i = 0; i < stride; i++) { const a = i >= bpp ? row[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0; const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); row[i] = (src[i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255; }
    prev = row;
  }
  return [row[x * bpp], row[x * bpp + 1], row[x * bpp + 2]];
};
// under: a second Shape in the same place over the first, as a new one lands on the oracle, carries the blend (CAP-T15BLEND2.json).
const blendShot = async (blend, under = false) => {
  const at = q(`const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; fe.load(next); await sleep(250); fe.addBlock(s.id, 'Shape'); await sleep(300); const m = JSON.parse(JSON.stringify(fe.model)); if (${under}) { const t = JSON.parse(JSON.stringify(m.sections[1].blocks[0])); t.id = t.id + 'top'; m.sections[1].blocks.push(t); } const b = m.sections[1].blocks.at(-1); b.design = { ...(b.design || {}), blend: '${blend}' }; fe.load(m); await sleep(300); fe.select(null); await sleep(100); const d = fr.contentDocument; d.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); const r = d.querySelector('.fe-block[data-block-id="' + b.id + '"]').getBoundingClientRect(), o = fr.getBoundingClientRect(); return JSON.stringify([Math.round(o.left + r.left + r.width / 2), Math.round(o.top + r.top + r.height / 2), Math.round(o.left + r.right + 40)]);`);
  const file = `/tmp/block-design-blend-${process.pid}.png`; browser(S, 'screenshot', '--out', file);
  const got = { shape: pixelAt(file, at[0], at[1]), section: pixelAt(file, at[2], at[1]) }; rmSync(file, { force: true }); return got;
};
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 2);
let px = await blendShot('normal');
add('Blend Normal: a white Shape stays white', same(px.shape, [255, 255, 255]) && !same(px.section, [255, 255, 255]), JSON.stringify(px));
px = await blendShot('multiply');
add('Blend Multiply: the Shape shows the section', same(px.shape, px.section) && !same(px.section, [255, 255, 255]), JSON.stringify(px));
// Every mode by pixel against the oracle's read, a white Shape over the probe section (CAP-T15BLEND.json), and one
// over another Shape (CAP-T15BLEND2.json). Ours draws its section in the same colour, so the pixels compare as read.
const BLENDS = { Screen: 'screen', Overlay: 'overlay', Darken: 'darken', Lighten: 'lighten', 'Color Dodge': 'color-dodge', 'Color Burn': 'color-burn', 'Hard Light': 'hard-light', 'Soft Light': 'soft-light', Difference: 'difference', Exclusion: 'exclusion', Hue: 'hue', Saturation: 'saturation', Color: 'color', Luminosity: 'luminosity' };
const blendRead = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T15BLEND.json', import.meta.url))).pixels;
for (const [name, css] of Object.entries(BLENDS)) {
  px = await blendShot(css);
  add(`Blend ${name}: the Shape's pixel as read`, same(px.shape, blendRead[name].shape) && same(px.section, blendRead[name].section), JSON.stringify({ ours: px, oracle: blendRead[name] }));
}
px = await blendShot('difference', true);
add('Blend Difference over another white Shape: black, it blends with the block under it', same(px.shape, [0, 0, 0]) && same(px.section, [181, 100, 247]), JSON.stringify(px));
// A Shape's Blur (CAP-T15BLUR.json): the amount alone, drawn as filter: blur on the contents, not on the block.
const shapeBlur = (px) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'), fr = document.getElementById('site-frame');
  if (${px === null}) { const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; fe.load(next); await sleep(250); fe.addBlock(s.id, 'Shape'); await sleep(300); const k = fe.model.sections[1].blocks.at(-1);
    fe.select(fe.model.sections[1].id, k.id); await sleep(150); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); panel.querySelector('input[data-design="blur"]').click(); await sleep(260); }
  else { const e = panel.querySelector('input[type="text"][data-design="blurPx"]'); e.value = '${px}'; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(260); }
  const k = fe.model.sections[1].blocks.at(-1), f = fr.contentDocument.querySelector('.fe-block-' + k.id), W = fr.contentWindow, c = W.getComputedStyle(f), sq = W.getComputedStyle(f.querySelector('.sqs-block'));
  return JSON.stringify({ kinds: panel.querySelectorAll('[data-dset="blurKind"]').length, note: !!panel.querySelector('.bp-blur-note'), text: panel.querySelector('input[type="text"][data-design="blurPx"]')?.value, block: [c.filter, c.backdropFilter], contents: [sq.filter, sq.backdropFilter] }); })()`);
let sb = shapeBlur(null);
add('Shape Blur: the amount alone, 15px', sb.kinds === 0 && !sb.note && sb.text === '15px', JSON.stringify(sb));
add('Shape Blur 15: filter on its contents', sb.contents.join() === 'blur(15px),none' && sb.block.join() === 'none,none', JSON.stringify(sb));
sb = shapeBlur(40);
add('Shape Blur 40: filter on its contents', sb.contents.join() === 'blur(40px),none' && sb.block.join() === 'none,none', JSON.stringify(sb));
// Drop Shadow's rows (shadow-rows.js; ours, not read on the oracle): on a new Shape, the switch shows Offset X, Offset Y,
// Blur and Color, and the contents' filter is the shadow drawn before the rows, 2, 2 and 3px in the text colour. Offset X 6
// and Blur 10 move it; one Cmd+Z puts Blur back alone; off hides the rows, drops the filter and keeps the values.
{
  const sh = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'), fr = document.getElementById('site-frame');
    const k = () => fe.model.sections[1].blocks.at(-1), filter = () => fr.contentWindow.getComputedStyle(fr.contentDocument.querySelector('.fe-block-' + k().id + ' .sqs-block')).filter;
    const rows = () => [...panel.querySelectorAll('.bp-shadow-row .sp-label')].map((e) => e.textContent.trim()).join();
    const open = async () => { if (!panel.hidden && panel.querySelector('input[data-design="shadow"]')) return; fe.select(fe.model.sections[1].id, k().id); await sleep(150); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); };
    const put = async (key, v) => { const e = panel.querySelector('input[type="text"][data-design="' + key + '"]'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(260); };
    ${body} })()`);
  const on = sh(`const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; fe.load(next); await sleep(250); fe.addBlock(s.id, 'Shape'); await sleep(300); await open(); panel.querySelector('input[data-design="shadow"]').click(); await sleep(260); return JSON.stringify({ rows: rows(), filter: filter() });`);
  add('Drop Shadow on: four rows, 2px 2px 3px as before', on.rows === 'Offset X,Offset Y,Blur,Color' && /^drop-shadow\(rgba?\([^)]*\) 2px 2px 3px\)$/.test(on.filter), JSON.stringify(on));
  const moved = sh(`await put('shadowX', '6'); await put('shadowBlur', '10'); document.activeElement?.blur?.(); return JSON.stringify({ filter: filter() });`);
  add('Offset X 6, Blur 10: the shadow follows', moved.filter.includes('6px 2px 10px'), JSON.stringify(moved));
  browser(S, 'press', 'Meta+z'); await pause(400);
  const undone = sh(`return JSON.stringify({ filter: filter(), d: k().design || {} });`);
  add('One Cmd+Z: Blur back to 3px, Offset X stays', undone.filter.includes('6px 2px 3px') && undone.d.shadowX === 6, JSON.stringify(undone));
  const off = sh(`await open(); panel.querySelector('input[data-design="shadow"]').click(); await sleep(260); return JSON.stringify({ rows: rows(), filter: filter(), d: k().design || {} });`);
  add('Drop Shadow off: rows hidden, no filter, values kept', off.rows === '' && off.filter === 'none' && off.d.shadowX === 6, JSON.stringify(off));
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Where the editor keeps them (CAP-T15WHERE-A.json, -B, -C): Blur and Background color in style attributes for the view
// shown, a Text's blur on the block, a Shape's on its contents; the transform-vars rule holds desktop's variables alone.
const WH = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T15WHERE-A.json', import.meta.url))).reads;
const WC = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T15WHERE-C.json', import.meta.url))).reads;
const drawn = (r, prop, part) => r.where.drawn.find((x) => x.prop === prop && (part === 'block' ? x.part === 'block' : x.part !== 'block' && !/outline|resizing|label-tag/.test(x.part)));
const where = (k, set) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const fr = document.getElementById('site-frame');
  if (${JSON.stringify(set)}) { const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = [{ id: 'wh1', type: ${JSON.stringify(k)}, ...(${JSON.stringify(k)} === 'text' ? { html: '<p>Where</p>' } : { shape: 'rectangle' }), layout: { desktop: { area: [1, 2, 6, 10] }, mobile: { area: [1, 1, 6, 8] } }, ...${JSON.stringify(set)} }]; fe.load(next); await sleep(300); }
  const f = fr.contentDocument.querySelector('.fe-block-wh1'), sq = f.querySelector('.sqs-block'), W = fr.contentWindow, c = W.getComputedStyle(f), cq = W.getComputedStyle(sq), rule = f.querySelector('style.transform-vars')?.textContent || '';
  return JSON.stringify({ block: f.getAttribute('style') || '', inner: sq.getAttribute('style') || '', filter: c.filter, opacity: c.opacity, innerFilter: cq.filter, bg: cq.backgroundColor, ruleClean: !/blur|background|@media/.test(rule), ruleOpacity: (rule.match(/--opacity: ([^;]+)/) || [])[1], bw: cq.borderTopWidth, br: cq.borderTopLeftRadius, cls: sq.classList.contains('sqs-background-enabled'), blend: f.querySelector('style.fe-blend')?.textContent || '' }); })()`);
let wh = where('text', { design: { background: true, bgColor: 'rgb(255, 207, 90)', blur: true, blurKind: 'element', blurPx: 40 } });
add('Text Blur: in the block\'s style attribute, not the rule', wh.block.includes('filter: blur(40px)') && wh.filter === drawn(WH['text element 40'], 'filter', 'block').value && wh.ruleClean, JSON.stringify(wh));
add('Text Background color: in its box\'s style attribute', wh.inner.includes('background-color') && wh.bg === drawn(WH['text background FFCF5A'], 'background-color').value && wh.ruleClean, JSON.stringify(wh));
wh = where('shape', { design: { blur: true, blurPx: 15, opacity: 50 }, designMobile: { blurPx: 70, opacity: 30 } });
const wC = (n) => ({ blur: drawn(WC[n], 'filter').value, opacity: drawn(WC[n], 'opacity', 'block').value, rule: WC[n].rule.decls[0]['--opacity'] });
let wantW = wC('desktop after phone');
add('Shape on desktop: blur on the contents\' attribute, rule at desktop\'s values', wh.inner.includes('filter: blur(15px)') && wh.innerFilter === wantW.blur && wh.opacity === wantW.opacity && wh.ruleOpacity === wantW.rule && wh.ruleClean, JSON.stringify({ wh, wantW }));
evalJs(S, `(async () => { fe.setBp('mobile'); await new Promise((res) => setTimeout(res, 600)); return 'true'; })()`);
wh = where('shape', null); wantW = wC('phone blur 70 opacity 30');
add('Shape on the phone: the attributes hold the phone\'s values', wh.innerFilter === wantW.blur && wh.opacity === wantW.opacity && wh.ruleOpacity === wantW.rule && wh.ruleClean && /--opacity: 30%/.test(wh.block), JSON.stringify({ wh, wantW }));
evalJs(S, `(async () => { fe.setBp('desktop'); await new Promise((res) => setTimeout(res, 600)); return 'true'; })()`);
wh = where('shape', null);
add('Back on desktop: desktop\'s values again', wh.innerFilter === 'blur(15px)' && wh.opacity === '0.5' && wh.block.includes('--opacity: 50%'), JSON.stringify(wh));
wh = where('text', { design: { background: true, stroke: 'solid', corner: 12 } });
add('Text Stroke and Corner: in its box\'s style attribute', wh.inner.includes('border: 2px solid') && wh.inner.includes('border-radius: 12px') && wh.bw === drawn(WH['text corner 12'], 'border-top-width').value && wh.br === drawn(WH['text corner 12'], 'border-top-left-radius').value && !/border:|sqs-block \{ border-radius/.test(wh.blend) && !wh.block.includes('--opacity'), JSON.stringify(wh));
wh = where('text', { design: { background: true, stroke: 'solid', corner: 12, opacity: 50 } });
add('Text after Opacity: the block\'s attribute holds every variable', /^--block-transform: none; --opacity: 50%; --translate-x: 0px;.*--origin-y: 50%$/.test(wh.block) && wh.opacity === drawn(WH['text opacity 50'], 'opacity', 'block').value, JSON.stringify(wh));
// Background on alone is a class on the box, its white from a sheet, nothing in the attribute (CAP-T15WHERE-A.json, -B, text background).
wh = where('text', { design: { background: true } });
add('Text Background on: a class, the white not in the attribute', wh.cls && !wh.inner.includes('background') && wh.bg === drawn(WH['text background'], 'background-color').value, JSON.stringify(wh));
// The rule keeps its first values through desktop edits and takes desktop's at a phone edit (-A text opacity 50, -C phone blur 70).
const panelDo = (js) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel');
  fe.select(fe.model.sections[1].id, 'wh1'); await sleep(150); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); ${js} await sleep(300); return 'true'; })()`);
where('text', {});
panelDo(`const i = panel.querySelector('input[data-design="opacity"]'); i.value = '50'; i.dispatchEvent(new Event('change', { bubbles: true }));`);
wh = where('text', null);
const aRule = WH['text opacity 50'].rule.decls[0]['--opacity'];
add('Opacity 50 on desktop: the rule keeps its first value', wh.ruleOpacity === aRule && wh.opacity === '0.5' && wh.block.includes('--opacity: 50%'), JSON.stringify({ wh, aRule }));
evalJs(S, `(async () => { fe.setBp('mobile'); await new Promise((res) => setTimeout(res, 600)); return 'true'; })()`);
wh = where('text', null);
add('The view alone leaves the rule', wh.ruleOpacity === WC['phone start'].rule.decls[0]['--opacity'], JSON.stringify(wh));
panelDo(`panel.querySelector('input[data-design="blur"]').click();`);
wh = where('text', null);
add('A phone edit rewrites the rule at desktop\'s values', wh.ruleOpacity === WC['phone blur 70'].rule.decls[0]['--opacity'] && wh.opacity === '0.5', JSON.stringify(wh));
evalJs(S, `(async () => { fe.setBp('desktop'); await new Promise((res) => setTimeout(res, 600)); return 'true'; })()`);
// The tab Edit opens on (CAP-T15EDITTAB.json, CAP-T15EDITTAB2.json): each block type keeps the last tab its panel showed;
// a type with none opens on its first; another type's tab changes nothing. Real presses on the tabs.
{
  const L = (a) => ({ desktop: { area: a, z: 1, justify: 'center', align: 'center' }, mobile: { area: [a[0], 2, a[2], 10], z: 1, justify: 'center', align: 'center' } });
  evalJs(S, `(() => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.rows = { desktop: 30, mobile: 30 }; s.blocks = [
    { id: 'tb1', type: 'button', label: 'Learn more', layout: ${JSON.stringify(L([1, 2, 3, 8]))} },
    { id: 'tb2', type: 'button', label: 'Learn more', layout: ${JSON.stringify(L([4, 2, 6, 8]))} },
    { id: 'tnl', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Newsletter', standin: 'newsletter', layout: ${JSON.stringify(L([8, 2, 16, 12]))} }]; fe.load(next); return 'true'; })()`);
  await pause(400);
  const edit = async (id) => { evalJs(S, `(async () => { fe.select(${JSON.stringify(sid)}, ${JSON.stringify(id)}); await new Promise((r) => setTimeout(r, 200)); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`); await pause(150); };
  const tabNow = () => evalJs(S, `(() => JSON.stringify(document.querySelector('#block-panel [data-btab].is-on')?.dataset.btab ?? null))()`);
  const pressTab = async (t) => { const c = evalJs(S, `(() => { const r = document.querySelector('#block-panel [data-btab="${t}"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`); mouse(S, 'move', c[0], c[1]); await pause(50); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(300); };
  const got = [];
  await edit('tb1'); got.push(tabNow()); await pressTab('Design');
  await edit('tb2'); got.push(tabNow()); await pressTab('Animation');
  await edit('tnl'); got.push(tabNow()); await pressTab('Design');
  await edit('tb1'); got.push(tabNow());
  await edit('tnl'); got.push(tabNow());
  add('Edit opens on the tab its type last showed', JSON.stringify(got) === JSON.stringify(['Content', 'Design', 'Content', 'Animation', 'Design']), JSON.stringify(got));
}
// A tab key adds no undo step, on either side (task-b7dbf21a46d5c94d): ours keeps Undo and Redo as before the key and the same
// undo depth (a step on top of Undo already on would not show in the buttons), and the oracle's read keeps its Undo and Redo
// as at its own start. The two start from other histories (the oracle's holds the added blocks), so each is held to its own.
const heldStep = (w, start, o, o0) => w.undo === start.undo && w.steps === start.steps && JSON.stringify(o?.undo) === JSON.stringify(o0?.undo) && Array.isArray(o0?.undo);
// Real keys on the panel's tabs (CAP-T12TABKEYS.json T1 and T2 on a Scrolling block, CAP-T12TEXTTABS.json A1 and A2 on a Text
// block; R2 of each, R1 read alike): Edit, a real press on Design (it keeps the focus), then ArrowRight, ArrowRight, ArrowLeft x3,
// and in a new panel ArrowLeft, End, Home, 1.2 s apart. Each row: the focused tab and the open one as the oracle's read 1.2 s after
// the key, the block's area as the oracle's and no undo step (heldStep). A Scrolling block's redraw keeps it still anyway;
// a Text block stays only because the key stops at the panel. And per plan, a row for the tabs' tabindex at the press and after
// every key: 0 on the open tab, -1 on the others, as the oracle's. Each plan starts on a new section with both blocks just added,
// and a row checks both land on the oracle's areas: a key that moved a block in one plan would leave the next at the left edge,
// where ArrowLeft can't move it (task-e6009d43b3aae450).
{
  const runs = (f) => JSON.parse(readFileSync(new URL(`../parity/findings/${f}.json`, import.meta.url))).runs.R2.tabs;
  const fresh = () => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 8, mobile: 8 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Scrolling'); await sleep(300); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); fe.addBlock(s.id, 'Text'); await sleep(300); const t = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(200); return JSON.stringify([b.id, t.id]); })()`);
  const now = (bid) => evalJs(S, `(() => { const a = document.activeElement, b = fe.model.sections[1].blocks.find((x) => x.id === ${JSON.stringify(bid)}); return JSON.stringify({ focus: a?.dataset?.btab ?? a?.tagName ?? null, open: document.querySelector('#block-panel [data-btab].is-on')?.dataset.btab ?? null, tabindex: [...document.querySelectorAll('#block-panel [data-btab]')].map((t) => t.getAttribute('tabindex')).join('/'), area: b.layout.desktop.area.join('/'), undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled].join('/'), steps: fe.undoDepth }); })()`);
  const oracle = (st) => ({ focus: st.focus[2], open: st.tabs.find((t) => t[2] === 'true')[0], tabindex: st.tabs.map((t) => t[3]).join('/') });
  const reads = (f) => JSON.parse(readFileSync(new URL(`../parity/findings/${f}.json`, import.meta.url))).runs.R2.reads;
  const areas = () => evalJs(S, `JSON.stringify(fe.model.sections[1].blocks.map((b) => b.layout.desktop.area.join('/')))`);
  for (const [kind, bi, f, name, open, prefix] of [['Scrolling', 0, 'CAP-T12TABKEYS', (p) => p, 'open', 'Tab keys'], ['Text', 1, 'CAP-T12TEXTTABS', (p) => ({ T1: 'A1', T2: 'A2' })[p], 'openText', 'Text tab keys']]) {
    const TK = runs(f);
    for (const [plan, keys] of [['T1', ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft']], ['T2', ['ArrowLeft', 'End', 'Home']]]) {
      const P = name(plan), bid = fresh()[bi];
      // The oracle's areas of the Scrolling and the Text block, as it opened the panel and after the keys.
      const at = (r) => r.layout.all.map((b) => b.desktop), want = at(reads(f)[`R2 ${P} ${open}`]), after = at(reads(f)[`R2 ${P} ${open}>tabkeys ${keys.join(',')}`]);
      const have = areas();
      add(`${prefix} ${P}: both blocks start on the oracle's areas`, JSON.stringify(have) === JSON.stringify(want), JSON.stringify([have, want]));
      evalJs(S, `(async () => { fe.select(${JSON.stringify(sid)}, ${JSON.stringify(bid)}); await new Promise((r) => setTimeout(r, 200)); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await new Promise((r) => setTimeout(r, 400)); return 'true'; })()`);
      await pause(200);
      const c = evalJs(S, `(() => { const r = document.querySelector('#block-panel [data-btab="Design"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
      mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(600);
      const st = Object.fromEntries(TK[`R2 ${P} ${open}>tabkeys ${keys.join(',')}`].states), start = now(bid), idx = [[start.tabindex, oracle(st.start).tabindex]];
      add(`${prefix} ${P}: Design pressed keeps the focus`, start.focus === oracle(st.start).focus && start.open === oracle(st.start).open, JSON.stringify([start, oracle(st.start)]));
      for (const [i, k] of keys.entries()) {
        browser(S, 'press', k); await pause(1200);
        const w = now(bid), o = oracle(st[`${k} ${i + 1}`]);
        idx.push([w.tabindex, o.tabindex]);
        add(`${prefix} ${P}: ${k} ${i + 1}`, w.focus === o.focus && w.open === o.open && w.area === after[bi] && heldStep(w, start, st[`${k} ${i + 1}`], st.start), JSON.stringify([w, o, after[bi], start, st[`${k} ${i + 1}`].undo, st.start.undo]));
      }
      add(`${prefix} ${P}: tabindex 0 on the open tab, -1 on the others, at the press and after each key`, idx.every(([w, o]) => w === o), JSON.stringify(idx));
      evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
    }
  }
}
// Real keys on Edit Section's tabs (CAP-T12SECTABS.json S1 and S2, R2; R1 read alike): a new blank section, Edit Section, a real
// press on the open tab (Design), then ArrowRight, ArrowRight, ArrowLeft x3, and after Escape and Edit Section again ArrowLeft,
// End, Home, 1.2 s apart. Each row: the focused tab and the open one as the oracle's read 1.2 s after the key, no undo
// step (heldStep); per plan, the tabs' tabindex at the press and after every key (0 on the open tab, -1 on the others), and
// where the focus is as Edit Section opens.
{
  const SR = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12SECTABS.json', import.meta.url))).runs.R2.tabs;
  const oracle = (st) => ({ focus: st.focus[1] === 'tab' ? st.focus[2] : st.focus[0], open: st.tabs.find((t) => t[2] === 'true')[0], tabindex: st.tabs.map((t) => t[3]).join('/') });
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('section-panel'); return JSON.stringify({ focus: a?.dataset?.sact === 'tab' ? a.dataset.v : a?.tagName ?? null, open: p.hidden ? null : p.querySelector('[data-sact="tab"].is-on')?.dataset.v ?? null, tabindex: [...p.querySelectorAll('[data-sact="tab"]')].map((t) => t.getAttribute('tabindex')).join('/'), undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled].join('/'), steps: fe.undoDepth }); })()`);
  evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 8, mobile: 8 }; fe.load(next); await sleep(300); return 'true'; })()`);
  for (const [P, keys] of [['S1', ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft']], ['S2', ['ArrowLeft', 'End', 'Home']]]) {
    const st = Object.fromEntries(SR[`R2 ${P} tabkeys ${keys.join(',')}`].states);
    // The mouse over the section, then Edit Section on its bar.
    const h = evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.contentDocument.querySelectorAll('.page-section')[1].getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 300, o.top + r.top + 60]); })()`);
    mouse(S, 'move', h[0], h[1]); await pause(400);
    evalJs(S, `(async () => { document.querySelector('#section-chrome [data-sc="edit"]').click(); await new Promise((r) => setTimeout(r, 400)); return 'true'; })()`);
    const opened = now();
    // Where the focus is as the panel opens: the panel itself on the oracle, a dialog labelled 'Section editor form' (task-e766cbc13801a96c).
    const at = evalJs(S, `(() => { const a = document.activeElement; return JSON.stringify(a ? [a.tagName, a.getAttribute('role'), a.getAttribute('aria-label')] : null); })()`), want = [st.opened.focus[0], st.opened.focus[1], st.opened.focus[3]];
    add(`Section tab keys ${P}: Edit Section opens with the focus on its panel`, JSON.stringify(at) === JSON.stringify(want), JSON.stringify([at, want]));
    const c = evalJs(S, `(() => { const r = document.querySelector('#section-panel [data-sact="tab"].is-on').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(600);
    const start = now(), idx = [[start.tabindex, oracle(st.start).tabindex]];
    add(`Section tab keys ${P}: Edit Section opens on Design, a press on it keeps the focus`, opened.open === oracle(st.opened).open && start.focus === oracle(st.start).focus && start.open === oracle(st.start).open, JSON.stringify([opened, start, oracle(st.opened), oracle(st.start)]));
    for (const [i, k] of keys.entries()) {
      browser(S, 'press', k); await pause(1200);
      const w = now(), o = oracle(st[`${k} ${i + 1}`]);
      idx.push([w.tabindex, o.tabindex]);
      add(`Section tab keys ${P}: ${k} ${i + 1}`, w.focus === o.focus && w.open === o.open && heldStep(w, start, st[`${k} ${i + 1}`], st.start), JSON.stringify([w, o, start, st[`${k} ${i + 1}`].undo, st.start.undo]));
    }
    add(`Section tab keys ${P}: tabindex 0 on the open tab, -1 on the others, at the press and after each key`, idx.every(([w, o]) => w === o), JSON.stringify(idx));
    browser(S, 'press', 'Escape'); await pause(400);
    evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
  }
}
// The focused element as the oracle's reads name it: BODY by its tag alone, anything else by tag, text (30 chars) and label.
const focusKey = (f) => JSON.stringify(f[0] === 'BODY' ? ['BODY'] : [f[0], f[2], f[3]]);
const focusNow = () => focusKey(evalJs(S, `(() => { const a = document.activeElement; return JSON.stringify(a ? [a.tagName, a.getAttribute('role'), (a.textContent || '').trim().slice(0, 30), a.getAttribute('aria-label')] : [null]); })()`));
// End on a panel's FIRST tab, where doing nothing can't look like going to the last tab (CAP-T12TABEND.json B, X and S, R2; R1
// read alike; task-55f8b63493226f57): a Scrolling block's panel, a Text block's and Edit Section's, each opened on a new section,
// a real press on the first tab, then End, ArrowRight, End, 1.2 s apart. Each row: the focused tab and the open one as the
// oracle's read 1.2 s after the key, no undo step (heldStep), the page frame not scrolled; a row for the press; and a
// row for where the focus is as the panel opens, the panel itself in R1 and R2 (task-6671383add074338). The Text block is added
// as one undo step, so Undo and Save are on as on the oracle (R1 and R2 read Undo on, Redo off).
{
  const TR = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12TABEND.json', import.meta.url))).runs, TE = TR.R2.tabs, KEYS = ['End', 'ArrowRight', 'End'];
  const oracle = (st) => ({ focus: st.focus[1] === 'tab' ? st.focus[2] : st.focus[0], open: st.tabs.find((t) => t[2] === 'true')[0] });
  const now = (sel, key) => evalJs(S, `(() => { const a = document.activeElement, tabs = [...document.querySelectorAll(${JSON.stringify(sel)})], v = (t) => t?.dataset[${JSON.stringify(key)}] ?? null; return JSON.stringify({ focus: tabs.includes(a) ? v(a) : a?.tagName ?? null, open: v(tabs.find((t) => t.classList.contains('is-on'))), undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled].join('/'), steps: fe.undoDepth, sy: Math.round(document.getElementById('site-frame').contentWindow.scrollY) }); })()`);
  const fresh = () => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 8, mobile: 8 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Scrolling'); await sleep(300); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); fe.addBlock(s.id, 'Text', true); await sleep(300); const t = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(200); return JSON.stringify([b.id, t.id]); })()`);
  const press = async (sel) => { const c = evalJs(S, `(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`); mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(600); };
  for (const [P, what, sel, key] of [['B', 'Scrolling', '#block-panel [data-btab]', 'btab'], ['X', 'Text', '#block-panel [data-btab]', 'btab'], ['S', 'Edit Section', '#section-panel [data-sact="tab"]', 'v']]) {
    const st = Object.fromEntries(TE[`R2 ${P} first>tabkeys ${KEYS.join(',')}`].states), ids = fresh();
    if (P === 'S') {
      const h = evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.contentDocument.querySelectorAll('.page-section')[1].getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 300, o.top + r.top + 60]); })()`);
      mouse(S, 'move', h[0], h[1]); await pause(400);
      evalJs(S, `(async () => { document.querySelector('#section-chrome [data-sc="edit"]').click(); await new Promise((r) => setTimeout(r, 400)); return 'true'; })()`);
    } else evalJs(S, `(async () => { fe.select(${JSON.stringify(sid)}, ${JSON.stringify(ids[P === 'B' ? 0 : 1])}); await new Promise((r) => setTimeout(r, 200)); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await new Promise((r) => setTimeout(r, 400)); return 'true'; })()`);
    await pause(200);
    // The focus as the panel opened, by tag, role and label, in both sessions: a dialog labelled 'Block Editor Form' for a block's
    // panel, 'Section editor form' for Edit Section's. A session without the read is a mistake in the file, not a pass.
    const at = evalJs(S, `(() => { const a = document.activeElement; return JSON.stringify(a ? [a.tagName, a.getAttribute('role'), a.getAttribute('aria-label')] : null); })()`);
    const wants = ['R1', 'R2'].map((r) => TR[r].tabs[`${r} ${P} first>tabkeys ${KEYS.join(',')}`]?.states.find((x) => x[0] === 'opened')?.[1].focus).map((f) => (f ? JSON.stringify([f[0], f[1], f[3]]) : null));
    add(`Tab End ${what}: the panel opens with the focus on it`, wants.every((w) => w !== null && w === JSON.stringify(at)), JSON.stringify([at, wants]));
    await press(`${sel}:first-child`);
    const start = now(sel, key);
    add(`Tab End ${what}: a press on the first tab keeps the focus`, start.focus === oracle(st.start).focus && start.open === oracle(st.start).open, JSON.stringify([start, oracle(st.start)]));
    for (const [i, k] of KEYS.entries()) {
      browser(S, 'press', k); await pause(1200);
      const w = now(sel, key), o = oracle(st[`${k} ${i + 1}`]);
      add(`Tab End ${what}: ${k} ${i + 1}`, w.focus === o.focus && w.open === o.open && heldStep(w, start, st[`${k} ${i + 1}`], st.start) && w.sy === start.sy, JSON.stringify([w, o, start, st[`${k} ${i + 1}`].undo, st.start.undo]));
    }
    // Where the focus is 1 s after the Escape, as the oracle's 'escaped' read in R1 and R2: BODY after a block's panel, the top
    // bar's Save after Edit Section's, the Escape pressed on a tab (CAP-T12SECESC.json reads that alone; task-30458d9173fea84f).
    browser(S, 'press', 'Escape'); await pause(1000);
    const gone = focusNow(), wantGone = ['R1', 'R2'].map((r) => TR[r].tabs[`${r} ${P} first>tabkeys ${KEYS.join(',')}`]?.states.find((x) => x[0] === 'escaped')?.[1].focus).map((f) => (f ? focusKey(f) : null));
    add(`Tab End ${what}: Escape leaves the focus where the oracle's is`, wantGone.every((w) => w !== null && w === gone), JSON.stringify([gone, wantGone]));
    evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
  }
}
// Escape closing Edit Section, by where the focus is as it is pressed (CAP-T12SECESC.json, R1 E1 then E2, R2 E2 then E1; alike;
// task-30458d9173fea84f): E1 on the panel itself, as it opens, puts the focus on the section's Edit Section button; E2, after a
// real press on the panel's first tab, on the top bar's Save. Each on a new section with a new Text block as one undo step (Save
// and Undo on, as on the oracle), a real Escape, read 1.2 s after: the focus by tag, text and label against both sessions, the
// panel gone, Undo and Redo as before the Escape and the page frame not scrolled.
{
  const SE = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12SECESC.json', import.meta.url))).runs;
  const page = () => evalJs(S, `(() => JSON.stringify({ shown: !document.getElementById('section-panel').hidden, undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled].join('/'), save: !document.getElementById('save').disabled, sy: Math.round(document.getElementById('site-frame').contentWindow.scrollY) }))()`);
  for (const [E, what] of [['E1', 'on the panel'], ['E2', 'on its first tab']]) {
    evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 8, mobile: 8 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(300); fe.select(null); await sleep(200); return 'true'; })()`);
    const h = evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.contentDocument.querySelectorAll('.page-section')[1].getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 300, o.top + r.top + 60]); })()`);
    mouse(S, 'move', h[0], h[1]); await pause(400);
    evalJs(S, `(async () => { document.querySelector('#section-chrome [data-sc="edit"]').click(); await new Promise((r) => setTimeout(r, 400)); return 'true'; })()`);
    await pause(200);
    if (E === 'E2') {
      const c = evalJs(S, `(() => { const r = document.querySelector('#section-panel [data-sact="tab"]:first-child').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
      mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(800);
    }
    const before = page(), wants = ['R1', 'R2'].map((r) => SE[r]?.plans[`${r} ${E}`]?.states.find((x) => x[0] === 'Escape')?.[1].focus).map((f) => (f ? focusKey(f) : null));
    browser(S, 'press', 'Escape'); await pause(1200);
    const at = focusNow(), after = page();
    add(`Section Escape ${what}: the focus lands where the oracle's does`, before.shown && before.save && before.undo === 'true/false' && !after.shown && after.undo === before.undo && after.sy === before.sy && wants.every((w) => w !== null && w === at), JSON.stringify([at, wants, before, after]));
    evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
  }
}
// Paging keys with the focus on a block's panel itself (CAP-T12PANELKEYS.json, R1 and R2 alike; task-1af3e72acacd8602), and where the
// focus is as each kind's panel opens (task-94b474867bec0166): per kind
// a new block on a new section as one undo step (Undo on, as on the oracle), a real press on its toolbar's Edit, then Space,
// PageDown, End, PageUp and Home, 1.2 s apart. Each row: the focus still on the panel, every scroller in it where it was as the
// panel opened, no undo step, the page frame not scrolled and the blocks' areas kept, as the oracle's read 1.2 s after the key
// in both sessions held its own 'opened 1.2s' read (a session without the read is a mistake in the file, not a pass). The
// oracle's scroller is a box inside its dialog, ours is #block-panel itself; 'over' in a row says whether ours runs over.
{
  const PK = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12PANELKEYS.json', import.meta.url))).runs, KEYS = ['Space', 'PageDown', 'End', 'PageUp', 'Home'];
  const now = () => evalJs(S, `(() => { const p = document.getElementById('block-panel'), scr = [p, ...p.querySelectorAll('*')].filter((x) => x.scrollHeight > x.clientHeight + 1 && ['auto', 'scroll', 'overlay'].includes(getComputedStyle(x).overflowY)); return JSON.stringify({ focus: document.activeElement === p && !p.hidden, scr: scr.map((x) => Math.round(x.scrollTop)).join('/'), over: scr.includes(p), undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled].join('/'), steps: fe.undoDepth, sy: Math.round(document.getElementById('site-frame').contentWindow.scrollY), areas: fe.model.sections[1].blocks.map((b) => b.layout.desktop.area.join('/')).join(' ') }); })()`);
  const still = (r, kind, k, i) => { const st = PK[r]?.kinds[`${r} ${kind} keys ${KEYS.join(',')}`]?.states; if (!st) return false; const o = Object.fromEntries(st), b = o['opened 1.2s'], a = o[`${k} ${i + 1}`]; return !!a && !!b && a.focus?.[3] === 'Block Editor Form' && a.dialog?.[4] === true && ['scr', 'tab', 'undo', 'sy', 'blocks'].every((x) => JSON.stringify(a[x]) === JSON.stringify(b[x])); };
  const overs = [];
  for (const kind of ['Text', 'Image', 'Shape', 'Quote', 'Accordion', 'Markdown', 'Scrolling', 'Line', 'Button', 'Code']) {
    const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, ${JSON.stringify(kind)}, true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); await pause(250);
    const e = evalJs(S, `(() => { const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', e[0], e[1]); await pause(150); mouse(S, 'down', e[0], e[1], { buttons: 1 }); await pause(40); mouse(S, 'up', e[0], e[1]); await pause(1000);
    const start = now();
    if (start.over) overs.push(kind);
    // Where the focus is as the panel opens, 1 s after the press, by tag, role and label: the panel itself, a dialog labelled
    // 'Block Editor Form', as each kind's 'opened' read in R1 and R2 (task-94b474867bec0166).
    const at = evalJs(S, `(() => { const a = document.activeElement; return JSON.stringify(a ? [a.tagName, a.getAttribute('role'), a.getAttribute('aria-label')] : null); })()`);
    const wants = ['R1', 'R2'].map((r) => PK[r]?.kinds[`${r} ${kind} keys ${KEYS.join(',')}`]?.states.find((x) => x[0] === 'opened')?.[1].focus).map((f) => (f ? JSON.stringify([f[0], f[1], f[3]]) : null));
    add(`Panel open ${kind}: the focus is on the panel, as the oracle's`, wants.every((w) => w !== null && w === JSON.stringify(at)), JSON.stringify([at, wants]));
    for (const [i, k] of KEYS.entries()) {
      browser(S, 'press', k); await pause(1200);
      const w = now(), held = ['R1', 'R2'].map((r) => still(r, kind, k, i));
      add(`Panel keys ${kind}: ${k} ${i + 1} changes nothing`, start.focus && w.focus && w.scr === start.scr && w.undo === start.undo && w.steps === start.steps && w.sy === start.sy && w.areas === start.areas && held.every(Boolean), JSON.stringify([w, start, held]));
    }
    browser(S, 'press', 'Escape'); await pause(500);
    evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
  }
  // The rows above hold something only where ours runs over: Text, Shape and Quote did at 1600 by 1000 (rowF, 2026-11-29).
  add('Panel keys: some panels run over, so a key could scroll them', overs.length >= 2, JSON.stringify(overs));
}
// Edit Section on another section while a text edit is open (CAP-T12SECTEXT.json P1, R1 and R2 alike; task-d294c8f78d826e64):
// sections 1 and 2 each with a new Text block, a text edit on section 1's (fe.edit), real keys a and b (a control: they land in
// the text), the pointer onto section 2 and a real press on its Edit Section, then real keys z and q, read 1.2 s after. The row:
// the control landed, the focus is on section 2's panel as the oracle's 'typed zq' read in both sessions (by tag, role and
// label), the frame's focus is out of the text, and the text is as after the control, no 'zq', as the oracle's. Then Escape
// puts the focus where the oracle's 'escaped' read has it. P2 (Edit Section on the section above) is read but not held here.
{
  const ST = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12SECTEXT.json', import.meta.url))).runs;
  const at = (r, n) => Object.fromEntries(ST[r]?.plans[`${r} P1`]?.states ?? [])[n];
  const ids = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); for (const i of [1, 2]) { next.sections[i].blocks = []; next.sections[i].rows = { desktop: 8, mobile: 8 }; } fe.load(next); await sleep(300); const out = []; for (const i of [1, 2]) { fe.addBlock(fe.model.sections[i].id, 'Text', true); await sleep(300); out.push([fe.model.sections[i].id, fe.model.sections[i].blocks.at(-1).id]); fe.select(null); await sleep(150); } document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + out[0][1] + '"]').scrollIntoView({ block: 'center' }); await sleep(300); fe.edit(out[0][0], out[0][1]); await sleep(500); return JSON.stringify(out); })()`);
  const now = () => evalJs(S, `(() => { const a = document.activeElement, f = document.getElementById('site-frame'), fa = f.contentDocument.activeElement, t = (f.contentDocument.querySelector('.fe-block[data-block-id="${ids[0][1]}"] .sqs-html-content')?.textContent || '').replace(/\\s+/g, ' ').trim(); return JSON.stringify({ focus: a ? [a.tagName, a.getAttribute('role'), a.getAttribute('aria-label')] : null, inText: !!fa?.isContentEditable, text: t, panel: !document.getElementById('section-panel').hidden, chrome: fe.model.sections.findIndex((x) => x.id === (document.getElementById('section-chrome').dataset.key || '').split('|')[0]) }); })()`);
  for (const k of ['a', 'b']) browser(S, 'press', k);
  await pause(600);
  const typed = now();
  const h = evalJs(S, `(async () => { const f = document.getElementById('site-frame'), W = f.contentWindow, r0 = f.contentDocument.querySelectorAll('.page-section')[2].getBoundingClientRect(); W.scrollBy(0, r0.top - 120); await new Promise((res) => setTimeout(res, 400)); const r = f.contentDocument.querySelectorAll('.page-section')[2].getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 500, o.top + r.top + 60]); })()`);
  mouse(S, 'move', h[0] - 40, h[1] - 10); await pause(150); mouse(S, 'move', h[0], h[1]); await pause(400);
  const c = evalJs(S, `(() => { const e = document.querySelector('#section-chrome [data-sc="edit"]'), r = e ? e.getBoundingClientRect() : null; return JSON.stringify(r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null); })()`);
  if (c) { mouse(S, 'move', c[0], c[1]); await pause(80); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(50); mouse(S, 'up', c[0], c[1]); await pause(800); }
  for (const k of ['z', 'q']) browser(S, 'press', k);
  await pause(1200);
  const w = now(), wants = ['R1', 'R2'].map((r) => at(r, 'typed zq'));
  const oracleOk = wants.every((o, j) => o && JSON.stringify([o.focus[0], o.focus[1], o.focus[3]]) === JSON.stringify(['DIV', 'dialog', 'Section editor form']) && o.frameFocus?.[1] === false && JSON.stringify(o.texts) === JSON.stringify(at(['R1', 'R2'][j], 'typed ab').texts) && o.texts[0][1] === 'ab' && o.texts[0][3] === 0);
  add('Section text edit: Edit Section on another section takes the focus out of the text, as the oracle\'s', typed.inText && typed.text === 'ab' && !!c && w.panel && w.chrome === 2 && JSON.stringify(w.focus) === JSON.stringify(['DIV', 'dialog', 'Section editor form']) && !w.inText && w.text === 'ab' && oracleOk, JSON.stringify([typed, w, oracleOk]));
  browser(S, 'press', 'Escape'); await pause(1000);
  const gone = focusNow(), wantGone = ['R1', 'R2'].map((r) => at(r, 'escaped')?.focus).map((f) => (f ? focusKey(f) : null));
  add('Section text edit: Escape then puts the focus where the oracle\'s is', wantGone.every((x) => x !== null && x === gone), JSON.stringify([gone, wantGone]));
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// The section above during a text edit (CAP-T12SECABOVE.json H, R1 and R2 alike; task-c8c912df1b440b84): sections 1 (A) and 2
// (B) each with a new Text block, B's text 560 px down the frame. With no edit the pointer on A brings its Edit Section up (a
// control, and where the presses go). Then a text edit on B's (fe.edit), real keys a and b (a control), the pointer on B, then
// on A: neither brings up an Edit Section or an Add Block. A real press on A's Edit Section spot ends the edit (no panel, the
// text kept) and brings A's Edit Section up; a second real press opens A's panel with the focus on it, and real z, q then miss
// the text. Each row holds the oracle's read of the same step in both sessions. Escape after (the oracle's focus went to Save)
// is not held here.
{
  const SA = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12SECABOVE.json', import.meta.url))).runs;
  const at = (r, P, n) => Object.fromEntries(SA[r]?.plans[`${r} ${P}`]?.states ?? [])[n];
  const down = (o) => !!o && o.chrome.filter((c) => c[0] === 'Edit Section' || c[0] === 'Add Block').length >= 4 && o.chrome.filter((c) => c[0] === 'Edit Section' || c[0] === 'Add Block').every((c) => c[4] === 0 && c[7] !== 'hit');
  const upOnA = (o) => !!o && o.chrome.some((c) => c[0] === 'Edit Section' && c[3] === 'A' && c[4] === 1 && c[7] === 'hit') && o.chrome.filter((c) => c[3] === 'B' && (c[0] === 'Edit Section' || c[0] === 'Add Block')).every((c) => c[4] === 0);
  // The row above leaves its text edit open behind the panel, and fe.edit opens none while one is open.
  const ids = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); for (const i of [1, 2]) { next.sections[i].blocks = []; next.sections[i].rows = { desktop: 8, mobile: 8 }; } fe.load(next); await sleep(300); const out = []; for (const i of [1, 2]) { fe.addBlock(fe.model.sections[i].id, 'Text', true); await sleep(300); out.push([fe.model.sections[i].id, fe.model.sections[i].blocks.at(-1).id]); fe.select(null); await sleep(150); } const f = document.getElementById('site-frame'), W = f.contentWindow, e = f.contentDocument.querySelector('.fe-block[data-block-id="' + out[1][1] + '"]'); W.scrollTo({ top: W.scrollY + e.getBoundingClientRect().top - 560, behavior: 'instant' }); await sleep(500); return JSON.stringify(out); })()`);
  // Our chrome by part: [left, top, opacity down its ancestors, 'hit' when the element at its middle is it], or null when not drawn.
  const now = () => evalJs(S, `(() => { const a = document.activeElement, f = document.getElementById('site-frame'), d = f.contentDocument, fa = d.activeElement, fr = f.getBoundingClientRect(), ch = document.getElementById('section-chrome'); const box = (e) => { const q = e.getBoundingClientRect(); return [Math.round(fr.left + q.left), Math.round(fr.top + q.top), Math.round(fr.left + q.right), Math.round(fr.top + q.bottom)]; }; const btn = (k) => { const e = ch.querySelector('[data-sc="' + k + '"]'); if (!e || ch.hidden) return null; const q = e.getBoundingClientRect(); if (!q.width) return null; let op = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) op *= Number(getComputedStyle(x).opacity); const h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return [Math.round(q.left + q.width / 2), Math.round(q.top + q.height / 2), Math.round(op * 100) / 100, !!h && (h === e || e.contains(h))]; }; const secs = d.querySelectorAll('.page-section'), tq = d.querySelector('.fe-block[data-block-id="${ids[1][1]}"]').getBoundingClientRect(); return JSON.stringify({ focus: a ? [a.tagName, a.getAttribute('role'), a.getAttribute('aria-label')] : null, inText: !!fa?.isContentEditable, text: (d.querySelector('.fe-block[data-block-id="${ids[1][1]}"] .sqs-html-content')?.textContent || '').replace(/\\s+/g, ' ').trim(), onScreen: tq.bottom > 0 && tq.top < f.contentWindow.innerHeight, panel: !document.getElementById('section-panel').hidden, chrome: ch.hidden ? null : fe.model.sections.findIndex((x) => x.id === (ch.dataset.key || '').split('|')[0]), edit: btn('edit'), addBlock: btn('add-block'), A: box(secs[1]), B: box(secs[2]) }); })()`);
  const up = (b) => !!b && b[2] === 1 && b[3];
  const move = async (x, y) => { mouse(S, 'move', x - 40, y - 10); await pause(150); mouse(S, 'move', x, y); await pause(700); };
  const press = async (x, y) => { mouse(S, 'move', x, y); await pause(80); mouse(S, 'down', x, y, { buttons: 1 }); await pause(50); mouse(S, 'up', x, y); await pause(800); };
  const p = now();
  await move(p.A[0] + 500, Math.max(p.A[3] - 100, 130));
  const free = now(), spot = up(free.edit) && free.chrome === 1 ? free.edit : null;
  await move(p.A[0] + 500, 990);
  evalJs(S, `(async () => { fe.edit(${JSON.stringify(ids[1][0])}, ${JSON.stringify(ids[1][1])}); await new Promise((res) => setTimeout(res, 500)); return 'true'; })()`);
  for (const k of ['a', 'b']) browser(S, 'press', k);
  await pause(800);
  const typed = now(), control = !!spot && typed.inText && typed.text === 'ab' && typed.onScreen;
  await move(Math.round(p.B[0] + (p.B[2] - p.B[0]) * 0.85), Math.round((Math.max(p.B[1], 120) + Math.min(p.B[3], 980)) / 2));
  const onB = now();
  await move(p.A[0] + 500, Math.max(p.A[3] - 100, 130));
  const onA = now();
  const oDown = ['R1', 'R2'].every((r) => down(at(r, 'H', 'pointer on B')) && down(at(r, 'H', 'pointer on A')) && down(at(r, 'K', 'pointer on A')) && at(r, 'H', 'pointer on A').frameFocus?.[1] === true && at(r, 'H', 'pointer on A').textBOnScreen);
  add('Section above, text edit: the pointer on it or on the text\'s section brings up no Edit Section or Add Block, as the oracle\'s', control && [onB, onA].every((o) => o.inText && !up(o.edit) && !up(o.addBlock)) && oDown, JSON.stringify([typed, onB, onA, !!spot, oDown]));
  if (spot) await press(spot[0], spot[1]);
  const p1 = now();
  const o1 = ['R1', 'R2'].every((r) => { const o = at(r, 'H', 'Edit Section'), ab = at(r, 'H', 'typed ab'); return !!o && !!ab && o.dialogs.length === 0 && o.frameFocus?.[1] === false && o.sel === null && JSON.stringify(o.texts) === JSON.stringify(ab.texts) && upOnA(o); });
  add('Section above, text edit: a press on its Edit Section spot ends the edit and brings its Edit Section up, no panel, as the oracle\'s', control && !p1.panel && !p1.inText && p1.text === 'ab' && p1.chrome === 1 && up(p1.edit) && o1, JSON.stringify([p1, o1]));
  if (up(p1.edit)) await press(p1.edit[0], p1.edit[1]);
  const p2 = now();
  for (const k of ['z', 'q']) browser(S, 'press', k);
  await pause(1200);
  const zq = now();
  const o2 = ['R1', 'R2'].every((r) => { const o = at(r, 'H', 'Edit Section 2'), z = at(r, 'H', 'typed zq'), ab = at(r, 'H', 'typed ab'); return !!o && !!z && !!ab && JSON.stringify(o.dialogs) === JSON.stringify(['Section editor form']) && JSON.stringify([o.focus[0], o.focus[1], o.focus[3]]) === JSON.stringify(['DIV', 'dialog', 'Section editor form']) && JSON.stringify(z.focus) === JSON.stringify(o.focus) && JSON.stringify(z.texts) === JSON.stringify(ab.texts); });
  add('Section above, text edit: a second press opens its panel with the focus on it, and keys miss the text, as the oracle\'s', control && up(p1.edit) && p2.panel && p2.chrome === 1 && JSON.stringify(p2.focus) === JSON.stringify(['DIV', 'dialog', 'Section editor form']) && zq.panel && JSON.stringify(zq.focus) === JSON.stringify(p2.focus) && !zq.inText && zq.text === 'ab' && o2, JSON.stringify([p2, zq, o2]));
  // Escape then, 1 s after, as the 'escaped' read in both sessions: the top bar's Save, as A's content box is scrolled above the
  // frame's top (CAP-T12SECSCROLL.json; task-76acb0f01d1c4fa0).
  browser(S, 'press', 'Escape'); await pause(1000);
  const gone = focusNow(), shut = now(), wantGone = ['R1', 'R2'].map((r) => at(r, 'H', 'escaped')?.focus).map((f) => (f ? focusKey(f) : null));
  add('Section above, text edit: Escape after the second press puts the focus where the oracle\'s is', zq.panel && !shut.panel && wantGone.every((x) => x !== null && x === gone), JSON.stringify([gone, wantGone, shut.A]));
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Escape from Edit Section's panel itself, by how far the section is scrolled (CAP-T12SECSCROLL.json; task-76acb0f01d1c4fa0): the
// section's Edit Section button while its content box (.content-wrapper) is on screen, the top bar's Save once that box's top is
// more than 2.5 px above the frame's top. Section 0 (under the site header, its content box 139 px down, as the oracle's A) and
// section 2 (47 px down, as B), each scrolled (instant) so its content box's top sits where one plan read in two sessions had
// it; the pointer onto the section, a real press on its Edit Section, a real Escape, read 1 s after. Each row: the panel opened
// with the focus on it, our box where the oracle's was (1 px), the focus as both sessions' 'escaped' read, the panel gone and
// the frame not scrolled.
{
  const SS = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12SECSCROLL.json', import.meta.url))).runs;
  evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); for (const i of [1, 2]) { next.sections[i].blocks = []; next.sections[i].rows = { desktop: 8, mobile: 8 }; } fe.load(next); await sleep(300); for (const i of [1, 2]) { fe.addBlock(fe.model.sections[i].id, 'Text', true); await sleep(300); fe.select(null); await sleep(150); } return 'true'; })()`);
  const now = (i) => evalJs(S, `(() => { const a = document.activeElement, f = document.getElementById('site-frame'), cw = f.contentDocument.querySelectorAll('.page-section')[${i}].querySelector('.content-wrapper'); return JSON.stringify({ focus: a ? [a.tagName, a.getAttribute('role'), a.getAttribute('aria-label')] : null, panel: !document.getElementById('section-panel').hidden, top: Math.round(cw.getBoundingClientRect().top * 10) / 10, sy: Math.round(f.contentWindow.scrollY) }); })()`);
  for (const [i, sec, plan, runs] of [[0, 'A', 'G:A:-130', ['R4', 'R8']], [0, 'A', 'G:A:-150', ['R4', 'R5']], [0, 'A', 'G:A:-200', ['R3', 'R8']], [2, 'B', 'G:B:300', ['R3', 'R9']], [2, 'B', 'G:B:-40', ['R3', 'R5']], [2, 'B', 'G:B:-48', ['R7', 'R8']], [2, 'B', 'G:B:-51', ['R7', 'R9']], [2, 'B', 'G:B:-100', ['R5', 'R9']]]) {
    const ps = runs.map((r) => SS[r]?.plans[`${r} ${plan}`]);
    const want = ps.map((p) => (p?.section === sec && p.escaped ? focusKey(p.escaped) : null)), top = ps[0]?.contentTop ?? null;
    const sameTop = ps.every((p) => p && p.contentTop === top);
    const h = evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); const f = document.getElementById('site-frame'), W = f.contentWindow, s = f.contentDocument.querySelectorAll('.page-section')[${i}]; W.scrollTo({ top: W.scrollY + s.querySelector('.content-wrapper').getBoundingClientRect().top - (${top ?? 0}), behavior: 'instant' }); await new Promise((res) => setTimeout(res, 400)); const r = s.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 500, o.top + Math.round((Math.max(r.top, 70) + Math.min(r.bottom, f.clientHeight - 20)) / 2)]); })()`);
    mouse(S, 'move', h[0] - 40, h[1] - 10); await pause(150); mouse(S, 'move', h[0], h[1]); await pause(600);
    const c = evalJs(S, `(() => { const ch = document.getElementById('section-chrome'), e = ch.querySelector('[data-sc="edit"]'), r = e && !ch.hidden ? e.getBoundingClientRect() : null; return JSON.stringify(r && r.width && (ch.dataset.key || '').split('|')[0] === fe.model.sections[${i}].id ? [r.left + r.width / 2, r.top + r.height / 2] : null); })()`);
    if (c) { mouse(S, 'move', c[0], c[1]); await pause(80); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(50); mouse(S, 'up', c[0], c[1]); await pause(900); }
    const open = now(i);
    browser(S, 'press', 'Escape'); await pause(1000);
    const gone = focusNow(), after = now(i);
    add(`Section Escape scrolled: ${sec === 'A' ? 'section 0' : 'section 2'}'s content box at ${top} px, the focus lands where the oracle's does`, !!c && sameTop && open.panel && JSON.stringify(open.focus) === JSON.stringify(['DIV', 'dialog', 'Section editor form']) && Math.abs(open.top - top) <= 1 && !after.panel && after.sy === open.sy && want.every((w) => w !== null && w === gone), JSON.stringify([gone, want, open, after]));
  }
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Arrow keys with the focus on a block's panel itself (CAP-T12PANELARROWS.json, R1 and R2 in opposite key orders;
// task-aaa5adbbcf893e9e): per kind (Text, Shape, the two read) a new block on a new section as one undo step, a real press on its
// toolbar's Edit, then ArrowUp, ArrowDown, ArrowLeft and ArrowRight, 1.2 s apart. Each row: the focus still on the panel, every
// scroller in it where it was, no undo step, the page frame not scrolled and the block's area kept, as the oracle's read 1.2 s
// after that key in both sessions held its own 'opened 1.2s' read. Our new Text block lands at 18/2/20/10 and our Shape at
// 1/2/7/8, so the Shape's ArrowUp row would pass even if the key moved blocks (the grid's top stops it).
{
  const PA = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12PANELARROWS.json', import.meta.url))).runs, KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  const now = () => evalJs(S, `(() => { const p = document.getElementById('block-panel'), scr = [p, ...p.querySelectorAll('*')].filter((x) => x.scrollHeight > x.clientHeight + 1 && ['auto', 'scroll', 'overlay'].includes(getComputedStyle(x).overflowY)); return JSON.stringify({ focus: document.activeElement === p && !p.hidden, scr: scr.map((x) => Math.round(x.scrollTop)).join('/'), over: scr.length > 0, undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled].join('/'), steps: fe.undoDepth, sy: Math.round(document.getElementById('site-frame').contentWindow.scrollY), areas: fe.model.sections[1].blocks.map((b) => b.layout.desktop.area.join('/')).join(' ') }); })()`);
  const still = (r, kind, k) => { const v = Object.entries(PA[r]?.kinds ?? {}).find(([n]) => n.startsWith(`${r} ${kind} keys `))?.[1]; if (!v) return false; const o = Object.fromEntries(v.states), b = o['opened 1.2s'], i = v.states.findIndex(([n]) => n.startsWith(`${k} `) && !n.endsWith(' soon')); const a = i < 0 ? null : v.states[i][1]; return !!a && !!b && a.focus?.[3] === 'Block Editor Form' && a.dialog?.[4] === true && ['scr', 'tab', 'undo', 'sy', 'blocks'].every((x) => JSON.stringify(a[x]) === JSON.stringify(b[x])); };
  for (const kind of ['Text', 'Shape']) {
    const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, ${JSON.stringify(kind)}, true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); await pause(250);
    const e = evalJs(S, `(() => { const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', e[0], e[1]); await pause(150); mouse(S, 'down', e[0], e[1], { buttons: 1 }); await pause(40); mouse(S, 'up', e[0], e[1]); await pause(1000);
    const start = now();
    for (const [i, k] of KEYS.entries()) {
      browser(S, 'press', k); await pause(1200);
      const w = now(), held = ['R1', 'R2'].map((r) => still(r, kind, k));
      add(`Panel arrows ${kind}: ${k} ${i + 1} changes nothing`, start.focus && w.focus && w.scr === start.scr && w.undo === start.undo && w.steps === start.steps && w.sy === start.sy && w.areas === start.areas && held.every(Boolean), JSON.stringify([w, start, held]));
    }
    browser(S, 'press', 'Escape'); await pause(500);
    evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
  }
}
// Enter on a Text block panel's Blend Mode toggle (CAP-T12BLENDENTER.json, R1 and R2 alike; task-56e0f9cbdd4f6758): a new Text block
// on a new section as one undo step, a real press on its toolbar's Edit, real Tabs from the panel until the toggle has the focus
// (ours takes 6, the oracle's 4: our Stroke radios are three stops), a real Enter, read 1.2 s after: the list open with its 16
// modes and Normal picked, the toggle expanded, the focus on the list's box (by tag, role, text and label, as both sessions'
// 'Enter' read), Undo and Redo and the block's blend as before. Ours' box is inside the panel, the oracle's outside its dialog
// (not held). Then a real Escape closes the list and the panel with the focus on BODY, as both sessions' 'Escape' read.
{
  const BE = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12BLENDENTER.json', import.meta.url))).runs;
  const at = (r, n) => Object.fromEntries(BE[r]?.states ?? [])[n];
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), t = p.querySelector('[data-blend-toggle]'), lb = [...document.querySelectorAll('[role=listbox]')].filter((x) => x.getBoundingClientRect().width > 0); return JSON.stringify({ focus: a ? [a.tagName, a.getAttribute('role'), (a.textContent || '').trim().slice(0, 30), a.getAttribute('aria-label')] : null, onBlend: !!t && a === t, expanded: t?.getAttribute('aria-expanded') ?? null, lists: lb.map((x) => [x.querySelectorAll('[role=option]').length, (x.querySelector('[aria-selected=true]')?.textContent || '').trim(), !!a && a !== document.body && a.contains(x)]), panel: !p.hidden, undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled].join('/'), steps: fe.undoDepth, blend: fe.model.sections[1].blocks.at(-1)?.design?.blend ?? null }); })()`);
  const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
  const start = now();
  let tabs = 0;
  for (let t = 1; t <= 10 && !now().onBlend; t++) { browser(S, 'press', 'Tab'); await pause(250); tabs = t; }
  const onToggle = now();
  browser(S, 'press', 'Enter'); await pause(60);
  const soon = now();
  await pause(1140);
  const w = now();
  const fk = (f) => JSON.stringify(f.slice(0, 4));
  const want = (n) => ['R1', 'R2'].map((r) => at(r, n)).map((o) => (o && o.lists.length === 1 && o.lists[0][2] === 16 && o.lists[0][3] === 'Normal' && o.blend?.[4] === 'true' ? fk(o.focus) : null));
  const opened = (q, ws) => q.panel && q.expanded === 'true' && q.lists.length === 1 && q.lists[0][0] === 16 && q.lists[0][1] === 'Normal' && q.lists[0][2] && q.undo === start.undo && q.steps === start.steps && q.blend === start.blend && ws.every((x) => x !== null && x === fk(q.focus));
  const wants = want('Enter'), wantSoon = want('Enter soon');
  // 60 ms after the Enter, as the oracle's 'Enter soon' read, and 1.2 s after, as its 'Enter' read.
  add('Blend Enter Text: Enter on the toggle opens the list with the focus on its box, as the oracle\'s', start.panel && onToggle.onBlend && opened(soon, wantSoon) && opened(w, wants), JSON.stringify([soon, w, wants, wantSoon, tabs]));
  browser(S, 'press', 'Escape'); await pause(1200);
  const g = now(), gone = focusNow(), wantGone = ['R1', 'R2'].map((r) => at(r, 'Escape')).map((o) => (o && o.dialog === null && o.lists.length === 0 ? focusKey(o.focus) : null));
  add('Blend Enter Text: Escape then closes the list and the panel, the focus where the oracle\'s is', w.panel && !g.panel && g.lists.length === 0 && wantGone.every((x) => x !== null && x === gone), JSON.stringify([g, gone, wantGone]));
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Where the open Blend Mode list sits (CAP-T12BLENDFIT.json; task-887cc77a0a475e92). On the oracle the list is 400 tall over
// 16 rows of 45, at its toggle's left and width, its top 1 under the toggle's, unless that runs past the window: then its foot is
// 16 above the window's (a Shape's toggle at 728: T1, R1 and R2; a Text's at 435 and 446: R1 and R3). A new Shape and a new Text
// on a new section, a real press on Edit, then on the toggle; read 800 ms after. For the Shape, the options whose centre is on
// the option at the list's first scroll are the oracle's; each option, scrolled into view in the list, has its centre on it; a
// real press on Multiply's centre picks Multiply and closes the list, as on the oracle (on main it lands on the page frame).
{
  const BF = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12BLENDFIT.json', import.meta.url))).runs;
  const R = (q) => q.map((v) => Math.round(v * 2) / 2);
  const oracle = (kind) => Object.entries(BF).flatMap(([r, run]) => (run[kind] ? [[r, run[kind]]] : []));
  const fit = () => evalJs(S, `(() => { const p = document.getElementById('block-panel'), t = p.querySelector('[data-blend-toggle]'), L = p.querySelector('.bp-listbox'); if (!t || !L || p.hidden) return JSON.stringify(null); const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }; const hit = (o) => { const q = o.getBoundingClientRect(), h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!h && (h === o || o.contains(h)); }; const opts = [...L.querySelectorAll('[role=option]')]; const first = opts.map((o) => [o.textContent.trim(), hit(o)]); const each = opts.map((o) => { L.scrollTop = o.getBoundingClientRect().top - L.getBoundingClientRect().top + L.scrollTop - (L.clientHeight - o.offsetHeight) / 2; return hit(o); }); L.scrollTop = 0; return JSON.stringify({ inner: innerHeight, toggle: R(t), list: R(L), sh: L.scrollHeight, first, each }); })()`);
  const shape = (o) => ({ dl: o.list[0] - o.toggle[0], dw: o.list[2] - o.toggle[2], h: o.list[3], sh: o.sh, foot: o.inner - o.list[1] - o.list[3], under: o.toggle[1] + 1 + o.list[3] > o.inner - 16 });
  for (const kind of ['Shape', 'Text']) {
    const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, ${JSON.stringify(kind)}, true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
    const t = evalJs(S, `(() => { const r = document.querySelector('#block-panel [data-blend-toggle]')?.getBoundingClientRect(); return JSON.stringify(r ? [r.left + r.width / 2, r.top + r.height / 2] : null); })()`);
    if (t) { mouse(S, 'move', t[0], t[1]); await pause(150); mouse(S, 'down', t[0], t[1], { buttons: 1 }); await pause(40); mouse(S, 'up', t[0], t[1]); await pause(800); }
    const w = t && fit(), wants = oracle(kind);
    if (kind === 'Text') {
      const got = w && R([w.list[0] - w.toggle[0], w.list[1] - w.toggle[1], w.list[2] - w.toggle[2], w.list[3], w.sh]);
      const want = wants.map(([, o]) => R([o.list[0] - o.toggle[0], o.list[1] - o.toggle[1], o.list[2] - o.toggle[2], o.list[3], o.sh]));
      add('Blend fit Text: the list at its toggle, 1 under its top', !!got && wants.length >= 2 && want.every((x) => JSON.stringify(x) === JSON.stringify(got)), JSON.stringify([got, want]));
    } else {
      const got = w && shape(w), want = wants.map(([, o]) => shape(o));
      add('Blend fit Shape: the list\'s foot 16 above the window\'s', !!got && wants.length >= 2 && want.every((x) => JSON.stringify(R(Object.values(x).map(Number))) === JSON.stringify(R(Object.values(got).map(Number)))), JSON.stringify([got, want]));
      const first = w && JSON.stringify(w.first), wantFirst = wants.map(([, o]) => JSON.stringify(o.first));
      add('Blend fit Shape: the options in view are the oracle\'s', !!w && wants.length >= 2 && wantFirst.every((x) => x === first) && w.each.every(Boolean), JSON.stringify([w?.first, w?.each, wantFirst]));
      const m = evalJs(S, `(() => { const o = document.querySelector('#block-panel [data-blend="multiply"]'); if (!o) return JSON.stringify(null); const r = o.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
      if (m) { mouse(S, 'move', m[0], m[1]); await pause(150); mouse(S, 'down', m[0], m[1], { buttons: 1 }); await pause(40); mouse(S, 'up', m[0], m[1]); await pause(800); }
      const after = evalJs(S, `JSON.stringify({ panel: !document.getElementById('block-panel').hidden, lists: document.querySelectorAll('#block-panel [role=listbox]').length, blend: fe.model.sections[1].blocks.at(-1)?.design?.blend ?? null })`);
      const wantPick = wants.map(([, o]) => o.picked);
      add('Blend fit Shape: a press on Multiply picks it', !!m && after.panel && after.lists === 0 && after.blend === 'multiply' && wantPick.length >= 2 && wantPick.every((x) => x?.blend === 'multiply' && x.lists === 0 && x.panel), JSON.stringify([after, wantPick]));
    }
    browser(S, 'press', 'Escape'); await pause(400);
    evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
  }
}
// Keys with the focus on the open Blend Mode list's box (CAP-T12BLENDKEYS.json; task-85a448d659c1a92a). Per key, a new Text block
// on a new section, a real press on Edit, real Tabs to the toggle, a real Enter (the list opens with the focus on its box), then
// the key, read 60 ms and 1.2 s after (an arrow then once more). ArrowDown changes nothing; ArrowUp scrolls the list to its foot
// (R1 and R3). Enter, Space, Tab (R1 and R3) and Shift+Tab (R4 and R5) close the list with nothing picked and the focus on the
// toggle. Then a real press on Multiply: it is picked and the focus is on the toggle (read on a Shape: T1, R1 and R2).
{
  const BK = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12BLENDKEYS.json', import.meta.url))).runs;
  const fk = (f) => JSON.stringify(f.slice(0, 4));
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), t = p.querySelector('[data-blend-toggle]'), lb = [...document.querySelectorAll('[role=listbox]')].filter((x) => x.getBoundingClientRect().width > 0); const b = fe.model.sections[1].blocks.at(-1); return JSON.stringify({ focus: a ? [a.tagName, a.getAttribute('role'), (a.textContent || '').trim().slice(0, 30), a.getAttribute('aria-label')] : null, onBlend: !!t && a === t, open: lb.length, top: lb[0] ? Math.round(lb[0].scrollTop) : null, foot: lb[0] ? lb[0].scrollTop + lb[0].clientHeight >= lb[0].scrollHeight - 1 && lb[0].scrollHeight > lb[0].clientHeight : null, selected: lb[0] ? (lb[0].querySelector('[aria-selected=true]')?.textContent || '').trim() : null, panel: !p.hidden, undo: [!document.getElementById('undo').disabled, !document.getElementById('redo').disabled].join('/'), steps: fe.undoDepth, sy: Math.round(document.getElementById('site-frame').contentWindow.scrollY), area: b?.layout.desktop.area.join('/') ?? null, blend: b?.design?.blend ?? null }); })()`);
  const open = async () => {
    const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
    for (let t = 1; t <= 10 && !now().onBlend; t++) { browser(S, 'press', 'Tab'); await pause(250); }
    browser(S, 'press', 'Enter'); await pause(1000);
    return now();
  };
  const reads = (K) => Object.values(BK).flatMap((run) => (run.keys?.[K] ? [Object.fromEntries(run.keys[K])] : []));
  const same = (q, o) => q.panel && q.undo === o.undo && q.steps === o.steps && q.area === o.area && q.blend === o.blend && q.sy === o.sy;
  for (const K of ['ArrowDown', 'ArrowUp', 'Enter', 'Space', 'Tab', 'Shift+Tab']) {
    const o = await open(), want = reads(K), arrow = K.startsWith('Arrow');
    const box = o.open === 1 && o.top === 0 && o.selected === 'Normal' && want.length >= 2 && want.every((r) => fk(r['Enter (open)'].focus) === fk(o.focus));
    browser(S, 'press', K); await pause(60);
    const soon = now(); await pause(1140);
    const w = now();
    const later = arrow ? (browser(S, 'press', K), await pause(1000), now()) : w;
    const names = arrow ? [`${K} soon`, K, `${K} x2`] : K === 'Shift+Tab' ? ['Shift+Tab 1'] : [`${K} soon`, K];
    const oks = want.every((r) => names.every((n) => r[n] && (arrow ? r[n].open === 1 && fk(r[n].focus) === fk(r['Enter (open)'].focus) && r[n].scroll[0] === (K === 'ArrowUp' ? r[n].scroll[1] - r[n].scroll[2] : 0) : r[n].open === 0 && r[n].onBlend)));
    const ok = (q) => same(q, o) && (arrow ? q.open === 1 && fk(q.focus) === fk(o.focus) && q.selected === 'Normal' && (K === 'ArrowUp' ? q.foot : q.top === 0) : q.open === 0 && q.onBlend && fk(q.focus) === fk(want[0][names.at(-1)].focus));
    add(`Blend keys Text: ${K} on the open list's box, as the oracle's`, box && oks && ok(soon) && ok(w) && ok(later), JSON.stringify([o, soon, w, later, oks]));
    browser(S, 'press', 'Escape'); await pause(400);
  }
  // A real press on an option picks it and puts the focus on the toggle.
  await open();
  const m = evalJs(S, `(() => { const o = document.querySelector('#block-panel [data-blend="multiply"]'); if (!o) return JSON.stringify(null); const r = o.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  if (m) { mouse(S, 'move', m[0], m[1]); await pause(150); mouse(S, 'down', m[0], m[1], { buttons: 1 }); await pause(40); mouse(S, 'up', m[0], m[1]); await pause(1000); }
  const p = now(), wantPick = Object.values(BK).flatMap((run) => (run.pick ? [Object.fromEntries(run.pick)] : []));
  add('Blend keys Text: a press on Multiply puts the focus on the toggle', !!m && p.panel && p.open === 0 && p.blend === 'multiply' && p.onBlend && wantPick.length >= 2 && wantPick.every((r) => r['Multiply pressed 1.8s'].onBlend && r['Multiply pressed 1.8s'].open === 0 && fk(r['Multiply pressed 1.8s'].focus) === fk(p.focus)), JSON.stringify([p, wantPick.map((r) => r['Multiply pressed 1.8s'].focus)]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// A Text block panel's Stroke choices are one Tab stop moved by the arrow keys (CAP-T12STROKEKEYS.json; task-84bd9538b4ab47de).
// A new Text block on a new section, a real press on Edit, real Tabs from the panel: the oracle's third reaches the picked choice
// (No Stroke) and its fourth the Blend Mode toggle (R3, R4, R5; CAP-T12BLENDENTER R1 and R2). Then from the choice ArrowRight,
// ArrowRight, ArrowLeft, ArrowDown, ArrowUp, Tab and Shift+Tab: which choice is picked and which has the focus after each, as in
// R4 and R5; the block's top-left grid line stays.
{
  const SK = Object.values(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12STROKEKEYS.json', import.meta.url))).runs);
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), r = [...p.querySelectorAll('[role=radio][data-dset="stroke"]')]; const b = fe.model.sections[1].blocks.at(-1); return JSON.stringify({ panel: !p.hidden && p.contains(a), stroke: r.map((x) => [x.getAttribute('aria-label'), x.getAttribute('aria-checked'), x.getAttribute('tabindex') ?? '0', x === a]), onBlend: !!a && a.matches('[data-blend-toggle]'), name: a ? (a.textContent || '').trim() || a.getAttribute('aria-label') : null, tag: a?.tagName ?? null, area: b?.layout.desktop.area.join('/') ?? null }); })()`);
  const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
  const start = now(), tabs = [];
  for (let t = 1; t <= 4; t++) { browser(S, 'press', 'Tab'); await pause(250); tabs.push(now()); }
  const picked = (q) => q.stroke.filter((x) => x[1] === 'true').map((x) => x[0]), focused = (q) => q.stroke.filter((x) => x[3]).map((x) => x[0]);
  const at = SK.map((run) => run.steps.findIndex(([n, q]) => q.focus?.[0] === 'INPUT' && q.focus?.[6] === '0' && n.startsWith('Tab ')));
  const fourth = SK.filter((run) => run.steps.some(([n]) => n === 'Tab 4')).map((run) => Object.fromEntries(run.steps)['Tab 4'].onBlend);
  // The oracle's choice is a radio input reached by the third Tab with the fourth on Blend Mode: ours the same by index.
  add('Stroke Text: one Tab stop, on the picked choice', start.panel && at.length >= 3 && at.every((i, n) => SK[n].steps[i][0] === 'Tab 3') && fourth.length >= 1 && fourth.every(Boolean) && JSON.stringify(focused(tabs[2])) === '["No Stroke"]' && tabs[2].stroke.map((x) => x[2]).join() === '0,-1,-1' && tabs[3].onBlend, JSON.stringify([tabs.map((q) => [q.tag, q.name, focused(q)]), at, fourth]));
  // The block's top-left grid line stays (a stroke makes a Text one row taller on the oracle as on ours, so the far lines move).
  const corner = (area) => (area || '').split('/').slice(0, 2).join('/');
  const corners = (q) => JSON.stringify((q.blocks?.[0]?.[2] || '').split('|').map((g) => corner(g.replace('grid-area:', '').trim())));
  browser(S, 'press', 'Shift+Tab'); await pause(400);
  const back = now(), seq = [];
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Tab', 'Shift+Tab']) { browser(S, 'press', k); await pause(700); const q = now(); seq.push([k, picked(q), focused(q), q.tag === 'BUTTON' && q.name === 'Stroke Color', corner(q.area) === corner(start.area)]); }
  const label = (r) => (r[0].includes('Stroke') ? r[0] : null);
  const want = SK.filter((run) => run.steps.some(([n]) => n === 'Shift+Tab')).map((run) => { const i = run.steps.findIndex(([n]) => n === 'Tab 3'); const c0 = corners(run.steps[i][1]); return run.steps.slice(i + 1).map(([n, q]) => [n, q.stroke.filter((x) => x[1] === 'true').map(label), q.stroke.filter((x) => x[3]).map(label), q.focus[0] === 'BUTTON' && q.focus[2] === 'Stroke Color', corners(q) === c0]); });
  add('Stroke Text: the arrow keys pick and move the focus, Tab leaves', JSON.stringify(focused(back)) === '["No Stroke"]' && want.length >= 2 && want.every((w) => JSON.stringify(w) === JSON.stringify(seq)), JSON.stringify([seq, want]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// A Text block panel's Thickness choices (S, M, L and the custom one) are one Tab stop moved by the arrow keys, which go round all
// four (CAP-T12THICKKEYS.json, J1 to J3; task-96345b06eb00fa8f). The set-up of the Stroke rows above: a new Text, a real press on
// Edit, real Tabs to the Stroke choice, ArrowRight to Solid, then Tabs: the oracle's first reaches Stroke Color and its second
// the picked Thickness choice (S). Then ArrowRight x4, ArrowLeft x2, ArrowDown, ArrowUp, Tab and Shift+Tab: per key the focused
// choice, the one with tabindex 0, the custom range's value (J2 and J3; J1 saw the range only by the toggle moving) and the
// picked size, on the custom choice too: the oracle keeps the size it left checked there (CAP-T12THICKPICK.json,
// task-f1432f85169c50b6). Tab leaves the group (to the Corner field: the Corner rows below hold it) and Shift+Tab comes back.
// The block's top-left grid line stays.
{
  const TK = Object.values(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12THICKKEYS.json', import.meta.url))).runs);
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), r = [...p.querySelectorAll('[role=radio][data-dset="strokeSize"]')]; const rg = p.querySelector('input[type=range][data-design="strokePx"]'); const b = fe.model.sections[1].blocks.at(-1); return JSON.stringify({ panel: !p.hidden && p.contains(a), th: r.map((x) => [x.dataset.v === 'custom' ? 'custom' : x.dataset.v, x.getAttribute('aria-checked'), x.getAttribute('tabindex') ?? '0', x === a]), range: rg ? [rg.value] : [], name: a ? a.getAttribute('aria-label') || (a.textContent || '').trim() : null, area: b?.layout.desktop.area.join('/') ?? null }); })()`);
  const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
  for (let t = 1; t <= 3; t++) { browser(S, 'press', 'Tab'); await pause(250); }
  const onStroke = evalJs(S, `(() => JSON.stringify(!!document.activeElement?.matches?.('[role=radio][data-dset="stroke"]')))()`);
  browser(S, 'press', 'ArrowRight'); await pause(900);
  const tabs = [];
  for (let t = 1; t <= 2; t++) { browser(S, 'press', 'Tab'); await pause(300); tabs.push(now()); }
  const lab = (r) => (r[0] === 'on' ? 'custom' : r[0]);
  const wantTabs = TK.map((run) => { const s = Object.fromEntries(run.steps); const q = s['Tab to thickness 2']; return [s['Tab to thickness 1'].focus[2], q.thickness.filter((x) => x[3]).map(lab), q.thickness.map((x) => x[2]).join()]; });
  const gotTabs = [tabs[0].name, tabs[1].th.filter((x) => x[3]).map((x) => x[0]), tabs[1].th.map((x) => x[2]).join()];
  add('Thickness Text: one Tab stop, on the picked choice', onStroke && tabs[1].panel && wantTabs.length >= 3 && wantTabs.every((w) => JSON.stringify(w) === JSON.stringify(gotTabs)), JSON.stringify([gotTabs, wantTabs]));
  const corner = (area) => (area || '').split('/').slice(0, 2).join('/');
  const keys = ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Tab', 'Shift+Tab'];
  const step = (k, focused, zero, picked, range, inPanel, stays) => [k, focused, zero, picked, range, inPanel, stays];
  const seq = [];
  for (const k of keys) { browser(S, 'press', k); await pause(800); const q = now(); seq.push(step(k, q.th.filter((x) => x[3]).map((x) => x[0]), q.th.filter((x) => x[2] === '0').map((x) => x[0]), q.th.filter((x) => x[1] === 'true').map((x) => x[0]), q.range, q.panel, corner(q.area) === corner(tabs[1].area))); }
  const want = TK.map((run) => { const i = run.steps.findIndex(([n]) => n === 'Tab to thickness 2'); const c0 = run.steps[i][1].blocks.map((b) => b[0]).join(); return run.steps.slice(i + 1).map(([n, q]) => step(n, q.thickness.filter((x) => x[3]).map(lab), q.thickness.filter((x) => x[2] === '0').map(lab), q.thickness.filter((x) => x[1] === 'true').map(lab), q.range, q.focus[7], q.blocks.map((b) => b[0]).join() === c0)); });
  // J1's probe did not read the range's value: its steps are held without it, the values by J2 and J3.
  const withRange = want.filter((w) => w.some((x) => x[4].length)), noRange = (w) => JSON.stringify(w.map((x) => [...x.slice(0, 4), ...x.slice(5)]));
  add('Thickness Text: the arrow keys go round S, M, L and custom, Tab leaves', want.length >= 3 && withRange.length >= 2 && withRange.every((w) => JSON.stringify(w) === JSON.stringify(seq)) && want.every((w) => noRange(w) === noRange(seq)), JSON.stringify([seq, want]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Where a new Shape's panel sits against its block (CAP-T12PANELTOP.json, J1 J2 J4 J5; task-5fc2c9727ea5b11c). The Blend fit
// set-up above: a new Shape on a new section, a real press on Edit. The oracle was read with its block where this set-up puts
// ours (J4, J5: the panel's top 163, its Blend Mode toggle's 590); then the frame scrolled so the block's top is 150, 380 and 650
// under the frame's: the panel's top is the block's, rounded, plus 2, and low in the window its foot stops 18 above the window's.
{
  const PT = Object.values(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12PANELTOP.json', import.meta.url))).runs).flatMap((run) => run.points);
  const place = () => evalJs(S, `(() => { const p = document.getElementById('block-panel'), f = document.getElementById('site-frame'), fr = f.getBoundingClientRect(); const b = fe.model.sections[1].blocks.at(-1); const el = f.contentDocument.querySelector('[data-block-id="' + b.id + '"]'); const q = el?.getBoundingClientRect(), t = p.querySelector('[data-blend-toggle]')?.getBoundingClientRect(); return JSON.stringify(p.hidden || !q || !t ? null : { block: fr.top + q.top, top: p.getBoundingClientRect().top, h: p.offsetHeight, toggle: t.top, inner: innerHeight }); })()`);
  const edit = async () => { const c = evalJs(S, `(() => { const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`); mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000); };
  evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Shape', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); return 'true'; })()`);
  await edit();
  const at = place(), spot = PT.filter(([k, n]) => k === 'Shape' && n.endsWith('opened at 106'));
  add('Panel place Shape: at the set-up, the oracle\'s top and toggle', !!at && spot.length >= 2 && spot.every(([, , blk, dlg, tog]) => Math.abs(blk[1] - at.block) <= 1 && Math.abs(dlg[1] - at.top) <= 0.5 && Math.abs(tog - at.toggle) <= 0.5), JSON.stringify([at, spot.map((x) => [x[2][1], x[3][1], x[4]])]));
  const got = [];
  for (const want of [150, 380, 650]) {
    browser(S, 'press', 'Escape'); await pause(300);
    evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.select(null); await sleep(200); const f = document.getElementById('site-frame'); const b = fe.model.sections[1].blocks.at(-1); const el = f.contentDocument.querySelector('[data-block-id="' + b.id + '"]'); f.contentWindow.scrollBy(0, el.getBoundingClientRect().top - ${want}); await sleep(400); fe.select(fe.model.sections[1].id, b.id); await sleep(300); return 'true'; })()`);
    await edit(); got.push([want, place()]);
  }
  // The oracle's rule at each point it read, held for ours at 150 and 380; at 650 the foot.
  const rule = (blk, h, inner) => Math.min(Math.round(blk) + 2, inner - 18 - h);
  const oracleOk = PT.length >= 10 && PT.every(([, , blk, dlg, , inner]) => dlg[1] === rule(blk[1], dlg[3], inner[1]));
  const mid = got.filter(([w]) => w !== 650).map(([w, q]) => [w, q && q.top - Math.round(q.block), q && q.toggle - q.top]);
  add('Panel place Shape: its top the block\'s, rounded, plus 2', oracleOk && mid.every(([, d, t]) => d === 2 && Math.abs(t - 427) <= 0.5) && PT.filter(([k, n]) => k === 'Shape' && /at (150|380)$/.test(n)).length >= 3, JSON.stringify(mid));
  const low = got.find(([w]) => w === 650)[1], lows = PT.filter(([k, n]) => k === 'Shape' && n.endsWith('at 650'));
  add('Panel place Shape: low in the window, its foot 18 above the window\'s', oracleOk && !!low && low.block + 2 > low.inner - 18 - low.h && low.inner - low.top - low.h === 18 && lows.length >= 2 && lows.every(([, , , dlg, , inner]) => inner[1] - dlg[1] - dlg[3] === 18), JSON.stringify([low, lows.map((x) => x[3])]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); document.getElementById('site-frame').contentWindow.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// The open Blend Mode list's padding, and ArrowLeft and ArrowRight with the focus on its box (CAP-T12BLENDSIDE.json; task-
// 4c1809534c3e1ac2). The set-up of the Blend keys rows above: a new Text, a real press on Edit, real Tabs to the toggle, a real
// Enter. The oracle's list has no padding: every point down its box's middle and across it 22 under its top is on an option (J1,
// J2, J6, J7), so a press there always lands on an option; ours the same. ArrowRight (J1, J2) and ArrowLeft (J6, J7) close the
// list with the focus on the toggle, read 60 ms and 1.2 s after; nothing is picked, the block stays, no undo step.
{
  const BS = Object.values(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12BLENDSIDE.json', import.meta.url))).runs);
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), t = p.querySelector('[data-blend-toggle]'), lb = [...document.querySelectorAll('[role=listbox]')].filter((x) => x.getBoundingClientRect().width > 0); const b = fe.model.sections[1].blocks.at(-1); return JSON.stringify({ box: !!a && a.matches('.bp-blend-doc'), onBlend: !!t && a === t, open: lb.length, panel: !p.hidden && p.contains(a), steps: fe.undoDepth, area: b?.layout.desktop.area.join('/') ?? null, blend: b?.design?.blend ?? null }); })()`);
  const pad = () => evalJs(S, `(() => { const L = [...document.querySelectorAll('[role=listbox]')].find((x) => x.getBoundingClientRect().height > 0); if (!L) return JSON.stringify(null); const q = L.getBoundingClientRect(); let miss = 0; const on = (x, y) => !!document.elementFromPoint(x, y)?.closest?.('[role=option]'); for (let y = Math.ceil(q.top); y < q.bottom; y++) if (!on(q.left + q.width / 2, y)) miss++; for (let x = Math.ceil(q.left); x < q.right; x++) if (!on(x, q.top + 22)) miss++; return JSON.stringify({ h: q.height, miss }); })()`);
  const open = async () => {
    const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
    for (let t = 1; t <= 10 && !now().onBlend; t++) { browser(S, 'press', 'Tab'); await pause(250); }
    browser(S, 'press', 'Enter'); await pause(1000);
    return now();
  };
  let o = await open();
  const p = pad();
  add('Blend side Text: the open list has no padding', o.box && o.open === 1 && !!p && p.h === 400 && p.miss === 0 && BS.length >= 4 && BS.every((r) => r.pad.nMiss === 0 && r.pad.box[3] === 400), JSON.stringify([o, p, BS.map((r) => r.pad.nMiss)]));
  for (const K of ['ArrowRight', 'ArrowLeft']) {
    if (K !== 'ArrowRight') { browser(S, 'press', 'Escape'); await pause(400); o = await open(); }
    const want = BS.filter((r) => r.key === K).map((r) => Object.fromEntries(r.steps));
    const oks = want.length >= 2 && want.every((r) => [`${K} soon`, K].every((n) => r[n].lists.length === 0 && r[n].onBlend && r[n].dialogFocus && JSON.stringify(r[n].blocks) === JSON.stringify(r['Enter (open)'].blocks) && JSON.stringify(r[n].undo) === JSON.stringify(r['Enter (open)'].undo)));
    browser(S, 'press', K); await pause(60);
    const soon = now(); await pause(1140);
    const w = now();
    const ok = (q) => q.open === 0 && q.onBlend && q.panel && q.steps === o.steps && q.area === o.area && q.blend === o.blend;
    add(`Blend side Text: ${K} on the open list's box closes it, the focus on the toggle`, o.box && o.open === 1 && oks && ok(soon) && ok(w), JSON.stringify([o, soon, w, oks]));
  }
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// A Text block panel's Padding choices (S, M, L and the custom one) are one Tab stop moved by ArrowLeft and ArrowRight, round all
// four; ArrowDown and ArrowUp do nothing (CAP-T12PADKEYS.json; task-ed5917314c63f485). Under a stroke (K1, K2: phase Q) and under a
// background (K3, K4: phase G). A new Text, a real press on Edit, Solid (or Background) picked by a press in the panel, the focus put
// on the Blend Mode toggle, then real keys: Shift+Tab reaches the picked choice (M), the only one with tabindex 0, and Tab goes
// back to the toggle (G; Q reached M by Tab from Corner's choice: the Corner rows below hold that order). Then the keys of Q (K2's list; K1's
// is its first ten): per key the picked, focused and tabindex 0 choices, the custom padding's two fields, where the focus is when it
// is off the choices, and the block's top-left grid lines.
{
  const PK = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12PADKEYS.json', import.meta.url))).runs;
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), r = [...p.querySelectorAll('[role=radio][data-dset="pad"]')]; const b = fe.model.sections[1].blocks.at(-1); return JSON.stringify({ panel: !p.hidden && p.contains(a), pad: r.map((x) => [x.dataset.v, x.getAttribute('aria-checked'), x.getAttribute('tabindex') ?? '0', x === a]), ranges: [...p.querySelectorAll('input[type=text][data-design="padY"], input[type=text][data-design="padX"]')].map((x) => x.value), name: !a ? null : a.matches('[data-blend-toggle]') ? 'blend' : a.getAttribute('aria-label') || (a.textContent || '').trim().slice(0, 40), area: b?.layout.desktop.area.join('/') ?? null }); })()`);
  const fresh = (pick) => {
    const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); return pause(250).then(async () => {
      mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
      evalJs(S, `(async () => { const p = document.getElementById('block-panel'); p.querySelector(${JSON.stringify(pick)}).click(); await new Promise((r) => setTimeout(r, 400)); p.querySelector('[data-blend-toggle]').focus(); return 'true'; })()`);
      await pause(300);
    });
  };
  const lab = (r) => (['S', 'M', 'L'].includes(r[0]) ? r[0] : r[0].startsWith('Custom') ? 'custom' : `?${r[0]}`);
  const off = (q) => (q.focus[3] || q.focus[12] || q.focus[2] || '').replace(/^Blend Mode.*/, 'blend');
  const want = (q) => [q.pad.filter((x) => x[1] === 'true').map(lab), q.pad.filter((x) => x[3]).map(lab), q.pad.filter((x) => x[2] === '0').map(lab), q.ranges.map((x) => x[1]), q.pad.some((x) => x[3]) ? null : off(q)];
  const got = (q) => [q.pad.filter((x) => x[1] === 'true').map((x) => x[0]), q.pad.filter((x) => x[3]).map((x) => x[0]), q.pad.filter((x) => x[2] === '0').map((x) => x[0]), q.ranges, q.pad.some((x) => x[3]) ? null : q.name];
  const corner = (area) => (area || '').split('/').slice(0, 2).join('/');
  const gcorner = (q) => JSON.stringify(q.blocks.map((b) => b[0].split('|').map((g) => corner(g.replace('grid-area:', '').trim()))));
  const runs = (ph) => Object.entries(PK).filter(([k]) => k.endsWith(` ${ph}`)).map(([, run]) => run.steps);
  const arrive = (steps) => steps.filter(([n]) => n.startsWith('Tab to padding')).at(-1)[1];
  const stepsAfter = (steps) => { const i = steps.indexOf(steps.filter(([n]) => n.startsWith('Tab to padding')).at(-1)); const c0 = gcorner(steps[i][1]); return steps.slice(i + 1).map(([n, q]) => [n, ...want(q), q.focus[7], gcorner(q) === c0]); };
  const press = async (k) => { browser(S, 'press', k); await pause(800); return now(); };
  // Under a stroke.
  await fresh('[data-dset="stroke"][data-v="solid"]');
  const a0 = now(), s1 = await press('Shift+Tab'), t1 = await press('Tab'), s2 = await press('Shift+Tab');
  const Q = runs('Q'), G = runs('G');
  const wantStop = [...Q, ...G].map((st) => want(arrive(st)));
  const stop = (q) => JSON.stringify(got(q).slice(0, 3));
  add('Padding Text, stroke: one Tab stop, on the picked choice', a0.name === 'blend' && Q.length >= 2 && G.length >= 2 && wantStop.every((w) => JSON.stringify(w.slice(0, 3)) === stop(s1)) && t1.name === 'blend' && stop(s2) === stop(s1), JSON.stringify([[a0.name, got(s1), t1.name, got(s2)], wantStop]));
  const keys = Q.map(stepsAfter).sort((x, y) => y.length - x.length)[0].map((x) => x[0]);
  const seq = [];
  for (const k of keys) { const q = await press(k); seq.push([k, ...got(q), q.panel, corner(q.area) === corner(a0.area)]); }
  const wantQ = Q.map(stepsAfter);
  add('Padding Text, stroke: ArrowLeft and ArrowRight go round S, M, L and custom, Up and Down do nothing, Tab leaves', wantQ.length >= 2 && keys.length >= 14 && wantQ.every((w) => JSON.stringify(w) === JSON.stringify(seq.slice(0, w.length))), JSON.stringify([seq, wantQ]));
  browser(S, 'press', 'Escape'); await pause(400);
  // Under a background.
  await fresh('input[data-design="background"]');
  const seqG = [];
  for (const k of ['Shift+Tab', 'ArrowRight', 'ArrowLeft', 'Tab', 'Shift+Tab']) { const q = await press(k); seqG.push([k, ...got(q), q.panel]); }
  const wantG = G.map((st) => { const i = st.indexOf(st.filter(([n]) => n.startsWith('Tab to padding')).at(-1)); return [['Shift+Tab', ...want(st[i][1]), st[i][1].focus[7]], ...st.slice(i + 1).map(([n, q]) => [n, ...want(q), q.focus[7]])]; });
  add('Padding Text, background: one Tab stop, the arrows pick, Tab leaves', wantG.length >= 2 && wantG.every((w) => JSON.stringify(w) === JSON.stringify(seqG)), JSON.stringify([seqG, wantG]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// A Text block panel's Corner row (CAP-T12CORNERKEYS.json, K1 and K2; task-23bc64074e491b32). With Solid picked, from the
// Thickness choice (S) Tab goes to the Corner field, then to the Uniform/Individual choice (one stop: the picked one has tabindex 0),
// then Padding's picked choice (M), then the Blend Mode toggle; Shift+Tab goes back the same way. On the choice ArrowRight and
// ArrowLeft pick Individual or Uniform with the focus, ArrowDown and ArrowUp do nothing; Tab from Individual goes to the Top left
// field. A new Text, a real press on Edit, Solid by a press in the panel, the focus put on the Thickness choice, then real keys.
// Per step where the focus is, and on the choice the picked, focused and tabindex 0 ones; the four fields show with Individual
// (the oracle's fade out over 800 ms after ArrowLeft, so their count is not compared step by step); the top-left grid lines stay.
{
  const CK = Object.values(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12CORNERKEYS.json', import.meta.url))).runs);
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), r = [...p.querySelectorAll('[role=radio][data-stack^="corners:"]')]; const b = fe.model.sections[1].blocks.at(-1); const where = !a ? null : a.matches('[data-blend-toggle]') ? 'blend' : a.matches('[data-dset="strokeSize"]') ? 'Thickness ' + (a.dataset.v === 'custom' ? 'custom' : a.dataset.v) : a.matches('[data-stack-field="corner"]') ? 'Corner field' : a.matches('[data-dset="pad"]') ? 'Padding ' + a.dataset.v : a.matches('[data-stack^="corners:"]') ? (a.dataset.stack === 'corners:1' ? 'Individual' : 'Uniform') : (a.getAttribute('aria-label') || (a.textContent || '').trim()).slice(0, 40); return JSON.stringify({ panel: !p.hidden && p.contains(a), corner: r.map((x) => [x.dataset.stack === 'corners:1' ? 'Individual' : 'Uniform', x.getAttribute('aria-checked'), x.getAttribute('tabindex') ?? '0', x === a]), four: p.querySelectorAll('.st-corners input').length, where, area: b?.layout.desktop.area.join('/') ?? null }); })()`);
  const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
  evalJs(S, `(async () => { const p = document.getElementById('block-panel'); p.querySelector('[data-dset="stroke"][data-v="solid"]').click(); await new Promise((r) => setTimeout(r, 400)); p.querySelector('[data-dset="strokeSize"][aria-checked="true"]').focus(); return 'true'; })()`);
  await pause(300);
  const press = async (k) => { browser(S, 'press', k); await pause(800); return now(); };
  const lab = (r) => (r[0].startsWith('Uniform') ? 'Uniform' : r[0].startsWith('Individual') ? 'Individual' : `?${r[0]}`);
  const where = (q) => { const f = q.focus; if (q.onBlend) return 'blend'; if (f[9] === 'Thickness') return `Thickness ${f[12] || 'custom'}`; if (f[0] === 'INPUT' && f[8] === 'text') return f[3] || (f[12] === 'Corner' ? 'Corner field' : '?'); if (/corner radii/.test(f[3] || '')) return lab([f[3]]); if (/block background padding/.test(f[3] || '')) return `Padding ${f[2]}`; return `?${f[3] || f[2]}`; };
  const t0 = now(), tour = [];
  const tn = CK[0].steps.filter(([n]) => n.startsWith('Tab on')).length, sn = CK[0].steps.filter(([n]) => n.startsWith('Shift+Tab back')).length;
  for (let i = 1; i <= tn; i++) { const q = await press('Tab'); tour.push([`Tab on ${i}`, q.where, q.corner.map((x) => x[2]).join(), q.panel]); }
  for (let i = 1; i <= sn; i++) { const q = await press('Shift+Tab'); tour.push([`Shift+Tab back ${i}`, q.where, q.corner.map((x) => x[2]).join(), q.panel]); }
  const wantTour = CK.map((run) => run.steps.filter(([n]) => n.startsWith('Tab on') || n.startsWith('Shift+Tab back')).map(([n, q]) => [n, where(q), q.corner.map((x) => x[2]).join(), q.focus[7]]));
  add('Corner Text: Tab goes to the Corner field, then the choice (one stop), then Padding; Shift+Tab back', t0.where === 'Thickness S' && wantTour.length >= 2 && wantTour.every((w) => JSON.stringify(w) === JSON.stringify(tour)), JSON.stringify([t0.where, tour, wantTour]));
  // From the Thickness choice two Tabs to the Corner choice, then the oracle's keys (K2's list; K1's is its first six).
  await press('Tab'); const u = await press('Tab');
  const corner = (area) => (area || '').split('/').slice(0, 2).join('/');
  const gcorner = (q) => JSON.stringify(q.blocks.map((b) => b[0].split('|').map((g) => corner(g.replace('grid-area:', '').trim()))));
  const after = (run) => { const i = run.steps.findLastIndex(([n]) => n.startsWith('Tab to corner')); const c0 = gcorner(run.steps[i][1]); return run.steps.slice(i + 1).map(([n, q]) => [n, q.corner.filter((x) => x[1] === 'true').map(lab), q.corner.filter((x) => x[3]).map(lab), q.corner.filter((x) => x[2] === '0').map(lab), q.corner.some((x) => x[3]) ? null : where(q), q.focus[7], gcorner(q) === c0]); };
  const want = CK.map(after), keys = want.reduce((a, w) => (w.length > a.length ? w : a), []).map((x) => x[0]);
  const fourOk = CK.every((run) => run.steps.every(([, q]) => !q.corner.some((x) => x[0].startsWith('Individual') && x[1] === 'true') || q.fields.filter((f) => f[0]).length === 4));
  const seq = []; let fours = true;
  for (const k of keys) { const q = await press(k); const picked = q.corner.filter((x) => x[1] === 'true').map((x) => x[0]); fours &&= q.four === (picked[0] === 'Individual' ? 4 : 0); seq.push([k, picked, q.corner.filter((x) => x[3]).map((x) => x[0]), q.corner.filter((x) => x[2] === '0').map((x) => x[0]), q.corner.some((x) => x[3]) ? null : q.where, q.panel, corner(q.area) === corner(t0.area)]); }
  add('Corner Text: ArrowLeft and ArrowRight pick Uniform or Individual, Up and Down do nothing, Tab leaves', u.where === 'Uniform' && want.length >= 2 && keys.length >= 12 && fourOk && fours && want.every((w) => JSON.stringify(w) === JSON.stringify(seq.slice(0, w.length))), JSON.stringify([u.where, fourOk, fours, seq, want]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// With the focus on a Text block panel's custom Thickness choice, by an arrow or by a real press, the oracle keeps the size it left
// checked, while the custom choice has the focus and tabindex 0 and its range shows that size's value; a press on S, M or L picks it
// and leaves the focus on it (CAP-T12THICKPICK.json, K1 and K2; task-f1432f85169c50b6). A new Text, a real press on Edit, Solid by a
// press in the panel, the focus put on S; then ArrowLeft, ArrowLeft, ArrowRight, a real press on M, a real press on the custom
// choice, ArrowRight and Tab: per step the checked, focused and tabindex 0 choices, the range's value, where the focus is when it is
// off the choices, and the block's top-left grid lines.
{
  const HK = Object.values(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12THICKPICK.json', import.meta.url))).runs);
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), r = [...p.querySelectorAll('[role=radio][data-dset="strokeSize"]')]; const rg = p.querySelector('input[type=range][data-design="strokePx"]'); const b = fe.model.sections[1].blocks.at(-1); return JSON.stringify({ panel: !p.hidden && p.contains(a), th: r.map((x) => [x.dataset.v, x.getAttribute('aria-checked'), x.getAttribute('tabindex') ?? '0', x === a]), range: rg ? [rg.value] : [], where: !a ? null : a.matches('[data-stack-field="corner"]') ? 'Corner field' : (a.getAttribute('aria-label') || (a.textContent || '').trim()).slice(0, 40), area: b?.layout.desktop.area.join('/') ?? null }); })()`);
  const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
  evalJs(S, `(async () => { const p = document.getElementById('block-panel'); p.querySelector('[data-dset="stroke"][data-v="solid"]').click(); await new Promise((r) => setTimeout(r, 400)); p.querySelector('[data-dset="strokeSize"][data-v="S"]').focus(); return 'true'; })()`);
  await pause(300);
  const t0 = now();
  const lab = (r) => (r[0] === 'on' ? 'custom' : r[0]);
  const corner = (area) => (area || '').split('/').slice(0, 2).join('/');
  const gcorner = (q) => JSON.stringify(q.blocks.map((b) => b[0].split('|').map((g) => corner(g.replace('grid-area:', '').trim()))));
  const want = HK.map((run) => { const i = run.steps.findIndex(([n]) => n === 'Tab to thickness 2'); const c0 = gcorner(run.steps[i][1]); return run.steps.slice(i + 1).map(([n, q]) => [n, q.thickness.filter((x) => x[1] === 'true').map(lab), q.thickness.filter((x) => x[3]).map(lab), q.thickness.filter((x) => x[2] === '0').map(lab), q.range, q.thickness.some((x) => x[3]) ? null : q.focus[12] === 'Corner' && q.focus[8] === 'text' ? 'Corner field' : `?${q.focus[3] || q.focus[2]}`, q.focus[7], gcorner(q) === c0]); });
  const seq = [];
  for (const k of want[0].map((x) => x[0])) {
    if (k.startsWith('pressed ')) {
      const v = k.slice(8), r = evalJs(S, `(() => { const e = document.querySelector('#block-panel [data-dset="strokeSize"][data-v="${v}"]'); if (!e) return JSON.stringify(null); const q = e.getBoundingClientRect(); return JSON.stringify([q.left + q.width / 2, q.top + q.height / 2]); })()`);
      if (r) { mouse(S, 'move', r[0], r[1]); await pause(150); mouse(S, 'down', r[0], r[1], { buttons: 1 }); await pause(40); mouse(S, 'up', r[0], r[1]); }
      await pause(500);
    } else { browser(S, 'press', k); await pause(800); }
    const q = now();
    seq.push([k, q.th.filter((x) => x[1] === 'true').map((x) => x[0]), q.th.filter((x) => x[3]).map((x) => x[0]), q.th.filter((x) => x[2] === '0').map((x) => x[0]), q.range, q.th.some((x) => x[3]) ? null : q.where, q.panel, corner(q.area) === corner(t0.area)]);
  }
  add('Thickness Text: on the custom choice, by an arrow or a press, the size it left stays checked', JSON.stringify(t0.th.filter((x) => x[3]).map((x) => x[0])) === '["S"]' && want.length >= 2 && want.every((w) => JSON.stringify(w) === JSON.stringify(seq)), JSON.stringify([seq, want]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// A loaded Text block that stores a strokePx but no strokeSize (a saved page can hold one; the panel does not make it) keeps the
// stored value when custom Thickness is picked: the range shows it, the border draws it, and custom is checked (no size is left).
// One that stores strokeSize S next to an older strokePx shows custom at S's own and stores nothing (CAP-T12THICKUNDO.json). Not on the oracle: a
// saved page keeps what it stored (task-9d1cce7d9f69dc8e).
{
  const pick = (design) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); fe.select(null); const n = JSON.parse(JSON.stringify(fe.model)); const x = n.sections[1].blocks.at(-1); x.design = ${JSON.stringify(design)}; delete x.designMobile; fe.load(n); await sleep(350); const id = x.id, p = document.getElementById('block-panel'), fr = document.getElementById('site-frame'); fe.select(s.id, id); await sleep(200); if (p.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(250); p.querySelector('[data-btab="Design"]')?.click(); await sleep(200); const looks = () => { const r = [...p.querySelectorAll('[role=radio][data-dset="strokeSize"]')], rg = p.querySelector('input[type=range][data-design="strokePx"]'), tx = p.querySelector('input[type=text][data-design="strokePx"]'), m = fe.model.sections[1].blocks.find((o) => o.id === id), sq = fr.contentDocument.querySelector('.fe-block-' + id + ' .sqs-block'); return { checked: r.filter((e) => e.getAttribute('aria-checked') === 'true').map((e) => e.dataset.v), range: rg ? [rg.value, tx?.value ?? null] : [], model: [m.design?.strokeSize ?? null, m.design?.strokePx ?? null], border: sq ? fr.contentWindow.getComputedStyle(sq).borderTopWidth : null }; }; const before = looks(); p.querySelector('[data-dset="strokeSize"][data-v="custom"]').click(); await sleep(400); const after = looks(); document.activeElement?.blur?.(); fe.select(null); await sleep(200); return JSON.stringify({ before, after }); })()`);
  const kept = pick({ stroke: 'solid', strokePx: 9 }), fromS = pick({ stroke: 'solid', strokeSize: 'S', strokePx: 9 });
  const want = { before: { checked: ['S'], range: [], model: [null, 9], border: '2px' }, after: { checked: ['custom'], range: ['9', '9px'], model: ['custom', 9], border: '9px' } };
  const wantS = { before: { checked: ['S'], range: [], model: ['S', 9], border: '2px' }, after: { checked: ['S'], range: ['2', '2px'], model: ['S', 9], border: '2px' } };
  add('Thickness Text: a loaded strokePx with no strokeSize starts custom at the stored value', JSON.stringify(kept) === JSON.stringify(want) && JSON.stringify(fromS) === JSON.stringify(wantS), JSON.stringify([kept, fromS]));
}
// The same kept rule on a Shape (default M: its svg draws 6 until custom is picked), and on a loaded Text reached after an earlier
// custom pick and two Undos (M, custom from M: nothing stored, Undo takes M back with custom on at S's 2, the second has nothing
// to undo, then custom): the stored value is kept and custom is checked, not the M an older custom started from. Not on the
// oracle: a saved page keeps what it stored (task-69c3558be3a479b2).
{
  const run = (type, design, steps) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, ${JSON.stringify(type)}, true); await sleep(400); fe.select(null); const n = JSON.parse(JSON.stringify(fe.model)); const x = n.sections[1].blocks.at(-1); x.design = ${JSON.stringify(design)}; delete x.designMobile; fe.load(n); await sleep(350); const id = x.id, p = document.getElementById('block-panel'), fr = document.getElementById('site-frame'); const open = async () => { if (p.hidden || p.dataset.bid !== id) { fe.select(s.id, id); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(250); } if (!p.querySelector('[data-btab="Design"].is-on')) { p.querySelector('[data-btab="Design"]')?.click(); await sleep(200); } }; fe.select(s.id, id); await sleep(200); await open(); const looks = () => { const r = [...p.querySelectorAll('[role=radio][data-dset="strokeSize"]')], rg = p.querySelector('input[type=range][data-design="strokePx"]'), tx = p.querySelector('input[type=text][data-design="strokePx"]'), m = fe.model.sections[1].blocks.find((o) => o.id === id), el = fr.contentDocument.querySelector('.fe-block-' + id + ' .sqs-block'), ink = el?.querySelector('.sqs-shape-block-container-system_desktop [stroke-width]'); return { checked: r.filter((e) => e.getAttribute('aria-checked') === 'true').map((e) => e.dataset.v), range: rg ? [rg.value, tx?.value ?? null] : [], model: [m.design?.strokeSize ?? null, m.design?.strokePx ?? null], border: ${JSON.stringify(type)} === 'Shape' ? ink?.getAttribute('stroke-width') ?? null : el ? fr.contentWindow.getComputedStyle(el).borderTopWidth : null }; }; const out = [looks()]; for (const st of ${JSON.stringify(steps)}) { if (st === 'undo') { fe.undo(); await sleep(350); } else { await open(); p.querySelector('[data-dset="strokeSize"][data-v="' + st + '"]').click(); await sleep(400); } await open(); out.push(looks()); } document.activeElement?.blur?.(); fe.select(null); await sleep(200); return JSON.stringify(out); })()`);
  const shape = run('Shape', { stroke: 'solid', strokePx: 9 }, ['custom']);
  const wantShape = [{ checked: ['M'], range: [], model: [null, 9], border: '6' }, { checked: ['custom'], range: ['9', '9px'], model: ['custom', 9], border: '9' }];
  add('Thickness Shape: a loaded strokePx with no strokeSize starts custom at the stored value', JSON.stringify(shape) === JSON.stringify(wantShape), JSON.stringify(shape));
  const back = run('Text', { stroke: 'solid', strokePx: 9 }, ['M', 'custom', 'undo', 'undo', 'custom']);
  const wantBack = [{ checked: ['S'], range: [], model: [null, 9], border: '2px' }, { checked: ['M'], range: [], model: ['M', 9], border: '6px' }, { checked: ['M'], range: ['6', '6px'], model: ['M', 9], border: '6px' }, { checked: ['custom'], range: ['2', '2px'], model: [null, 9], border: '2px' }, { checked: ['custom'], range: ['2', '2px'], model: [null, 9], border: '2px' }, { checked: ['custom'], range: ['9', '9px'], model: ['custom', 9], border: '9px' }];
  add('Thickness Text: custom on a loaded strokePx after M, custom, Undo and Undo keeps the stored value, custom checked', JSON.stringify(back) === JSON.stringify(wantBack), JSON.stringify(back));
}
// Custom Thickness from S, M or L is the panel's alone, as on the oracle (CAP-T12THICKUNDO.json, three sessions, each phase read
// alike two or three times; task-88eede2f059e119c): no undo step, nothing stored; Cmd+Z and Cmd+Shift+Z keep it on, checked at the
// width they give back; S, M or L, a Cmd+Z that takes the stroke away, or the panel opened again (desktop or phone) end it. Per
// phase a new Text, Edit, Design, Solid by a press, then the oracle's steps: real presses on the choices, Cmd+Z and Cmd+Shift+Z
// as real keys, Escape (the panel closed), the panel opened again, the phone view. Per step: the checked and the tabindex 0
// choices, the range's value, Redo on, the panel open. G's two range keys go in one cdp call 300 ms apart, each read at its
// keyup: on the oracle keys under a second apart are one undo step (CAP-T12THICKJOIN.json: 0.30 and 0.95 s join, 1.1 s not).
{
  const TU = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12THICKUNDO.json', import.meta.url))).runs;
  // READ(f): the state as an expression, with the focus on the range too when f.
  const READ = (f) => `(() => { const p = document.getElementById('block-panel'), r = p.hidden ? [] : [...p.querySelectorAll('[role=radio][data-dset="strokeSize"]')], rg = p.hidden ? null : p.querySelector('input[type=range][data-design="strokePx"]'); return [r.filter((e) => e.getAttribute('aria-checked') === 'true').map((e) => e.dataset.v), r.filter((e) => e.getAttribute('tabindex') === '0').map((e) => e.dataset.v), rg ? rg.value : null, !document.getElementById('redo').disabled, !p.hidden${f ? ', !!rg && document.activeElement === rg' : ''}]; })()`;
  const now = (f = false) => evalJs(S, `JSON.stringify(${READ(f)})`);
  // Keys in one cdp call, gapMs apart; the state read at each ArrowRight's keyup, when its change has landed.
  const keyRun = (keys, gapMs, f = false) => {
    evalJs(S, `(() => { window.__tuReads = []; const k = (e) => { if (e.key === 'ArrowRight') window.__tuReads.push(${READ(f)}); }; document.addEventListener('keyup', k, true); window.__tuOff = () => document.removeEventListener('keyup', k, true); return 'true'; })()`);
    cdp(S, { op: 'presses', keys, gapMs });
    return evalJs(S, `(() => { window.__tuOff(); return JSON.stringify(window.__tuReads); })()`);
  };
  const open = () => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)), p = document.getElementById('block-panel'); fe.select(window.__tu.sid, window.__tu.id); await sleep(250); if (p.hidden) document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300); if (!p.hidden && !p.querySelector('[data-btab="Design"].is-on')) { p.querySelector('[data-btab="Design"]')?.click(); await sleep(250); } return 'true'; })()`);
  const close = async () => { browser(S, 'press', 'Escape'); await pause(600); evalJs(S, `(async () => { if (!document.getElementById('block-panel').hidden) { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); } return 'true'; })()`); };
  const view = (v) => evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); fe.setBp(${JSON.stringify(v)}); await new Promise((r) => setTimeout(r, 600)); return 'true'; })()`);
  const press = async (v) => { const r = evalJs(S, `(() => { const e = document.querySelector('#block-panel [data-dset="strokeSize"][data-v="${v}"]'); if (!e) return JSON.stringify(null); const q = e.getBoundingClientRect(); return JSON.stringify([q.left + q.width / 2, q.top + q.height / 2]); })()`); if (r) { mouse(S, 'move', r[0], r[1]); await pause(150); mouse(S, 'down', r[0], r[1], { buttons: 1 }); await pause(40); mouse(S, 'up', r[0], r[1]); } await pause(500); };
  const range = () => evalJs(S, `(() => { const e = document.querySelector('#block-panel input[type=range][data-design="strokePx"]'); e?.focus(); return JSON.stringify(!!e); })()`);
  const act = async (n) => {
    if (n.startsWith('pressed ')) await press(n.slice(8));
    else if (n === 'Cmd+Z' || n === 'Cmd+Shift+Z') { browser(S, 'press', n === 'Cmd+Z' ? 'Meta+z' : 'Meta+Shift+z'); await pause(1200); }
    else if (n.startsWith('cleanup Escape')) await close();
    else if (n === 'opened again' || n === 'opened a third time') await open();
    else if (n === 'phone opened') { await view('mobile'); await open(); }
    else if (n === 'desktop opened again') { await view('desktop'); await open(); }
    else if (n === 'Tab') range();
  };
  const PH = [
    ['A undo', 'Thickness Text: custom from L, Cmd+Z and Cmd+Shift+Z keep custom checked at the width they give back'],
    ['B undo M', 'Thickness Text: L, custom, M, Cmd+Z checks L; custom from M, then Cmd+Z twice keeps custom checked'],
    ['C reopen', 'Thickness Text: custom from L stores nothing, the panel opened again checks L'],
    ['D phone', 'Thickness Text: custom from L, the phone view and the desktop opened again check L'],
    ['E undo steps', 'Thickness Text: custom from L is no undo step: Cmd+Z takes L back, then Solid, then the block'],
    ['F custom from S', 'Thickness Text: custom from S, Cmd+Z takes the stroke away, Cmd+Shift+Z checks S'],
    ['G range', 'Thickness Text: custom from L, the range moved checks custom, the panel opened again too'],
  ];
  const fresh = async () => {
    evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); fe.setBp('desktop'); await sleep(400); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); window.__tu = { sid: s.id, id: b.id }; fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); return 'true'; })()`);
    await open();
    evalJs(S, `(async () => { const p = document.getElementById('block-panel'); p.querySelector('[data-dset="stroke"][data-v="solid"]').click(); await new Promise((r) => setTimeout(r, 400)); p.querySelector('[data-dset="strokeSize"][data-v="S"]')?.focus(); return 'true'; })()`);
    await pause(300);
  };
  for (const [P, title] of PH) {
    const runs = Object.entries(TU).filter(([k]) => k.endsWith(` ${P}`)).map(([, v]) => v);
    await fresh();
    const got = [], steps = runs[0] || [];
    for (let i = 0; i < steps.length; i++) {
      const n = steps[i][0];
      if (n === 'ArrowRight') { range(); for (const st of keyRun(['ArrowRight', 'ArrowRight'], 300)) got.push([n, ...st]); i++; await pause(800); continue; }
      await act(n); got.push([n, ...now()]);
    }
    add(title, runs.length >= 2 && runs.every((w) => JSON.stringify(w) === JSON.stringify(got)), JSON.stringify([got, runs[0]]));
    await close();
  }
  // Arrow keys on the Thickness range: under a second apart one undo step, as on the oracle (CAP-T12THICKJOIN.json, a Text,
  // sessions O1 to O3, each phase below read alike in two). Per phase as above, L, custom, the range focused, then the keys in
  // one cdp call (H 300 ms apart: the oracle's H was 0.95 s and its L 0.30 s, both one step; I 3 s apart; P ArrowRight,
  // Shift+Tab, Tab, ArrowRight 150 ms apart, read once after), then Cmd+Z and Cmd+Shift+Z as real keys. Each read has the
  // focus on the range too.
  const TJ = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12THICKJOIN.json', import.meta.url))).runs;
  const JP = [
    ['H two keys', ['ArrowRight', 'ArrowRight'], 300, 'Thickness Text: two range keys 0.3 s apart are one undo step, the range keeps the focus through Cmd+Z and Cmd+Shift+Z'],
    ['I gap 3 s', ['ArrowRight', 'ArrowRight'], 3000, 'Thickness Text: two range keys 3 s apart are an undo step each'],
    ['P quick focus out and back', ['ArrowRight', 'Shift+Tab', 'Tab', 'ArrowRight'], 150, 'Thickness Text: Shift+Tab and Tab between two quick range keys leave them one undo step'],
  ];
  for (const [P, keys, gap, title] of JP) {
    const runs = Object.entries(TJ).filter(([k]) => k.endsWith(` ${P}`)).map(([, v]) => v);
    await fresh();
    const got = [], steps = runs[0] || [];
    for (let i = 0; i < steps.length; i++) {
      const n = steps[i][0];
      if (n === 'Tab') { range(); got.push([n, ...now(true)]); continue; }
      if (n.startsWith('Right') || n === 'ArrowRight') { const rs = keyRun(keys, gap, true), one = !n.startsWith('Right') && steps[i + 1]?.[0] === 'ArrowRight'; for (const st of one ? rs : rs.slice(-1)) got.push([one ? 'ArrowRight' : n, ...st]); if (one) i++; await pause(800); continue; }
      await act(n); got.push([n, ...now(true)]);
    }
    add(title, runs.length >= 2 && runs.every((w) => JSON.stringify(w) === JSON.stringify(got)), JSON.stringify([got, runs[0]]));
    await close();
  }
  // Another step between two quick range keys ends the run even when it leaves the very text the run started from (ours,
  // task-9b8b54cb400650b5; not read on the oracle). A custom 5 stored, the range focused, ArrowRight (6); at its keyup 5 and
  // then 7 typed into the Thickness field (each a step: the first leaves the text from before the key), the range focused
  // again; ArrowRight 300 ms after the first (8); then Cmd+Z twice as real keys. Four steps: Cmd+Z gives 7, then 5. A join
  // that knows the run's step by its text alone takes the 7 with it (three steps: 5, then 6). The row also reads that the
  // first typed value left the text from before the key.
  await fresh();
  evalJs(S, `(async () => { const n = JSON.parse(JSON.stringify(fe.model)); n.sections[1].blocks.find((o) => o.id === window.__tu.id).design = { stroke: 'solid', strokeSize: 'custom', strokePx: 5 }; fe.load(n); await new Promise((r) => setTimeout(r, 400)); return 'true'; })()`);
  await open(); range(); await pause(300);
  evalJs(S, `(() => { const p = document.getElementById('block-panel'), m0 = JSON.stringify(fe.model), rg = () => p.querySelector('input[type=range][data-design="strokePx"]'); let n = 0; window.__tjReads = []; const typed = (v) => { const f = p.querySelector('input[type=text][data-design="strokePx"]'); f.value = v; f.dispatchEvent(new Event('change', { bubbles: true })); }; const k = (e) => { if (e.key !== 'ArrowRight') return; window.__tjReads.push(rg()?.value ?? null); if (n++) return; typed('5px'); window.__tjReads.push(JSON.stringify(fe.model) === m0); typed('7px'); window.__tjReads.push(rg()?.value ?? null); rg()?.focus(); }; document.addEventListener('keyup', k, true); window.__tjOff = () => document.removeEventListener('keyup', k, true); return 'true'; })()`);
  cdp(S, { op: 'presses', keys: ['ArrowRight', 'ArrowRight'], gapMs: 300 });
  const twin = evalJs(S, `(() => { window.__tjOff(); return JSON.stringify([...window.__tjReads, fe.undoDepth]); })()`);
  await pause(800);
  for (let i = 0; i < 2; i++) { browser(S, 'press', 'Meta+z'); await pause(1200); twin.push(now(true)[2]); }
  add('Thickness Text: a step that leaves the run\'s first text between two quick range keys keeps them two undo steps', JSON.stringify(twin) === JSON.stringify(['6', true, '7', '8', 4, '7', '5']), JSON.stringify(twin));
  await close();
  await view('desktop');
}
// A Video block panel's Corner row in the Tab order (CAP-T12VIDEOCORNER.json, sessions 1 and 2; task-7085544d67333449). From the
// Design tab Tab goes to Add fill, the Stroke choice (No Stroke), the Corner field, the Uniform/Individual choice (one stop), then
// More actions; Shift+Tab back the same way. With the corner at 20 a Reset button sits between the field and the choice; Tab
// straight after typing 20 goes from the field to the choice. A new Video, a real press on Edit, the Design tab by a script click
// with the focus put on it (the oracle's real press on the tab leaves the focus there), then real keys; 20 typed over the field's
// text (Input.insertText), as on the oracle. Per step where the focus is, the choice's tabindexes, and the focus in the panel.
{
  const VC = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12VIDEOCORNER.json', import.meta.url))).runs;
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), r = [...p.querySelectorAll('[role=radio][data-stack^="corners:"]')]; const where = !a || a === document.body ? 'body' : a.getAttribute('role') === 'tab' ? 'tab ' + a.textContent.trim() : a.matches('[data-stack-field="corner"]') ? 'Corner field ' + a.value : a.matches('[data-stack^="corners:"]') ? (a.dataset.stack === 'corners:1' ? 'Individual' : 'Uniform') : a.matches('[data-stack="cornerreset"]') ? 'Reset' : a.getAttribute('aria-label') || '?' + (a.textContent || '').trim().slice(0, 30); return JSON.stringify({ panel: !p.hidden && p.contains(a), where, ti: r.map((x) => x.getAttribute('tabindex')).join() }); })()`);
  const where = (q) => { const f = q.focus; if (f[1] === 'tab') return `tab ${f[2]}`; if (f[0] === 'INPUT' && f[8] === 'text' && f[12] === 'Corner') return `Corner field ${f[10]}`; if (/corner radii/.test(f[3] || '')) return f[3].split(' ')[0]; if (f[3] === 'Reset to default value') return 'Reset'; return f[3] || `?${f[2]}`; };
  const wantOf = (run) => run.steps.map(([n, q]) => [n, where(q), q.corner.map((x) => x[2]).join(), q.focus[7]]);
  const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Video', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
  const toDesign = () => evalJs(S, `(async () => { const p = document.getElementById('block-panel'); p.querySelector('[data-btab="Design"]').click(); await new Promise((r) => setTimeout(r, 400)); p.querySelector('[data-btab="Design"]').focus(); return 'true'; })()`);
  toDesign(); await pause(300);
  const step = async (name, k, wait = 450) => { if (k) browser(S, 'press', k); await pause(wait); const q = now(); return [name, q.where, q.ti, q.panel]; };
  const zero = [await step('Design pressed')];
  for (const [n] of VC['S1 corner 0'].steps.slice(1)) zero.push(await step(n, n.startsWith('Shift+Tab') ? 'Shift+Tab' : 'Tab'));
  const want0 = ['S1 corner 0', 'S2 corner 0'].map((k) => wantOf(VC[k]));
  add('Corner Video, 0: Tab and Shift+Tab through the Corner row', want0.every((w) => JSON.stringify(w) === JSON.stringify(zero)), JSON.stringify([zero, want0[0]]));
  // Corner 20, on the same block: the focus is back on the Design tab.
  const twenty = [await step('Design pressed')];
  for (const [n] of VC['S1 corner 20'].steps.slice(1)) {
    if (n === 'typed 20') { browser(S, 'fill', '#block-panel input[data-stack-field="corner"]', '20'); twenty.push(await step(n, null, 300)); continue; }
    twenty.push(await step(n, n.startsWith('Shift+Tab') ? 'Shift+Tab' : 'Tab', n === 'Tab after 20' ? 900 : 450));
  }
  const want20 = ['S1 corner 20', 'S2 corner 20'].map((k) => wantOf(VC[k]));
  add('Corner Video, 20: the Reset button between the field and the choice', want20.every((w) => JSON.stringify(w) === JSON.stringify(twenty)), JSON.stringify([twenty, want20[0]]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Space and Enter on a Text block panel's Background switch (CAP-T12BGKEYS.json; task-ca1a05e6bffb4f3d). The first Space or Enter
// after Edit opened the panel does nothing; then each Space turns the switch over and Enter never does; the focus stays on it.
// Each oracle run's keys on a new Text: a real press on Edit, the focus put on the switch (a script focus is no key), then real
// keys. G (Space, Enter, Space, Space, Enter, Enter) in sessions 1 to 4; Enter first: H (session 2) and Q (session 4). Per step:
// the focus on the switch, the switch on, the focus in the panel.
{
  const BG = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12BGKEYS.json', import.meta.url))).runs;
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), on = !!a?.matches?.('input[data-design="background"]'); return JSON.stringify([on, on ? a.checked : null, !p.hidden && p.contains(a)]); })()`);
  const wantOf = (run) => run.steps.map(([n, q]) => { const on = q.focus[3] === 'Background' && q.focus[8] === 'checkbox'; return [n, on, on ? q.focus[11] : null, q.focus[7]]; });
  const play = async (keys) => {
    const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
    evalJs(S, `(() => { document.querySelector('#block-panel input[data-design="background"]').focus(); return 'true'; })()`);
    await pause(250);
    const seq = [['arrived', ...now()]];
    for (const k of keys) { browser(S, 'press', k); await pause(900); seq.push([k, ...now()]); }
    browser(S, 'press', 'Escape'); await pause(400);
    evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
    return seq;
  };
  // A page error while the keys play fails a row: a Space that turned the switch over threw in caretAtEnd (setSelectionRange
  // on a checkbox; task-fc7fb33adb392ea3).
  evalJs(S, `(() => { window.__bgErrs = []; if (!window.__bgErrOn) { window.__bgErrOn = true; addEventListener('error', (e) => window.__bgErrs.push(String(e.message))); } return 'true'; })()`);
  const runs = (re) => Object.entries(BG).filter(([k]) => re.test(k)).map(([, run]) => wantOf(run));
  const G = runs(/ G$/), E = runs(/ [HQ]$/), longest = (w) => w.reduce((a, x) => (x.length > a.length ? x : a), []);
  // The Enter-first runs play first, so G only passes if Edit gives the next panel its first press back.
  const e = [];
  for (const w of E) e.push(await play(w.slice(1).map((x) => x[0])));
  const g = await play(longest(G).slice(1).map((x) => x[0]));
  add('Background Text: the first Space does nothing, then Space turns it over, Enter never', G.length >= 4 && G.every((w) => JSON.stringify(w) === JSON.stringify(g.slice(0, w.length))), JSON.stringify([g, longest(G)]));
  add('Background Text: Enter first uses up the first press, then Space turns it on', E.length >= 2 && E.every((w, i) => JSON.stringify(w) === JSON.stringify(e[i])), JSON.stringify([e, E]));
  const errs = evalJs(S, `(() => JSON.stringify(window.__bgErrs ?? null))()`);
  add('Background Text: Space and Enter on the switch raise no page error', Array.isArray(errs) && errs.length === 0, JSON.stringify(errs));
}
// Tab and Shift+Tab straight after typing in a Video's Corner field (CAP-T12CORNERTAB.json; task-93ce55f27a40484d). With a fill
// and a solid stroke on, Shift+Tab after 20 goes to the stroke's Color swatch (not the fill's) and Tab to the choice. With 0
// typed over 20, Tab goes to the Corner row's Reset, hidden now (tabindex -1), and on to the choice; Shift+Tab to No Stroke.
// Each run on a new Video, a real press on Edit, the Design tab by a script click with the focus put on it; F and T turn the
// fill and the solid stroke on by script clicks and put the focus on Solid Stroke (the oracle's set-up keys are not compared).
// Typing as in #905's rows. Per step: where the focus is, the choice's tabindexes, and the focus in the panel.
{
  const CT = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12CORNERTAB.json', import.meta.url))).runs;
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), r = [...p.querySelectorAll('[role=radio][data-stack^="corners:"]')]; const where = !a || a === document.body ? 'body' : a.getAttribute('role') === 'tab' ? 'tab ' + a.textContent.trim() : a.matches('[data-stack-field="corner"]') ? 'Corner field ' + a.value : a.matches('input[type="text"][data-design="strokePx"]') ? 'Thickness field ' + a.value : a.matches('[data-stack^="corners:"]') ? (a.dataset.stack === 'corners:1' ? 'Individual' : 'Uniform') : a.matches('.st-corner-reset') ? (a.tabIndex < 0 ? 'hidden Reset' : 'Reset') : a.matches('[data-shape-act="strokeColor"]') ? 'stroke Color' : a.matches('[data-shape-act="bgColor"]') ? 'fill Color' : a.getAttribute('aria-label') || '?' + (a.textContent || '').trim().slice(0, 30); const rb = p.querySelector('.st-row-corner [aria-label="Reset to default value"]'); return JSON.stringify({ panel: !p.hidden && p.contains(a), where, ti: r.map((x) => x.getAttribute('tabindex')).join(), rs: rb ? [rb.getAttribute('tabindex'), getComputedStyle(rb).opacity, rb.getAttribute('aria-hidden')] : null }); })()`);
  const where = (q) => { const f = q.focus; if (f[0] === 'BODY') return 'body'; if (f[1] === 'tab') return `tab ${f[2]}`; if (f[0] === 'INPUT' && f[8] === 'text' && ['Corner', 'Thickness'].includes(f[12])) return `${f[12]} field ${f[10]}`; if (/corner radii/.test(f[3] || '')) return f[3].split(' ')[0]; if (f[3] === 'Reset to default value') return f[6] === '-1' ? 'hidden Reset' : 'Reset'; if (f[3] === 'Color' && f[12] === 'Color' && !f[2]) return 'stroke Color'; if (f[2] === 'Color' && !f[3]) return 'fill Color'; return f[3] || `?${f[2]}`; };
  const from = { F: 'ArrowRight on Stroke', T: 'ArrowRight on Stroke' };
  const wantOf = (k, run) => { const i = from[k] ? run.steps.findIndex(([n]) => n === from[k]) : 0; return run.steps.slice(i).map(([n, q]) => [n, where(q), q.corner.map((x) => x[2]).join(), q.focus[7]]); };
  // A window switch as the page sees one, sent into the page as the oracle's read sent it (CAP-T12CORNERRESET.json W).
  const AWAY = `(() => { const a = document.activeElement; a.dispatchEvent(new FocusEvent('blur', { relatedTarget: null })); a.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null })); window.dispatchEvent(new FocusEvent('blur')); return 'true'; })()`;
  const BACK = `(() => { window.dispatchEvent(new FocusEvent('focus')); const a = document.activeElement; if (a && a !== document.body) { a.dispatchEvent(new FocusEvent('focus', { relatedTarget: null })); a.dispatchEvent(new FocusEvent('focusin', { bubbles: true, relatedTarget: null })); } return 'true'; })()`;
  const play = async (k, names, rsFrom = null) => {
    const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Video', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
    evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const p = document.getElementById('block-panel'); p.querySelector('[data-btab="Design"]').click(); await sleep(400); ${from[k] ? `p.querySelector('[aria-label="Add fill"]').click(); await sleep(400); p.querySelector('[aria-label="Solid Stroke"]').click(); await sleep(400); p.querySelector('[aria-label="Solid Stroke"]').focus();` : `p.querySelector('[data-btab="Design"]').focus();`} return 'true'; })()`);
    await pause(300);
    const seq = [];
    for (const n of names) {
      const typed = /^typed (\d+)$/.exec(n);
      if (typed) browser(S, 'fill', '#block-panel input[data-stack-field="corner"]', typed[1]);
      else if (/^(Tab|Tour)/.test(n)) browser(S, 'press', 'Tab');
      else if (/^(Shift\+Tab|Back)/.test(n)) browser(S, 'press', 'Shift+Tab');
      else if (n === 'Enter') browser(S, 'press', 'Enter');
      else if (n === 'window left' || n === 'window back') evalJs(S, n === 'window left' ? AWAY : BACK);
      await pause(typed ? 300 : n === 'wait 1.5 s' || n.startsWith('window ') ? 1500 : n === 'Enter' ? 1200 : / after /.test(n) ? 900 : 450);
      const q = now(); seq.push(rsFrom ? [n, q.where, q.ti, q.panel, names.indexOf(n) >= names.indexOf(rsFrom) ? q.rs : null] : [n, q.where, q.ti, q.panel]);
    }
    browser(S, 'press', 'Escape'); await pause(400);
    evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
    return seq;
  };
  const rows = { F: 'fill and stroke: Shift+Tab after typing goes to the stroke Color', T: 'fill and stroke: Tab after typing goes to the choice', Z: '0 over 20: Tab goes to the hidden Reset, then the choice', Y: '0 over 20: Shift+Tab after typing goes to No Stroke' };
  for (const [k, row] of Object.entries(rows)) {
    const runs = Object.entries(CT).filter(([n]) => n.endsWith(` ${k}`) || (k === 'Z' && n.endsWith(' R'))).map(([n, run]) => [n, wantOf(n.endsWith(' R') ? 'R' : k, run)]);
    const got = {};
    for (const [n, w] of runs) got[n] = await play(n.endsWith(' R') ? 'R' : k, w.map((x) => x[0]));
    add(`Corner Video, ${row}`, runs.length >= 2 && runs.every(([n, w]) => JSON.stringify(w) === JSON.stringify(got[n])), JSON.stringify(runs.map(([n, w]) => [n, got[n], w])));
  }
  // With the focus on the hidden Reset (0 over 20, Tab): a window switch away and back leaves it there, and Enter puts the focus
  // in the Corner field (CAP-T12CORNERRESET.json, W and E in sessions C2 and C3; task-e44a888c8781c7a7). From that Tab on, each
  // step also holds the Reset: in the form, tabindex -1, opacity 0, aria-hidden, after the focus has left it too.
  const CR = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12CORNERRESET.json', import.meta.url))).runs;
  const rowsR = { W: '0 over 20: a window switch away and back leaves the focus on the hidden Reset, which stays in the form', E: '0 over 20: Enter on the hidden Reset puts the focus in the Corner field; the Reset stays hidden' };
  for (const [k, row] of Object.entries(rowsR)) {
    const runs = Object.entries(CR).filter(([n]) => n.endsWith(` ${k}`)).map(([n, run]) => [n, run.steps.map(([s, q]) => [s, where(q), q.corner.map((x) => x[2]).join(), q.focus[7], q.reset ? [q.reset[4], q.reset[5], q.reset[11]] : null])]);
    const got = {};
    for (const [n, w] of runs) got[n] = await play('R', w.map((x) => x[0]), 'Tab after 0');
    add(`Corner Video, ${row}`, runs.length >= 2 && runs.every(([n, w]) => JSON.stringify(w) === JSON.stringify(got[n])), JSON.stringify(runs.map(([n, w]) => [n, got[n], w])));
  }
}
// The rows above a Text panel's Blend Mode toggle (CAP-T12TEXTROWS.json, runs L1b, L2, L3, L4; task-f4afca0f85829df7): under the
// panel's top, the tab bar 0 to 55, Background 55 to 101, Stroke 101 to 146, Blend Mode 145 to 191 (1 over the Stroke line),
// Blur from 190. A new Text, a real press on Edit, nothing picked. Per row its top and its height to the foot of its line.
{
  const TR = Object.values(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12TEXTROWS.json', import.meta.url))).runs).map((run) => run.rows);
  const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
  const got = evalJs(S, `(() => { const p = document.getElementById('block-panel'), P = p.getBoundingClientRect().top, row = (x) => x?.closest('.sp-row'); const box = (n, e, foot = true) => { if (!e) return [n, null, null]; const q = e.getBoundingClientRect(), cs = getComputedStyle(e); return [n, Math.round((q.top - P) * 100) / 100, foot ? Math.round(q.height * 100) / 100 : null, cs.borderBottomWidth, cs.marginTop]; }; return JSON.stringify(p.hidden || p.querySelector('.sp-tab.is-on')?.dataset.btab !== 'Design' ? null : [box('tabs', p.querySelector('.sp-tabs')), box('Background', row(p.querySelector('input[data-design="background"]'))), box('Stroke', row(p.querySelector('[data-dset="stroke"]'))), box('Blend Mode', p.querySelector('[data-blend-toggle]')), box('Blur', row(p.querySelector('input[data-design="blur"]')), false)]); })()`);
  const ok = Array.isArray(got) && TR.length >= 4 && TR.every((w) => w.length === 5 && w.every(([n, t, h], i) => got[i][0] === n && got[i][1] !== null && Math.abs(got[i][1] - t) <= 0.3 && (h === null ? got[i][2] === null : Math.abs(got[i][2] - h) <= 0.3)));
  add('Text panel: the rows above Blend Mode at the oracle\'s tops and heights', ok, JSON.stringify([got, TR[0]]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// The same panel with the Background switch on and a Solid stroke (CAP-T12TEXTBGROWS.json, runs T1 and T2 alike;
// task-c8d1f02bd1855d25): under the panel's top, the tab bar, Background, Background Color, Stroke, Stroke Color and Thickness
// rows to their lines' feet, Corner's field and choice, the line under Corner, the PADDING label and its choice's box, Blend Mode,
// and Blur to the foot of the line over Transforms. A new Text, a real press on Edit, the switch and Solid by presses in the panel.
// The same with Background on alone, a Solid stroke alone, and both with Individual corner radii, whose first field is read too
// (CAP-T12TEXTLOOKROWS.json U, V and W, two sessions each alike; task-ffaad998c0a27c3c). A row a variant does not draw is left out.
{
  const OPT = ['Background Color', 'Stroke Color', 'Thickness', 'Corner fields'];
  const TB = Object.values(JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12TEXTBGROWS.json', import.meta.url))).runs).map((run) => run.rows);
  const TL = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12TEXTLOOKROWS.json', import.meta.url))).runs;
  const lk = (ph) => Object.entries(TL).filter(([k]) => k.endsWith(` ${ph}`)).map(([, run]) => run.rows);
  const BG = `p.querySelector('input[data-design="background"]')?.click(); await sleep(400);`, SOLID = `p.querySelector('[data-dset="stroke"][data-v="solid"]')?.click(); await sleep(500);`;
  const VARIANTS = [
    ['Text panel, Background and Stroke on: the rows to Blur at the oracle\'s tops and heights', TB, BG + SOLID],
    ['Text panel, Background on alone: the rows to Blur at the oracle\'s tops and heights', lk('U background'), BG],
    ['Text panel, a Solid stroke alone: the rows to Blur at the oracle\'s tops and heights', lk('V stroke'), SOLID],
    ['Text panel, Individual corner radii: the four fields and the rows to Blur at the oracle\'s tops and heights', lk('W individual'), BG + SOLID + `p.querySelector('[data-rove="corner"] > [role=radio][aria-label="Individual corner radii"]')?.click(); await sleep(500);`],
  ];
  for (const [title, want, setup] of VARIANTS) {
    const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
    mouse(S, 'move', c[0], c[1]); await pause(250); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(1000);
    evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)), p = document.getElementById('block-panel'); ${setup} document.activeElement?.blur?.(); return 'true'; })()`);
    const got = evalJs(S, `(() => { const p = document.getElementById('block-panel'), P = p.getBoundingClientRect().top, row = (x) => x?.closest('.sp-row'); const box = (n, e, h = true) => { if (!e) return [n, null, null]; const q = e.getBoundingClientRect(); return [n, Math.round((q.top - P) * 100) / 100, h ? Math.round(q.height * 100) / 100 : null]; }; const foot = (n, e) => { if (!e) return [n, null, null]; const q = e.getBoundingClientRect(), b = parseFloat(getComputedStyle(e).borderBottomWidth) || 0; return [n, Math.round((q.bottom - b - P) * 100) / 100, b]; }; return JSON.stringify(p.hidden || p.querySelector('.sp-tab.is-on')?.dataset.btab !== 'Design' ? null : [box('tabs', p.querySelector('.sp-tabs')), box('Background', row(p.querySelector('input[data-design="background"]'))), box('Background Color', row(p.querySelector('[data-shape-act="bgColor"]'))), box('Stroke', row(p.querySelector('[data-dset="stroke"]'))), box('Stroke Color', row(p.querySelector('[data-shape-act="strokeColor"]'))), box('Thickness', row(p.querySelector('[data-dset="strokeSize"]'))), box('Corner field', p.querySelector('input[data-stack-field="corner"]')), box('Corner choice', p.querySelector('[data-rove="corner"] > [role=radio]')), box('Corner fields', p.querySelector('input[data-stack-field="c0"]')), foot('Corner line', p.querySelector('.st-row-corner')), box('Padding', p.querySelector('.bp-subhead')), box('Padding choice', p.querySelector('[data-rove="pad"]')), box('Blend Mode', p.querySelector('[data-blend-toggle]')), (() => { const b = row(p.querySelector('input[data-design="blur"]')), t = p.querySelector('.bp-look-rows + .bp-thead'); if (!b || !t) return ['Blur', null, null]; const y = b.getBoundingClientRect().top; return ['Blur', Math.round((y - P) * 100) / 100, Math.round((t.getBoundingClientRect().top + (parseFloat(getComputedStyle(t).borderTopWidth) || 0) - y) * 100) / 100]; })()].filter((r) => r[1] !== null || !${JSON.stringify(OPT)}.includes(r[0]))); })()`);
    const ok = Array.isArray(got) && want.length >= 2 && want.every((w) => w.length === got.length && w.every(([n, t, h], i) => got[i][0] === n && got[i][1] !== null && Math.abs(got[i][1] - t) <= 0.3 && (h === null ? got[i][2] === null : Math.abs(got[i][2] - h) <= 0.3)));
    add(title, ok, JSON.stringify([got, want[0]]));
    browser(S, 'press', 'Escape'); await pause(400);
    evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
  }
}
// A Stack's fill and stroke colours (T15): two Texts stacked with Shift+S, Add fill and its Color swatch, a solid stroke and its
// Stroke Color swatch. Each swatch opens the colour popup, a pick repaints the stack's box at once as one undo step, and one undo
// puts the colour before it back.
{
  const st = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(300); fe.select(null); const m = JSON.parse(JSON.stringify(fe.model)), bl = m.sections[1].blocks, a = bl[0].layout.desktop.area, h = a[2] - a[0]; bl[1].layout.desktop.area = [a[2] + 1, a[1], a[2] + 1 + h, a[3]]; fe.load(m); await sleep(400); const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow; d.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); const shift = (id) => { const e = d.querySelector('.fe-block[data-block-id="' + id + '"]'), r = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, pointerId: 1, isPrimary: true, shiftKey: true }; e.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, buttons: 1 })); d.dispatchEvent(new W.PointerEvent('pointerup', { ...o, buttons: 0 })); }; fe.select(s.id, bl[0].id); await sleep(100); shift(bl[1].id); await sleep(150); d.dispatchEvent(new KeyboardEvent('keydown', { key: 'S', code: 'KeyS', shiftKey: true, bubbles: true, cancelable: true })); await sleep(400); const k = fe.model.sections[1].blocks.find((b) => b.type === 'stack'); if (!k) return JSON.stringify(null); fe.select(s.id, k.id); await sleep(300); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(400); document.querySelector('#block-panel [data-btab="Design"]')?.click(); await sleep(300); return JSON.stringify(k.id); })()`);
  const sq = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'), pop = document.getElementById('shape-pop'), W = document.getElementById('site-frame').contentWindow; const box = () => W.document.querySelector('.fe-block-${st} > .sqs-block'); const look = () => { const c = W.getComputedStyle(box()); return { bg: c.backgroundColor, border: c.borderTopColor, depth: fe.undoDepth }; }; const hex = (h) => 'rgb(' + [1, 3, 5].map((n) => parseInt(h.slice(n, n + 2), 16)).join(', ') + ')'; ${body} })()`);
  // Opens the swatch's popup, picks the n-th listed colour unlike the one shown, and reads the box before and after.
  const pickOn = (act, n) => sq(`const was = look(), sw = panel.querySelector('[data-shape-act="${act}"]'); if (!sw || sw.disabled) return JSON.stringify({ was, sw: !!sw }); sw.click(); await sleep(300); const opts = [...pop.querySelectorAll('[data-color-pick^="#"]')].filter((x) => hex(x.dataset.colorPick) !== was.${act === 'bgColor' ? 'bg' : 'border'}); if (pop.hidden || !opts[${n}]) return JSON.stringify({ was, open: !pop.hidden, opts: opts.length }); const want = hex(opts[${n}].dataset.colorPick); opts[${n}].click(); await sleep(300); const now = look(); fe.undo(); await sleep(300); const back = look(); return JSON.stringify({ was, want, now, back, panelSwatch: panel.querySelector('[data-shape-act="${act}"] i')?.style.background ?? null });`);
  if (!st) add('Stack colours: two Texts stack with Shift+S', false, 'no stack');
  else {
    click(`document.querySelector('#block-panel [data-stack="fill"]')`, 400);
    const f = pickOn('bgColor', 2);
    add('Stack: the fill Color swatch picks the background, one undo step', !!f.now && f.now.bg === f.want && f.now.depth === f.was.depth + 1 && f.back.bg === f.was.bg, JSON.stringify(f));
    click(`document.querySelector('#block-panel [aria-label="Solid Stroke"]')`, 400);
    const k = pickOn('strokeColor', 3);
    add('Stack: Stroke Color picks the border colour, one undo step', !!k.now && k.now.border === k.want && k.now.depth === k.was.depth + 1 && k.back.border === k.was.border, JSON.stringify(k));
  }
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Recent custom colours and the eyedropper (ours): two Hex colours typed in a Shape's colour popup show in its Recent row, newest
// first, and in Text Color's Custom tab; a press there colours the word as one undo step. With EyeDropper stubbed to give #00FF00,
// the popup's eyedropper paints the Shape.
{
  const rc = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const out = {}; const hadEye = window.EyeDropper;
    window.EyeDropper = class { open() { return Promise.resolve({ sRGBHex: '#00ff00' }); } };
    try {
      document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300);
      const panel = document.getElementById('block-panel'), pop = document.getElementById('shape-pop'), fr = document.getElementById('site-frame'), d = fr.contentDocument, W = fr.contentWindow;
      fe.addBlock(s.id, 'Shape', true); await sleep(300); const shape = fe.model.sections[1].blocks.at(-1).id; fe.select(s.id, shape); await sleep(200);
      document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(200);
      panel.querySelector('[data-shape-act="color"]').click(); await sleep(250); pop.querySelector('[aria-label="Custom color"]').click(); await sleep(250);
      const fmt = pop.querySelector('[data-color-format]'); fmt.value = 'hex'; fmt.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200);
      for (const h of ['#336699', '#CC0000']) { const f = pop.querySelector('[data-color-field="Hex"]'); f.value = h; f.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); }
      const names = (root) => [...(root?.querySelectorAll('.cr-row [data-recent-color]') || [])].map((e) => e.getAttribute('aria-label'));
      out.shapeRow = names(pop);
      const fill = () => { const x = d.querySelector('.fe-block-' + shape + ' .sqs-shape'); if (!x) return null; const e = x.tagName === 'svg' ? x.querySelector('path, rect') : x, c = W.getComputedStyle(e); return x.tagName === 'svg' ? c.fill : c.backgroundColor; };
      const eye = pop.querySelector('[data-recent-eye]'); out.eye = !!eye; eye?.click(); await sleep(400); out.fill = fill();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(200); fe.select(null); await sleep(200);
      fe.addBlock(s.id, 'Text', true); await sleep(300); const text = fe.model.sections[1].blocks.at(-1).id; fe.select(null); await sleep(150);
      // A new Text is one empty paragraph: give it words to select and colour.
      { const m = JSON.parse(JSON.stringify(fe.model)); m.sections[1].blocks.find((b) => b.id === text).html = '<p style="white-space:pre-wrap;" data-rte-preserve-empty="true">Harbour at dawn</p>'; fe.load(m); await sleep(300); }
      fe.edit(s.id, text); await sleep(500);
      const ce = d.querySelector('.fe-block[data-block-id="' + text + '"] .sqs-html-content'), t = d.createTreeWalker(ce, NodeFilter.SHOW_TEXT).nextNode();
      const end = t.textContent.indexOf(' ') > 0 ? t.textContent.indexOf(' ') : t.textContent.length, r = d.createRange(); r.setStart(t, 0); r.setEnd(t, end); W.getSelection().removeAllRanges(); W.getSelection().addRange(r);
      const bar = document.getElementById('text-bar'); bar.querySelector('[data-fmt="color-menu"]').click(); await sleep(150); bar.querySelector('[data-ctab="Custom"]').click(); await sleep(150);
      out.textRow = names(bar);
      const depth = fe.undoDepth; bar.querySelector('[data-recent-color="#336699"]')?.click(); await sleep(250);
      out.span = [...ce.querySelectorAll('span')].map((e) => e.style.color).find(Boolean) || null;
      fe.undo(); await sleep(300); out.depth = [depth, fe.undoDepth]; out.after = /336699|51, 102, 153/i.test(fe.model.sections[1].blocks.find((b) => b.id === text)?.html || '');
    } finally { if (hadEye) window.EyeDropper = hadEye; else delete window.EyeDropper; localStorage.removeItem('fe.recentColors'); }
    return JSON.stringify(out); })()`);
  add('Recent: a Shape\'s popup lists #CC0000 then #336699', rc.shapeRow?.slice(0, 2).join() === '#CC0000,#336699', JSON.stringify(rc.shapeRow));
  // By then the eyedropper's #00FF00, painted on the Shape, is the newest custom colour: it leads the row.
  add('Recent: Text Color Custom shows the same row', rc.textRow?.slice(0, 3).join() === '#00FF00,#CC0000,#336699', JSON.stringify(rc.textRow));
  add('Recent: a press colours the word, one undo takes it off', rc.span === 'rgb(51, 102, 153)' && rc.after === false, JSON.stringify([rc.span, rc.after, rc.depth]));
  add('Eyedropper: the stubbed #00FF00 paints the Shape', rc.eye && rc.fill === 'rgb(0, 255, 0)', JSON.stringify([rc.eye, rc.fill]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// The Scale link (ours, scale-link.js): on, a change to Scale X or Y sets both, one undo step; off, they move apart.
// In the Animation editor's Scale too, with ArrowUp on Y.
{
  const lid = addOpen('Text');
  const lb = `fe.model.sections[1].blocks.find((o) => o.id === ${JSON.stringify(lid)})`;
  const scale = () => q(`const d = ${lb}.design || {}; return JSON.stringify([d.sx ?? 100, d.sy ?? 100]);`);
  await click(`panel.querySelector('[data-btab="Design"]')`);
  const link = (g) => q(`const e = panel.querySelector('[data-scale-link="${g}"]'); if (!e) return JSON.stringify(null); const was = e.getAttribute('aria-pressed'); e.click(); await sleep(260); const n = panel.querySelector('[data-scale-link="${g}"]'); return JSON.stringify([was, n.getAttribute('aria-pressed'), n.getAttribute('aria-label')]);`);
  const l1 = link('design');
  add('Scale link: off, then on, named Unlink', l1?.join() === 'false,true,Unlink Scale X and Y', JSON.stringify(l1));
  type(`panel.querySelector('input[data-design="sx"]')`, '150');
  const both = scale();
  const undone = q(`fe.undo(); await sleep(300); const d = ${lb}.design || {}; return JSON.stringify([d.sx ?? 100, d.sy ?? 100]);`);
  add('Scale link on: X 150 sets Y 150, one undo 100/100', both.join() === '150,150' && undone.join() === '100,100', JSON.stringify([both, undone]));
  type(`panel.querySelector('input[data-design="sx"]')`, '150');
  const l2 = link('design');
  type(`panel.querySelector('input[data-design="sx"]')`, '80');
  const apart = scale();
  add('Scale link off: X 80, Y stays 150', l2?.join() === 'true,false,Link Scale X and Y' && apart.join() === '80,150', JSON.stringify([l2, apart]));
  await click(`panel.querySelector('[data-btab="Animation"]')`);
  await click(`panel.querySelector('[data-anim="add"]')`);
  await click(`panel.querySelector('[data-anim-tile="hover-1"]')`);
  await click(`panel.querySelector('[data-anim="gear"]')`);
  await click(`[...panel.querySelectorAll('.an-tab')].find((e) => e.textContent === 'End')`);
  const l3 = link('pose');
  const yKey = q(`const y = panel.querySelector('input[data-afield$=":3Y"]'); y.focus(); await sleep(60); return JSON.stringify(y.dataset.afield);`);
  const pose = () => q(`const k = ${JSON.stringify(yKey)}.split(':')[0], a = ${lb}.animations[0][k]; return JSON.stringify([a[2], a[3]]);`);
  const p0 = pose();
  browser(S, 'press', 'ArrowUp'); await pause(400);
  const p1 = pose();
  add('Animation Scale link: ArrowUp on Y moves X too', l3?.[1] === 'true' && p0[0] === p0[1] && p1[0] === p1[1] && parseFloat(p1[1]) === parseFloat(p0[1]) + 1, JSON.stringify([l3, p0, p1]));
  browser(S, 'press', 'Escape'); await pause(300);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Every choice group in the block panel is one Tab stop moved by the arrow keys, as the Stroke one is (stroke-keys.js
// choiceArrows; ours, not read on the oracle). A Social Links block set to Left, its Design tab: real Tabs from the Design tab
// reach Border's picked choice once, then Alignment's picked Left, its stops 0,-1,-1; ArrowRight picks Center (the block's align)
// with the focus on it and the block's area the same; one more Tab leaves the group. On an Embed block, ArrowRight on Link picks
// Code Snippet. The Stroke rows above hold the Stroke group.
{
  const now = () => evalJs(S, `(() => { const a = document.activeElement, p = document.getElementById('block-panel'), g = a?.closest?.('[role=radiogroup]'); const al = p.querySelector('[role=radiogroup][aria-label="Alignment"]'); const b = fe.model.sections[1].blocks.at(-1); return JSON.stringify({ panel: !p.hidden && p.contains(a), group: g?.getAttribute('aria-label') ?? null, name: a?.getAttribute('aria-label') ?? null, stops: al ? [...al.querySelectorAll('[role=radio]')].map((x) => x.getAttribute('tabindex')).join() : null, align: b?.align ?? null, as: b?.embedAs ?? 'link', area: b?.layout.desktop.area.join('/') ?? null }); })()`);
  const open = (kind, tab, set) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); let next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, ${JSON.stringify(kind)}, true); await sleep(400); next = JSON.parse(JSON.stringify(fe.model)); Object.assign(next.sections[1].blocks.at(-1), ${JSON.stringify(set)}); fe.load(next); await sleep(300); const b = fe.model.sections[1].blocks.at(-1); fe.select(s.id, b.id); await sleep(300); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(400); const p = document.getElementById('block-panel'); p.querySelector('[data-btab="${tab}"]').click(); await sleep(300); p.querySelector('[data-btab="${tab}"]').focus(); return JSON.stringify(!p.hidden); })()`);
  const shown = open('Social Links', 'Design', { align: 'left' });
  const path = [];
  for (let t = 1; t <= 10; t++) { browser(S, 'press', 'Tab'); await pause(250); const q = now(); path.push([q.group, q.name]); if (q.group === 'Alignment') break; }
  const at = now();
  add('Choice groups: Tab reaches Alignment on the picked Left', shown && at.panel && at.group === 'Alignment' && at.name === 'Left' && at.stops === '0,-1,-1' && path.filter(([g]) => g === 'Border').length === 1, JSON.stringify([path, at]));
  browser(S, 'press', 'ArrowRight'); await pause(600);
  const moved = now();
  add('Choice groups: ArrowRight picks Center, the block stays', moved.align === 'center' && moved.group === 'Alignment' && moved.name === 'Center' && moved.stops === '-1,0,-1' && moved.area === at.area, JSON.stringify([moved, at.area]));
  browser(S, 'press', 'Tab'); await pause(300);
  const left = now();
  add('Choice groups: one Tab leaves the group', left.panel && left.group !== 'Alignment', JSON.stringify(left));
  browser(S, 'press', 'Escape'); await pause(400);
  open('Embed', 'Content', {});
  evalJs(S, `(() => { const r = document.querySelector('#block-panel [role=radiogroup][aria-label="Embed as"] [aria-checked="true"]'); r?.focus(); return JSON.stringify(!!r); })()`);
  const e0 = now();
  browser(S, 'press', 'ArrowRight'); await pause(600);
  const e1 = now();
  add('Choice groups: ArrowRight on Embed as Link picks Code Snippet', e0.group === 'Embed as' && e0.as === 'link' && e1.as === 'code' && e1.group === 'Embed as' && e1.area === e0.area, JSON.stringify([e0, e1]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Section animations (section-anims.js; ours, not read on the oracle): a section with two Text blocks, the first given an
// On Appear row and a switched-off On Hover row. Edit Section's Design tab ends with an Animations group of one row, '2
// animations' with one icon faded; a press closes Edit Section, picks that block and opens its panel on the Animation tab.
{
  const sleepJs = 'const sleep = (ms) => new Promise((res) => setTimeout(res, ms));';
  const made = evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); let next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); fe.addBlock(s.id, 'Text', true); await sleep(400); fe.select(null); next = JSON.parse(JSON.stringify(fe.model)); const b = next.sections[1].blocks[0]; b.animations = [{ trigger: 'appear', name: 'Pop', start: ['100%', '0°', '0%', '0%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.1', duration: '0.7s', delay: '0s', when: 'Block', edge: 'Middle', screen: '0%' }, { trigger: 'hover', name: 'Grow', end: ['100%', '0°', '110%', '110%', '0px', '0px', '0°', '0°'], ease: 'Spring', bounce: '0.3', duration: '0.5s', delay: '0s', off: true }]; fe.load(next); await sleep(300); return JSON.stringify({ sid: s.id, bid: b.id, n: fe.model.sections[1].blocks.length }); })()`);
  const h = evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.contentDocument.querySelectorAll('.page-section')[1].getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 300, o.top + r.top + 60]); })()`);
  mouse(S, 'move', h[0], h[1]); await pause(400);
  const group = evalJs(S, `(async () => { ${sleepJs} document.querySelector('#section-chrome [data-sc="edit"]').click(); await sleep(400); const p = document.getElementById('section-panel'); const t = p.querySelector('[data-sact="tab"][data-v="Design"]'); if (t && !t.classList.contains('is-on')) { t.click(); await sleep(300); } const rows = [...p.querySelectorAll('.sa-row')]; return JSON.stringify({ open: !p.hidden, rows: rows.length, bid: rows[0]?.dataset.sanim ?? null, count: rows[0]?.querySelector('.sa-count')?.textContent ?? null, icons: rows[0]?.querySelectorAll('.sa-ico').length ?? 0, faded: rows[0]?.querySelectorAll('.sa-ico.is-off').length ?? 0 }); })()`);
  add('Section animations: one row, 2 animations, one faded', made.n === 2 && group.open && group.rows === 1 && group.bid === made.bid && group.count === '2 animations' && group.icons === 2 && group.faded === 1, JSON.stringify([made, group]));
  const after = evalJs(S, `(async () => { ${sleepJs} document.querySelector('#section-panel .sa-row').click(); await sleep(500); const p = document.getElementById('block-panel'), t = p.querySelector('[data-btab="Animation"]'); return JSON.stringify({ section: !document.getElementById('section-panel').hidden, sel: fe.sel?.bid ?? null, panel: !p.hidden, tab: t?.getAttribute('aria-selected') ?? null }); })()`);
  add('Section animations: a press opens the block on Animation', !after.section && after.sel === made.bid && after.panel && after.tab === 'true', JSON.stringify([after, made.bid]));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Text columns (text-columns.js; ours, not read on the oracle): a Text with six paragraphs, Columns 2 on the Design tab -> the
// canvas text's column-count 2 and column-gap 32px, one undo step; Rule on -> column-rule-style solid; the phone layout is one
// column; the published page at 1200 px has 2 columns, and under 640 px one.
{
  const sleepJs = 'const sleep = (ms) => new Promise((res) => setTimeout(res, ms));';
  const tc = evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); fe.setBp('desktop'); await sleep(400); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const m = JSON.parse(JSON.stringify(fe.model)), b = m.sections[1].blocks.at(-1); b.html = Array.from({ length: 6 }, (_, n) => '<p>Paragraph ' + (n + 1) + ' has words enough to wrap across a line or two of the block.</p>').join(''); fe.load(m); await sleep(400); return JSON.stringify({ sid: s.id, id: b.id }); })()`);
  const look = (bp) => evalJs(S, `(async () => { ${sleepJs} fe.setBp('${bp}'); await sleep(600); const W = document.getElementById('site-frame').contentWindow, e = W.document.querySelector('.fe-block-${tc.id} .sqs-html-content'), c = e && W.getComputedStyle(e); return JSON.stringify(c ? { n: c.columnCount, gap: c.columnGap, rule: c.columnRuleStyle } : null); })()`);
  const press = (sel) => evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.select('${tc.sid}', '${tc.id}'); await sleep(150); const panel = document.getElementById('block-panel'); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); const e = panel.querySelector('${sel}'); if (!e) return JSON.stringify(false); e.click(); await sleep(350); return JSON.stringify(true); })()`);
  const steps = () => evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.find((o) => o.id === '${tc.id}').design || null))()`);
  const one = look('desktop');
  const pressed = press('[data-dset="cols"][data-v="2"]');
  const two = look('desktop');
  add('Text columns: Columns 2, a gap of 32px', pressed && one?.n === 'auto' && two?.n === '2' && two.gap === '32px', JSON.stringify([one, two]));
  press('input[data-design="colRule"]');
  const ruled = look('desktop');
  add('Text columns: Rule on draws a solid rule', ruled?.rule === 'solid', JSON.stringify([ruled, steps()]));
  const phone = look('mobile');
  add('Text columns: the phone layout is one column', phone && (phone.n === '1' || phone.n === 'auto'), JSON.stringify(phone));
  look('desktop');
  const pub = evalJs(S, `(async () => { ${sleepJs} const { exportHtml } = await import('./src/render.js'); const read = async (w) => { const x = document.createElement('iframe'); x.style.cssText = 'position:fixed;left:0;top:0;width:' + w + 'px;height:900px'; const done = new Promise((res) => { x.onload = res; }); x.srcdoc = exportHtml(fe.model, ''); document.body.append(x); await done; await sleep(300); const e = x.contentDocument.querySelector('.fe-block-${tc.id} .sqs-html-content'), n = e ? x.contentWindow.getComputedStyle(e).columnCount : null; x.remove(); return n; }; return JSON.stringify([await read(1200), await read(400)]); })()`);
  add('Text columns: published at 1200 px has 2, under 640 one', pub[0] === '2' && (pub[1] === '1' || pub[1] === 'auto'), JSON.stringify(pub));
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Drop cap (drop-cap.js; ours, not read on the oracle): a Text 'Once upon a time…' (one paragraph), Drop Cap on and Lines 3
// on the Design tab, each one undo step -> the first p's ::first-letter computed font-size at least 2.5 times the paragraph's;
// the published page HTML holds the rule; a block starting with an h2 -> no rule applies to its h2 or its p.
{
  const sleepJs = 'const sleep = (ms) => new Promise((res) => setTimeout(res, ms));';
  const dc = evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); fe.setBp('desktop'); await sleep(400); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const m = JSON.parse(JSON.stringify(fe.model)), b = m.sections[1].blocks.at(-1); b.html = '<p>Once upon a time… there was a block of text long enough to wrap over a few lines of the page.</p>'; fe.load(m); await sleep(400); return JSON.stringify({ sid: s.id, id: b.id }); })()`);
  const press = (sel) => evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.select('${dc.sid}', '${dc.id}'); await sleep(150); const panel = document.getElementById('block-panel'); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); const e = panel.querySelector('${sel}'); if (!e) return JSON.stringify(false); const was = fe.undoDepth; e.click(); await sleep(350); return JSON.stringify(fe.undoDepth - was); })()`);
  const size = () => evalJs(S, `(() => { const W = document.getElementById('site-frame').contentWindow, c = W.document.querySelector('.fe-block-${dc.id} .sqs-html-content'), p = c?.querySelector(':scope > p'), h = c?.querySelector(':scope > h2'); if (!p) return JSON.stringify(null); const fs = (e, pe) => parseFloat(W.getComputedStyle(e, pe).fontSize); return JSON.stringify({ p: fs(p), cap: fs(p, '::first-letter'), h: h ? fs(h) : null, hcap: h ? fs(h, '::first-letter') : null }); })()`);
  const off = size();
  const on = press('input[data-design="dropCap"]');
  const three = press('[data-dset="dropLines"][data-v="4"]') === 1 && press('[data-dset="dropLines"][data-v=""]');
  const design = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.find((o) => o.id === '${dc.id}').design || null))()`);
  const big = size();
  add('Drop cap: off, the first letter is the paragraph size', off && off.cap === off.p, JSON.stringify(off));
  add('Drop cap: on and Lines 3, each one undo step', on === 1 && three === 1 && design?.dropCap === true && design.dropLines == null, JSON.stringify([on, three, design]));
  add('Drop cap: the first letter at least 2.5x the paragraph', big && big.cap >= 2.5 * big.p, JSON.stringify(big));
  const pub = evalJs(S, `(async () => { const { exportHtml } = await import('./src/render.js'); const html = exportHtml(fe.model, ''); return JSON.stringify(html.includes('.fe-block-${dc.id} .sqs-html-content > p:first-child::first-letter') && /initial-letter: 3/.test(html)); })()`);
  add('Drop cap: the published page HTML holds the rule', pub === true, JSON.stringify(pub));
  evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.select(null); await sleep(200); const m = JSON.parse(JSON.stringify(fe.model)), b = m.sections[1].blocks.find((o) => o.id === '${dc.id}'); b.html = '<h2>Chapter one</h2><p>Once upon a time…</p>'; fe.load(m); await sleep(400); return 'true'; })()`);
  const head = size();
  add('Drop cap: a block starting with an h2 draws none', head && head.h && head.hcap === head.h && head.cap === head.p, JSON.stringify(head));
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Read more (text-readmore.js; ours, not read on the oracle): a Text of 20 lines, Read more on and Lines 8 then 6 on the
// Design tab, each one undo step -> the canvas shows all 20 lines and no button; in Preview the text box is 6 lines tall and
// 'Read more' shows; a press -> all 20 lines and 'Show less'; a 4-line block -> no button; the export holds the wrapper.
{
  const sleepJs = 'const sleep = (ms) => new Promise((res) => setTimeout(res, ms));';
  const lines = (n) => `<p>${Array.from({ length: n }, (_, i) => `Line ${i + 1}`).join('<br>')}</p>`;
  const setHtml = (id, n) => evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); await sleep(200); const m = JSON.parse(JSON.stringify(fe.model)), b = m.sections[1].blocks.find((o) => o.id === '${id}'); b.html = '${lines(n)}'; fe.load(m); await sleep(500); return 'true'; })()`);
  const rm = evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); fe.setBp('desktop'); await sleep(400); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); return JSON.stringify({ sid: s.id, id: fe.model.sections[1].blocks.at(-1).id }); })()`);
  setHtml(rm.id, 20);
  const panel = (js) => evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.select('${rm.sid}', '${rm.id}'); await sleep(150); const panel = document.getElementById('block-panel'); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); const was = fe.undoDepth; ${js} await sleep(350); return JSON.stringify(fe.undoDepth - was); })()`);
  const on = panel(`const e = panel.querySelector('input[data-design="readMore"]'); if (!e) return JSON.stringify(false); e.click();`);
  const type = (v) => panel(`const e = panel.querySelector('input[type="text"][data-design="moreLines"]'); if (!e) return JSON.stringify(false); e.value = '${v}'; e.dispatchEvent(new Event('change', { bubbles: true }));`);
  const eight = type(8), six = type(6);
  const design = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks.find((o) => o.id === '${rm.id}').design || null))()`);
  add('Read more: on, Lines 8 then 6, each one undo step', on === 1 && eight === 1 && six === 1 && design?.readMore === true && design.moreLines == null, JSON.stringify([on, eight, six, design]));
  // The box's height in lines of the text, and the button as shown.
  const look = () => evalJs(S, `(() => { const W = document.getElementById('site-frame').contentWindow, d = W.document, w = d.querySelector('.fe-block-${rm.id} .fe-more'), box = w?.querySelector('.fe-more-box'), p = box?.querySelector('p'), btn = w?.querySelector('.fe-more-btn'); if (!p) return JSON.stringify(null); const t = [...p.childNodes].filter((n) => n.nodeType === 3), r = d.createRange(), top = (n) => { r.selectNodeContents(n); return r.getBoundingClientRect().top; }; const pitch = t.length > 1 ? top(t[1]) - top(t[0]) : 0; return JSON.stringify({ lines: pitch ? Math.round((box.getBoundingClientRect().height / pitch) * 10) / 10 : null, button: btn && W.getComputedStyle(btn).display !== 'none' ? btn.textContent : null, cut: w.classList.contains('is-cut') }); })()`);
  const preview = (on) => evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.select(null); await sleep(150); if (document.body.classList.contains('is-preview') !== ${on}) document.getElementById('preview').click(); await sleep(450); return 'true'; })()`);
  const canvas = look();
  add('Read more: the canvas shows all 20 lines and no button', canvas && canvas.lines >= 19.5 && canvas.button === null && canvas.cut === true, JSON.stringify(canvas));
  preview(true);
  const shut = look();
  add('Read more: in Preview the text is 6 lines tall with a Read more button', shut && shut.lines >= 5.5 && shut.lines <= 6.6 && shut.button === 'Read more', JSON.stringify(shut));
  evalJs(S, `(async () => { document.getElementById('site-frame').contentDocument.querySelector('.fe-block-${rm.id} .fe-more-btn')?.click(); await new Promise((r) => setTimeout(r, 500)); return 'true'; })()`);
  const opened = look();
  add('Read more: a press shows all 20 lines and Show less', opened && opened.lines >= 19.5 && opened.button === 'Show less', JSON.stringify(opened));
  const pub = evalJs(S, `(async () => { const { exportHtml } = await import('./src/render.js'); const html = exportHtml(fe.model, ''); return JSON.stringify(html.includes('<div class="fe-more" data-lines="6"><div class="fe-more-box" id="fe-more-${rm.id}">') && html.includes('>Read more</button>') && html.includes('__readMore')); })()`);
  add('Read more: the published page HTML holds the cut, the button and its script', pub === true, JSON.stringify(pub));
  preview(false);
  setHtml(rm.id, 4);
  preview(true);
  const short = look();
  add('Read more: a 4-line block shows no button', short && short.button === null && short.cut === false && short.lines >= 3.5, JSON.stringify(short));
  preview(false);
}
// Blend preview (blend-preview.js; ours, not read on the oracle): a Shape over a picture on a new section, a real press on Edit,
// then on the Blend Mode toggle. The pointer on Multiply for 300 ms: the block's computed mix-blend-mode is multiply while the
// model's blend is still none and the undo stack as it was; the pointer off the list: normal again; a press on Multiply: stored.
{
  const c = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 20, mobile: 20 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Image', true); await sleep(400); fe.addBlock(s.id, 'Shape', true); await sleep(400); const b = fe.model.sections[1].blocks.at(-1); fe.select(null); await sleep(100); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await sleep(300); fe.select(s.id, b.id); await sleep(300); const r = document.querySelector('#block-toolbar [data-tb="edit"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  const press = async (p, wait) => { mouse(S, 'move', p[0], p[1]); await pause(150); mouse(S, 'down', p[0], p[1], { buttons: 1 }); await pause(40); mouse(S, 'up', p[0], p[1]); await pause(wait); };
  await press(c, 1000);
  const t = evalJs(S, `(() => { const r = document.querySelector('#block-panel [data-blend-toggle]')?.getBoundingClientRect(); return JSON.stringify(r ? [r.left + r.width / 2, r.top + r.height / 2] : null); })()`);
  if (t) await press(t, 800);
  const now = () => evalJs(S, `(() => { const b = fe.model.sections[1].blocks.at(-1), el = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + b.id + '"]'); return JSON.stringify({ type: b.type, shown: el ? getComputedStyle(el).mixBlendMode : null, blend: b.design?.blend ?? null, steps: fe.undoDepth, open: document.querySelectorAll('#block-panel [role=listbox]').length }); })()`);
  const m = evalJs(S, `(() => { const o = document.querySelector('#block-panel [data-blend="multiply"]'); if (!o) return JSON.stringify(null); const r = o.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
  const before = now();
  let on = null, off = null, picked = null;
  if (m) {
    mouse(S, 'move', m[0], m[1]); await pause(300); on = now();
    mouse(S, 'move', 4, 4); await pause(300); off = now();
    await press(m, 800); picked = now();
  }
  add('Blend preview: pointing at Multiply shows it, nothing stored', !!on && before.type === 'shape' && before.shown === 'normal' && on.shown === 'multiply' && on.blend === null && on.steps === before.steps && on.open === 1, JSON.stringify([before, on]));
  add('Blend preview: off the list puts it back, no undo step', !!off && off.shown === 'normal' && off.blend === null && off.steps === before.steps, JSON.stringify(off));
  add('Blend preview: a press on Multiply stores it', !!picked && picked.blend === 'multiply' && picked.shown === 'multiply', JSON.stringify(picked));
  browser(S, 'press', 'Escape'); await pause(400);
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Quote style (quote-style.js; ours, not read on the oracle): a new Quote, its Design tab's Style row. Side bar -> the
// blockquote has a 4px left border; Large marks -> a ::before holding \201C; Card -> the figure is rounded and padded;
// Plain -> as before, no class, no bar, no mark. Each pick is one undo step, and one Cmd+Z takes one back.
{
  const sleepJs = 'const sleep = (ms) => new Promise((res) => setTimeout(res, ms));';
  const qs = evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); fe.setBp('desktop'); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Quote', true); await sleep(400); return JSON.stringify({ sid: s.id, id: fe.model.sections[1].blocks.at(-1).id }); })()`);
  const look = () => evalJs(S, `(() => { const W = document.getElementById('site-frame').contentWindow, f = W.document.querySelector('.fe-block-${qs.id} .sqs-quote-block-contents'), bq = f?.querySelector('blockquote'); if (!bq) return JSON.stringify(null); const c = W.getComputedStyle(f), b = W.getComputedStyle(bq), m = W.getComputedStyle(bq, '::before'); return JSON.stringify({ cls: f.className, bar: b.borderLeftWidth, barStyle: b.borderLeftStyle, mark: m.content, radius: parseFloat(c.borderTopLeftRadius), pad: parseFloat(c.paddingTop), style: fe.model.sections[1].blocks.find((o) => o.id === '${qs.id}').quoteStyle ?? null }); })()`);
  const pick = (label) => evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.select('${qs.sid}', '${qs.id}'); await sleep(150); const panel = document.getElementById('block-panel'); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); const e = panel.querySelector('[role=radiogroup][aria-label="Style"] [aria-label="${label}"]'); if (!e) return JSON.stringify(null); const was = fe.undoDepth; e.click(); await sleep(400); const on = panel.querySelector('[role=radiogroup][aria-label="Style"] [aria-checked="true"]')?.getAttribute('aria-label') ?? null; return JSON.stringify({ steps: fe.undoDepth - was, on }); })()`);
  const plain0 = look();
  add('Quote style: Plain at the start, no bar, no mark', plain0 && plain0.cls === 'sqs-quote-block-contents' && plain0.bar === '0px' && (plain0.mark === 'none' || plain0.mark === 'normal') && plain0.radius === 0 && plain0.style === null, JSON.stringify(plain0));
  const bp = pick('Side bar'), bar = look();
  add('Quote style: Side bar draws a 4px bar on the left, one step', bp?.steps === 1 && bp.on === 'Side bar' && bar?.bar === '4px' && bar.barStyle === 'solid' && bar.style === 'bar', JSON.stringify([bp, bar]));
  const mp = pick('Large marks'), marks = look();
  add('Quote style: Large marks draws a \\201C mark, one step', mp?.steps === 1 && mp.on === 'Large marks' && marks?.mark === '"“"' && marks.bar === '0px' && marks.style === 'marks', JSON.stringify([mp, marks]));
  const cp = pick('Card'), card = look();
  add('Quote style: Card is rounded and padded, one step', cp?.steps === 1 && card?.radius > 0 && card.pad > 0 && card.style === 'card', JSON.stringify([cp, card]));
  evalJs(S, `(async () => { document.activeElement?.blur?.(); await new Promise((r) => setTimeout(r, 150)); return 'true'; })()`);
  browser(S, 'press', 'Meta+z'); await pause(450);
  const back = look();
  add('Quote style: one Cmd+Z takes Card back to Large marks', back?.style === 'marks' && back.radius === 0, JSON.stringify(back));
  const pub = evalJs(S, `(async () => { const { exportHtml } = await import('./src/render.js'); return JSON.stringify(exportHtml(fe.model, '').includes('class="sqs-quote-block-contents quote-style-marks"')); })()`);
  add('Quote style: the published page HTML holds the style', pub === true, JSON.stringify(pub));
  const pp = pick('Plain'), plain = look();
  add('Quote style: Plain is the quote as before, one step', pp?.steps === 1 && plain?.cls === 'sqs-quote-block-contents' && plain.bar === '0px' && plain.radius === 0 && plain.style === null && plain.mark === plain0.mark, JSON.stringify([pp, plain]));
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
// Callout (text-callout.js; ours, not read on the oracle): a Text with Callout Warning on the Design tab, one undo step ->
// the canvas draws the box; the published block has role=note, a band with computed border-left-width 4px and a title
// 'Warning' before the words; the title's contrast on the box is at least 4.5 by contrastOf; None -> as before, one step.
{
  const sleepJs = 'const sleep = (ms) => new Promise((res) => setTimeout(res, ms));';
  const co = evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.finishEdit(); fe.select(null); fe.setBp('desktop'); await sleep(400); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(300); fe.addBlock(s.id, 'Text', true); await sleep(400); const m = JSON.parse(JSON.stringify(fe.model)), b = m.sections[1].blocks.at(-1); b.html = '<p>Back up the site before you change its domain.</p>'; fe.load(m); await sleep(400); return JSON.stringify({ sid: s.id, id: b.id }); })()`);
  const pick = (v) => evalJs(S, `(async () => { ${sleepJs} document.activeElement?.blur?.(); fe.select('${co.sid}', '${co.id}'); await sleep(150); const panel = document.getElementById('block-panel'); if (panel.hidden) document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); const e = panel.querySelector('[data-dset="callout"][data-v="${v}"]'); if (!e) return JSON.stringify(null); const was = fe.undoDepth; e.click(); await sleep(400); return JSON.stringify({ steps: fe.undoDepth - was, callout: fe.model.sections[1].blocks.find((o) => o.id === '${co.id}').design?.callout ?? null }); })()`);
  const canvas = () => evalJs(S, `(() => { const W = document.getElementById('site-frame').contentWindow, box = W.document.querySelector('.fe-block-${co.id} .fe-callout'); return JSON.stringify(box ? { role: box.getAttribute('role'), band: W.getComputedStyle(box).borderLeftWidth } : null); })()`);
  const published = () => evalJs(S, `(async () => { ${sleepJs} const { exportHtml } = await import('./src/render.js'); const { contrastOf } = await import('./src/theme-rows.js'); const x = document.createElement('iframe'); x.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:900px'; const done = new Promise((res) => { x.onload = res; }); x.srcdoc = exportHtml(fe.model, ''); document.body.append(x); await done; await sleep(300); const W = x.contentWindow, blk = x.contentDocument.querySelector('.fe-block-${co.id}'), box = blk?.querySelector('.fe-callout'), words = blk?.querySelector('.sqs-html-content'); const rgb = (c) => ({ rgb: c.match(/[\\d.]+/g).slice(0, 3).map(Number) }); let out = { words: !!words, box: null }; if (box) { const t = box.querySelector('.fe-callout-title'), c = W.getComputedStyle(box); out.box = { role: box.getAttribute('role'), band: c.borderLeftWidth, bandStyle: c.borderLeftStyle, title: t?.textContent.trim() ?? null, first: !!t && !!words && !!(t.compareDocumentPosition(words) & 4), named: box.getAttribute('aria-labelledby') === t?.id, ratio: t ? contrastOf(rgb(W.getComputedStyle(t).color), rgb(c.backgroundColor), {}) : 0 }; } x.remove(); return JSON.stringify(out); })()`);
  const before = published();
  const w = pick('warning'), onCanvas = canvas(), pub = published();
  add('Callout: Warning is one undo step, drawn on the canvas', w?.steps === 1 && w.callout === 'warning' && onCanvas?.role === 'note' && onCanvas.band === '4px', JSON.stringify([w, onCanvas]));
  add('Callout: published, a note with a 4px band, Warning first', pub.box?.role === 'note' && pub.box.band === '4px' && pub.box.bandStyle === 'solid' && pub.box.title === 'Warning' && pub.box.first && pub.box.named, JSON.stringify(pub));
  add('Callout: the title reads at 4.5 or more on the box', pub.box?.ratio >= 4.5, JSON.stringify(pub.box?.ratio));
  const n = pick(''), after = published();
  add('Callout: None is the Text as before, one step', before.words && before.box === null && n?.steps === 1 && n.callout === null && after.words && after.box === null && canvas() === null, JSON.stringify([before, n, after]));
  evalJs(S, `(async () => { document.activeElement?.blur?.(); fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
}
writeFileSync(new URL('../parity/block-design-check.json', import.meta.url), JSON.stringify({ pass, total, results }, null, 2) + '\n');
console.log(`\nBlock design: ${pass}/${total}`);
process.exit(pass === total && total > 0 ? 0 : 1);
