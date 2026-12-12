// T15: the Animation tab through real clicks on a new Text block, against
// parity/findings/ANIMFLOW.json. Writes parity/anim-check.json. FLUID_SURFACE=cdp:<port> npm run anim-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, mouse, browser, cdp } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { KEY } from '../app/src/model-key.js';
import { runCaseFiles } from './lib/case-files.mjs';
const CASES = 568; // the rows anim-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/ANIMFLOW.json', import.meta.url)));
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail) => { total++; if (ok) pass++; results.push({ what, ok: !!ok }); console.log(`${what.padEnd(58)} ${ok ? 'match' : `DIFF ${detail ?? ''}`}`); };
// A named known miss: printed every run, never a pass, not a failed run. Each one says why and which task holds it.
const known = [];
const knownMiss = (what, why, detail) => { total++; known.push(what); results.push({ what, ok: false, known: why }); console.log(`${what.padEnd(58)} KNOWN MISS (${why}) ${detail ?? ''}`); };
const parseBox = (s) => String(s).split('@')[1].split(',').map(Number);
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
const nearBox = (a, b, tol = 1) => a?.length === b.length && a.every((v, i) => near(v, b[i], tol));
const oracleText = (view, name) => { const t = view.text.find((x) => x.startsWith(`${name} @`)); return t ? parseBox(t) : null; };

ensureVisible(S);
viewport(S, 1600, 1000);
goto(S, `${BASE}/index.html`); await pause(900);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
const lib = `const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'); const pop = document.getElementById('shape-pop'); const fr = document.getElementById('site-frame'), d = fr.contentDocument, W = fr.contentWindow; const P0 = panel.getBoundingClientRect(); const rel = (e) => { const r = e.getBoundingClientRect(); return [r.left - P0.left, r.top - P0.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); }; const byText = (t, root = panel) => [...root.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && e.textContent.trim() === t && e.getBoundingClientRect().width > 0)[0];`;
const q = (body) => evalJs(S, `(async () => { ${lib} ${body} })()`);
let id;
async function fresh(name = 'Text') {
  goto(S, `${BASE}/index.html`); await pause(1600);
  const spot = evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await new Promise((res) => setTimeout(res, 350)); const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('.page-section')[1]; sec.scrollIntoView(); await new Promise((res) => setTimeout(res, 200)); const r = sec.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 40, Math.max(o.top + r.top + 30, 120)]); })()`);
  mouse(S, 'move', spot[0], spot[1]); await pause(350);
  const added = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.querySelector('[data-sc="add-block"]').click(); await sleep(200); document.querySelector('button[data-add="${name}"]').click(); await sleep(450); const s = fe.model.sections[1]; const b = s.blocks.at(-1); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(250); return JSON.stringify({ sid: s.id, id: b.id }); })()`);
  id = added.id;
  q(`panel.querySelector('[data-btab="Animation"]').click(); await sleep(200); return 'true';`);
}
// A real click at an element's centre.
const clickSel = async (sel, wait = 220) => {
  const c = q(`const e = ${sel}; if (!e) throw new Error('no element: ' + ${JSON.stringify(sel)}); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`);
  mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(wait);
};
const act = (a, more = '') => `panel.querySelector('[data-anim="${a}"]${more}')`;
const box = (sel) => q(`const e = ${sel}; return JSON.stringify(e ? rel(e) : null);`);
const rows = () => q(`return JSON.stringify([...panel.querySelectorAll('.an-open')].map((e) => e.textContent.trim()));`);
const model = () => q(`return JSON.stringify(fe.model.sections[1].blocks.find((b) => b.id === ${JSON.stringify(id)}).animations || []);`);
const clickRadio = (v, wait) => clickSel(`panel.querySelector('[data-anim-tile="${v}"]')`, wait);
const pickTrigger = async (name) => { await clickSel(act('menu')); await clickSel(`[...panel.querySelectorAll('.an-mopt')].find((e) => e.textContent.trim() === ${JSON.stringify(name)})`); };
const fieldsNow = () => q(`return JSON.stringify([...panel.querySelectorAll('.an-rows input[type=text], .an-rows .an-sel')].map((e) => e.tagName === 'INPUT' ? e.value : e.textContent.trim()));`);
const clickTab = (t) => clickSel(`[...panel.querySelectorAll('.an-tab')].find((e) => e.textContent === ${JSON.stringify(t)})`);
const same2 = (what, got, want) => { const a = JSON.stringify(got.map?.((x) => String(x).replace(/\s/g, '')) ?? got), b = JSON.stringify(want.map((x) => String(x).replace(/\s/g, ''))); add(what, a === b, `${a} wanted ${b}`); };
const TABS_OF = { hover: ['End', 'Timing'], press: ['End', 'Timing'], loop: ['End', 'Timing'], scroll: ['Start', 'End', 'Timing'], appear: ['Start', 'Timing'], follow: ['Range', 'Timing'] };
const focusControl = (selector) => q(`const e = panel.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); return 'true';`);
const press = (key) => browser(S, 'press', key);
const popupState = (selector) => q(`const active = document.activeElement, opener = panel.querySelector(${JSON.stringify(selector)});
  const r = pop.getBoundingClientRect();
  return JSON.stringify({ open: !pop.hidden, focused: pop.contains(active) ? active.textContent.trim() : null,
    selected: pop.querySelector('[aria-selected="true"]')?.textContent.trim(), back: active === opener,
    left: r.left, top: r.top, bottom: r.bottom, openerLeft: opener?.getBoundingClientRect().left,
    height: innerHeight, scrolls: pop.scrollHeight > pop.clientHeight });`);
const checkAnimDefault = (key, value) => {
  const selector = `[data-anim="sel"][data-key="${key}"]`;
  focusControl(selector); press('ArrowDown');
  const open = popupState(selector);
  press('Escape');
  const closed = popupState(selector);
  add(`Timing keys: ${key} opens on ${value} and Escape returns focus`,
    open.open && open.selected === value && open.focused === value && !closed.open && closed.back, JSON.stringify([open, closed]));
};

// Open the same popups the mouse uses, from panels whose controls can redraw between key presses.
{
  goto(S, `${BASE}/index.html`); await pause(900);
  q(`const next = structuredClone(fe.model), section = next.sections[1], area = [1, 2, 9, 10];
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 8;
    const { newAnimation } = await import('./src/animations.js');
    const fixtures = [
      { type: 'text', html: '<p>Animation sample</p>', animations: [
        { ...newAnimation('hover'), ease: 'Custom' }, newAnimation('scroll'), newAnimation('appear'), { ...newAnimation('loop'), repeat: '2' },
      ] },
      { type: 'text', standin: 'quote' },
      { type: 'image', src: canvas.toDataURL(), lightbox: true },
      { type: 'accordion', items: [{ title: 'First item', description: 'Item description' }] },
      { type: 'form', fields: [{ kind: 'radio', label: 'Pick one', options: ['First', 'Second'] }] },
      { type: 'map' },
      { type: 'button', label: 'Test button' },
    ];
    section.blocks = fixtures.map((b) => ({ ...b, id: 'popup-' + (b.standin || b.type), layout: { desktop: { area }, mobile: { area } } }));
    fe.load(next); await sleep(350); return 'true';`);
  const clickControl = (selector) => q(`panel.querySelector(${JSON.stringify(selector)}).click(); await sleep(80); return 'true';`);
  const edit = (type, tab = 'Design') => q(`fe.select(null); fe.select(fe.model.sections[1].id, 'popup-${type}');
    await sleep(100); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(150);
    panel.querySelector('[data-btab="${tab}"]').click(); await sleep(100); return 'true';`);
  const checkPopup = (name, selector, value) => {
    focusControl(selector); press('Enter');
    const open = popupState(selector);
    press('Escape');
    const closed = popupState(selector);
    add(`${name} keys: opens on ${value} and Escape returns focus`, open.open && open.focused === value && !closed.open && closed.back, JSON.stringify([open, closed]));
    return open;
  };

  edit('quote');
  clickControl('[data-blend-toggle]');
  const blendWasOpen = q(`return JSON.stringify(!!panel.querySelector('.bp-blend-doc .bp-listbox'));`);
  const appear = checkPopup('Appear', '[data-appear]', 'Site Default');
  const blendClosed = q(`return JSON.stringify(!panel.querySelector('.bp-blend-doc .bp-listbox'));`);
  add('Appear keys: switching from Blend Mode anchors to the redrawn opener',
    blendWasOpen && blendClosed && appear.open && appear.openerLeft > 0 && near(appear.left, appear.openerLeft), JSON.stringify(appear));

  edit('image');
  checkPopup('Lightbox Theme', '[data-image-sel="theme"]', 'Dark Overlay');
  clickControl('[data-fx-nav="list"]'); clickControl('[data-fx-tile="circles"]');
  clickControl('[data-fx-nav="settings"]'); clickControl('[data-fx-group="Motion"]');
  checkPopup('Image Effect Interaction', '[data-fx-sel="interaction"]', 'Mouse');

  edit('accordion');
  checkPopup('Accordion Icon', '[data-acc-menu="icon"]', 'Plus');

  edit('form', 'Content');
  clickControl('[data-ff="list"]'); clickControl('[data-ff="edit:0"]');
  checkPopup('Form option menu', '[data-ff-menu]', 'Add follow-up question');

  edit('map');
  const mapStyle = '[data-shape-act="mapstyle"]';
  focusControl(mapStyle); press('Enter');
  const mapOpen = popupState(mapStyle);
  press('ArrowDown'); press('Enter');
  const mapPicked = popupState(mapStyle);
  add('Map Style keys: opens on the current style, picks the next style and returns focus',
    mapOpen.open && !!mapOpen.selected && mapOpen.selected === mapOpen.focused && !mapPicked.open && mapPicked.back
      && q(`return JSON.stringify(fe.model.sections[1].blocks.find((b) => b.type === 'map').mapStyle != null && panel.querySelector(${JSON.stringify(mapStyle)}).textContent.trim() !== ${JSON.stringify(mapOpen.selected || '')});`),
    JSON.stringify([mapOpen, mapPicked]));

  edit('button');
  const buttonStyle = '[data-bpstyle-toggle]';
  focusControl(buttonStyle); press('ArrowDown');
  const styleBefore = q(`return JSON.stringify(document.activeElement.dataset.bpstyle ?? null);`);
  press('ArrowDown'); press('Enter');
  const styleAfter = q(`return JSON.stringify({ back: document.activeElement.matches('[data-bpstyle-toggle][aria-expanded="false"]'),
    style: fe.model.sections[1].blocks.find((b) => b.type === 'button').buttonStyle });`);
  add('Button Style keys: opens on Primary, picks Secondary and returns focus', styleBefore === 'primary' && styleAfter.back && styleAfter.style === 'secondary', JSON.stringify([styleBefore, styleAfter]));
  press('Enter'); press('Tab');
  add('Button Style keys: Tab reaches Edit Button Styles', q(`return JSON.stringify(document.activeElement.matches('[data-bpstyle-edit]'));`));

  const editTiming = (i) => {
    edit('text', 'Animation');
    clickControl(`[data-anim="open"][data-i="${i}"]`);
    clickControl('[data-anim="tab"][data-v="Timing"]');
  };
  editTiming(1); checkAnimDefault('reduced', 'Play anyway');
  editTiming(2); checkAnimDefault('split', 'None');
  editTiming(3); checkAnimDefault('endAt', 'Rest');

  editTiming(0);
  const ease = '[data-anim="sel"][data-key="ease"]';
  viewport(S, 1600, 400);
  focusControl(ease); press('Enter');
  const opened = popupState(ease);
  add('Ease keys: a taller popup fits the viewport and scrolls',
    opened.open && near(opened.top, 8) && near(opened.bottom, opened.height - 8) && opened.scrolls && opened.focused === 'Custom', JSON.stringify(opened));
  q(`pop.querySelector('[data-an-opt="Spring"]').disabled = true;
     pop.querySelector('[data-an-opt="Ease"]').hidden = true;
     pop.querySelector('[data-an-opt="Custom"]').setAttribute('aria-disabled', 'true'); return 'true';`);
  focusControl(ease); press('Enter');
  const first = popupState(ease).focused;
  press('End'); const last = popupState(ease).focused;
  press('ArrowDown'); const wrapped = popupState(ease).focused;
  press('Escape'); const closed = popupState(ease);
  add('Ease keys: opening and navigation skip disabled and hidden options',
    first === 'In Out' && last === 'Linear' && wrapped === first && !closed.open && closed.back,
    JSON.stringify({ first, last, wrapped, closed }));
  viewport(S, 1600, 1000);
}

// Empty
await fresh();
add('Empty: tabs, Triggers and the prompt', q(`return JSON.stringify(!!byText('Press + to get started') && !!byText('Use a preset or customize') && !!byText('Triggers'));`));
add('Empty: list actions box', nearBox(box(`panel.querySelector('[aria-label="Animation list actions"]')`), [213, 70, 36, 36], 1), box(`panel.querySelector('[aria-label="Animation list actions"]')`));
add('Empty: add box', nearBox(box(`panel.querySelector('[aria-label="Add a new animation"]')`), [260, 70, 36, 36], 1), box(`panel.querySelector('[aria-label="Add a new animation"]')`));
add('Empty: prompt box', nearBox(box(`panel.querySelector('.an-empty')`), [87, 188, 147, 44], 1), box(`panel.querySelector('.an-empty')`));
// Add, then back: nothing is added
await clickSel(act('add'));
add('Picker: Trigger title, no Design tabs', q(`return JSON.stringify(!!byText('Trigger') && !panel.querySelector('[data-btab]'));`));
add('Picker: back button box', nearBox(box(`panel.querySelector('.an-back')`), [11, 5, 16, 46]), box(`panel.querySelector('.an-back')`));
add('Picker: trigger select box', nearBox(box(`panel.querySelector('.an-combo')`), [22, 55, 276, 44]), box(`panel.querySelector('.an-combo')`));
const tb = q(`return JSON.stringify([...panel.querySelectorAll('.an-tile')].map((e) => rel(e)));`);
add('Picker: six tiles, 135 by 106, on their rows', tb.length === 6 && [0, 1, 2, 3, 4, 5].every((i) => nearBox(tb[i], [i % 2 ? 163 : 22, 108 + 112 * Math.floor(i / 2), 135, 106])), JSON.stringify(tb));
add('Picker: tile names', q(`return JSON.stringify([...panel.querySelectorAll('.an-tname')].map((e) => e.textContent).join());`) === F.presets.hover.map((p) => p.name).join(), '');
add('Picker: Start blank box', nearBox(box(`panel.querySelector('.an-foot')`), [0, 447, 320, 55], 2), box(`panel.querySelector('.an-foot')`));
await clickSel(`panel.querySelector('.an-back')`);
add('Add then back adds nothing', (await rows()).length === 0 && q(`return JSON.stringify(!!byText('Press + to get started'));`));
// Trigger menu
await clickSel(act('add'));
await clickSel(act('menu'));
const menu = q(`return JSON.stringify([...panel.querySelectorAll('.an-mopt')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), Math.round(r.width), Math.round(r.height), Math.round(r.left - P0.left), Math.round(r.top - P0.top)]; }));`);
const oM = F.triggerMenu.map((x) => [x.split(' @')[0], ...parseBox(x)]);
add('Trigger menu: six on their boxes', menu.length === 6 && menu.every((m, i) => m[0] === oM[i][0] && m[1] === 89 && m[2] === 92 && near(m[3], oM[i][1] - 578, 1) && near(m[4], oM[i][2] - 301, 1)), JSON.stringify(menu));
await clickSel(`[...panel.querySelectorAll('.an-mopt')][0]`);
focusControl('[data-anim="menu"]'); press('ArrowDown');
const triggerBefore = q(`return JSON.stringify(document.activeElement.dataset.v ?? null);`);
press('End'); press('Enter');
const triggerPicked = q(`return JSON.stringify({ trigger: document.activeElement.textContent.trim(), back: document.activeElement.matches('[data-anim="menu"][aria-expanded="false"]') });`);
add('Trigger menu keys: opens on Hover, picks Follow and returns focus', triggerBefore === 'hover' && triggerPicked.trigger === 'Follow' && triggerPicked.back, JSON.stringify(triggerPicked));
// Each preset's values, by trigger: pick, Edit, read each tab
for (const [trigger, label] of [['hover', 'On Hover'], ['press', 'On Press'], ['loop', 'Loop'], ['scroll', 'On Scroll'], ['appear', 'On Appear'], ['follow', 'Follow']]) {
  await pickTrigger(label);
  const names = q(`return JSON.stringify([...panel.querySelectorAll('.an-tname')].map((e) => e.textContent).join());`);
  add(`${label}: preset names`, names === F.presets[trigger].map((p) => p.name).join(), names);
  let bad = [], tabsSeen = null;
  for (const p of F.presets[trigger]) {
    await clickRadio(p.id, 80);
    await clickSel(act('gear'), 60);
    const tabs = q(`return JSON.stringify([...panel.querySelectorAll('.an-tab')].map((e) => e.textContent));`);
    tabsSeen = tabs;
    const seen = {};
    for (const t of tabs) { await clickTab(t); seen[t] = fieldsNow(); }
    const poseOf = { Start: p.start, End: p.end, Range: p.end };
    for (const t of tabs) if (t !== 'Timing' && seen[t].join() !== poseOf[t].join()) bad.push(`${p.name} ${t}: ${seen[t]}`);
    const wants = ['type', 'when', 'action', 'startPasses', 'endPasses', 'ease', 'custom', 'bounce', 'duration', 'delay', 'iterations', 'screen', 'motion', 'on', 'smoothing', 'radius'].map((k) => p[k]).filter((v) => v != null).map(String);
    const got = seen.Timing;
    for (const w of wants) if (!got.includes(w)) bad.push(`${p.name} Timing ${w} not in ${got}`);
    await clickSel(`panel.querySelector('.an-back')`, 60);
  }
  add(`${label}: all six preset values, tab by tab`, !bad.length, bad.slice(0, 3).join(' ; '));
  add(`${label}: its tabs`, tabsSeen.join() === TABS_OF[trigger].join(), tabsSeen);
  // The row's second line
  await clickSel(`panel.querySelector('.an-back')`, 80);
  const r = await rows();
  add(`${label}: list row`, r.length === 1 && r[0].startsWith(label), r);
  await clickSel(act('remove'), 150);
  await clickSel(act('add'), 120);
}
await clickSel(`panel.querySelector('.an-back')`);

// A tile: a row, one undo, the Edit button on the tile, the tile chosen.
await fresh();
await clickSel(act('add'));
await clickRadio('hover-1', 120);
add('A tile adds one row', (await model()).length === 1 && model()[0].preset === 'hover-1');
add('A tile: Edit button at its box', nearBox(box(`panel.querySelector('.an-gear')`), [115, 114, 36, 36]), box(`panel.querySelector('.an-gear')`));
add('A tile: the block says it has animations', q(`const b = d.querySelector('.fe-block[data-block-id="${id}"] .sqs-block'); return JSON.stringify(b.hasAttribute('data-has-block-animations'));`));
await clickSel(act('gear'));
await pause(2400); // the opening play on the stage (CAP-T15FLOATOPEN1.json) is over: the square at rest
add('Editor: title', q(`return JSON.stringify(!!byText('On Hover') && !panel.querySelector('[data-btab]'));`));
add('Editor: stage and square', nearBox(box(`panel.querySelector('.an-stage')`), [22, 55, 276, 70]) && nearBox(box(`panel.querySelector('.an-stage .an-sq')`), [142, 72, 36, 36]), box(`panel.querySelector('.an-stage')`));
add('Editor: tabs', nearBox(box(`panel.querySelectorAll('.an-tab')[0]`), [22, 136, 138, 36]) && nearBox(box(`panel.querySelectorAll('.an-tab')[1]`), [160, 136, 138, 36]), box(`panel.querySelectorAll('.an-tab')[0]`));
await clickTab('End');
const oEnd = F.views.hoverEnd;
add('End: rows on their boxes', ['Opacity', 'Rotate', 'Scale', 'Offset', 'Skew'].every((n) => { const o = oracleText(oEnd, n), v = box(`byText(${JSON.stringify(n)})`); return near(v[0], o[0]) && near(v[1] + v[3] / 2, o[1] + o[3] / 2, 1.5); }), '');
const fb = q(`return JSON.stringify([...panel.querySelectorAll('.an-box')].map((e) => rel(e)));`);
add('End: field boxes', nearBox(fb[0], [116, 183, 182, 44]) && nearBox(fb[1], [116, 234, 182, 44]) && nearBox(fb[2], [116, 285, 88, 44]) && nearBox(fb[3], [210, 285, 88, 44]) && nearBox(fb[7], [210, 387, 88, 44]), JSON.stringify(fb));
add('End: Preview on the foot', nearBox(box(`panel.querySelector('.an-foot')`), [0, 447, 320, 55], 2), box(`panel.querySelector('.an-foot')`));
add('End: no note on Hover', q(`return JSON.stringify(!panel.querySelector('.an-note'));`));
// The End tab holds the block in its pose; Timing lets go.
const poseNow = () => q(`const b = d.querySelector('.fe-block[data-block-id="${id}"]'), c = W.getComputedStyle(b); return JSON.stringify([c.transform, c.opacity, b.getBoundingClientRect().width]);`);
const hE = F.hoverPoses.hoverEnd;
add('End tab: the block in the End pose', poseNow()[0] === hE[0], poseNow());
add('The panel stays when the block moves', q(`const r = panel.getBoundingClientRect(); return JSON.stringify(r.left > 0);`));
await clickTab('Timing');
add('Timing tab: the pose let go', poseNow()[0] === F.hoverPoses.hoverTiming[0], poseNow());
add('Timing: Spring rows, Bounce, Duration, Delay', fieldsNow().join() === 'Spring,0.3,0.5s,0s', fieldsNow());
// Ease options, on the button
await clickSel(`panel.querySelector('.an-sel')`);
const opt = q(`const b = panel.querySelector('.an-sel').getBoundingClientRect(); return JSON.stringify([...pop.querySelectorAll('[data-an-opt]')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent, r.width, r.height, r.left - b.left, r.top - b.top]; }));`);
add('Ease menu: the ten in order, 144 by 44', opt.map((o) => o[0]).join() === F.options.ease.map((x) => x.split(' @')[0]).join() && opt.every((o) => o[1] === 144 && o[2] === 44), JSON.stringify(opt.slice(0, 2)));
add('Ease menu: at the button', near(opt[0][3], -9, 1) && near(opt[0][4], 0, 1), JSON.stringify(opt[0]));
const pick = async (name) => { await clickSel(`panel.querySelector('.an-sel')`); await clickSel(`[...pop.querySelectorAll('[data-an-opt]')].find((e) => e.textContent === ${JSON.stringify(name)})`); };
await clickSel(`[...pop.querySelectorAll('[data-an-opt]')].find((e) => e.textContent === 'Linear')`);
add('Linear: no Bounce', fieldsNow().join() === 'Linear,0.5s,0s', fieldsNow());
add('An edit moves the row to Custom', model()[0].preset === 'custom', model()[0].preset);
q(`panel.querySelector('[data-anim="sel"][data-key="ease"]').focus(); return 'true';`);
const easeFocus = () => q(`return JSON.stringify({ option: document.activeElement.dataset.anOpt,
  selected: pop.querySelector('[aria-selected="true"]')?.dataset.anOpt, hidden: pop.hidden,
  onEase: document.activeElement.matches('[data-anim="sel"][data-key="ease"]') });`);
browser(S, 'press', 'Enter');
const easeOpen = easeFocus();
browser(S, 'press', 'ArrowDown');
const easeNext = easeFocus();
browser(S, 'press', 'Enter');
const easePicked = easeFocus();
add('Ease keys: Enter focuses Linear, ArrowDown then Enter selects Custom and returns focus',
  !easeOpen.hidden && easeOpen.option === 'Linear' && easeOpen.selected === 'Linear' && easeNext.option === 'Custom'
    && easeNext.selected === 'Linear' && easePicked.hidden && easePicked.onEase && model()[0].ease === 'Custom',
  JSON.stringify([easeOpen, easeNext, easePicked]));
add('Custom: its curve field', fieldsNow().join() === 'Custom,0, 0, 1, 1,0.5s,0s', fieldsNow());
add('Custom: the field box', nearBox(box(`panel.querySelector('.an-cbox')`), [22, 234, 276, 44]), box(`panel.querySelector('.an-cbox')`));
await pick('In Out');
add('In Out: Duration and Delay', fieldsNow().join() === 'In Out,0.5s,0s', fieldsNow());
// Back goes to the picker with a Custom tile; a row off its preset opens on its values.
await clickSel(`panel.querySelector('.an-back')`);
add('Back: a Custom tile, chosen', q(`const t = panel.querySelector('[data-anim-tile="custom"]'); return JSON.stringify(!!t && t.querySelector('input').checked);`));
const cb = box(`panel.querySelector('[data-anim-tile="custom"]')`);
add('Custom tile: above the six, full width', near(cb[0], 22) && near(cb[2], 276) && near(cb[1], 105, 2) && near(cb[3], 96, 2), cb);
const h1 = box(`panel.querySelector('[data-anim-tile="hover-1"]')`);
add('Then the six tiles below it', near(h1[1], 207, 2), h1);
await clickSel(`panel.querySelector('.an-back')`);
await clickSel(`panel.querySelector('.an-open')`);
add('An edited row opens on its values', q(`return JSON.stringify(!!panel.querySelector('.an-editor'));`));
await clickSel(`panel.querySelector('.an-back')`); await clickSel(`panel.querySelector('.an-back')`);
// List row boxes
const rb = q(`const b = panel.querySelector('.an-item'); return JSON.stringify(['.an-open', '.an-rm', '.an-ra', '.an-pv'].map((s) => rel(b.querySelector(s))));`);
add('List row: Open, Remove, Actions, Preview boxes', nearBox(rb[0], [72, 119, 87, 38]) && nearBox(rb[1], [165, 120, 36, 36]) && nearBox(rb[2], [211, 120, 36, 36]) && nearBox(rb[3], [258, 120, 36, 36]), JSON.stringify(rb));
add('List row: name and time', q(`return JSON.stringify(panel.querySelector('.an-open').textContent.trim());`) === 'On Hover0.5s', '');
// Second row, row pitch
await clickSel(act('add')); await clickRadio('hover-1', 80); await clickSel(`panel.querySelector('.an-back')`);
const rb2 = q(`return JSON.stringify(rel(panel.querySelectorAll('.an-item')[1].querySelector('.an-open')));`);
add('Second row 56 lower', near(rb2[1], 175), rb2);
// One undo per pick: the second row goes, and comes back on redo-free reload of the first.
q(`fe.undo(); await sleep(250); return 'true';`);
add('One undo takes a preset row away', (await rows()).length === 1, rows());
// Row and list actions
await clickSel(`panel.querySelector('.an-item .an-ra')`);
const ra = q(`return JSON.stringify([...pop.querySelectorAll('button')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent, e.disabled, Math.round(r.left), Math.round(r.top) - Math.round(panel.getBoundingClientRect().top), r.width, r.height]; }));`);
add('Row actions: Copy and Paste animation, Paste grey', ra[0][0] === 'Copy animation' && ra[1][0] === 'Paste animation' && ra[1][1] === true && ra[0][4] === 144 && ra[0][5] === 44, JSON.stringify(ra));
await clickSel(`pop.querySelector('[data-an-clip="copy"]')`);
await clickSel(`panel.querySelector('[data-anim="listacts"]')`);
const la = q(`return JSON.stringify([...pop.querySelectorAll('button')].map((e) => [e.textContent, e.disabled]));`);
add('List actions: Copy and Paste animations', la.map((x) => x[0]).join() === F.list.listActions.map((x) => x.split(' @')[0]).join() && la[1][1] === false, JSON.stringify(la));
await clickSel(`pop.querySelector('[data-an-clip="paste"]')`);
add('Paste adds the copied row', (await rows()).length === 2, rows());
q(`fe.undo(); await sleep(250); return 'true';`);
// Remove asks nothing and is one undo.
await clickSel(`panel.querySelector('.an-item .an-rm')`);
add('Remove: no question, the row goes', (await rows()).length === 0);
q(`fe.undo(); await sleep(250); return 'true';`);
add('Undo brings the row back', (await rows()).length === 1, rows());

// Duplicate animation, on a row's menu only: a copy right after the row, one undo step, nothing opens.
await fresh();
await clickSel(act('add')); await pickTrigger('On Appear'); await clickRadio('appear-1', 80); await clickSel(`panel.querySelector('.an-back')`);
const depth0 = q(`return JSON.stringify(fe.undoDepth);`);
await clickSel(`panel.querySelector('.an-item .an-ra')`);
add('Row actions: Duplicate animation third', q(`return JSON.stringify([...pop.querySelectorAll('button')][2]?.textContent === 'Duplicate animation');`));
await clickSel(`pop.querySelector('[data-an-clip="duplicate"]')`);
const dup = model();
add('Duplicate: two Appear rows, deep-equal', dup.length === 2 && dup[0].trigger === 'appear' && JSON.stringify(dup[0]) === JSON.stringify(dup[1]), JSON.stringify(dup));
add('Duplicate: one undo step, opens nothing', q(`return JSON.stringify(fe.undoDepth === ${depth0} + 1 && pop.hidden && panel.querySelectorAll('.an-item').length === 2 && !panel.querySelector('.an-editor, .an-picker'));`));
q(`fe.undo(); await sleep(250); return 'true';`);
add('One undo leaves one row', model().length === 1, JSON.stringify(model()));
await clickSel(`panel.querySelector('[data-anim="listacts"]')`);
add('List actions: no Duplicate', q(`return JSON.stringify(!!pop.querySelector('[data-an-clip="copy"]') && !pop.querySelector('[data-an-clip="duplicate"]'));`));

// The load closes the block panel and keeps its last Animation tab in the page, so the tab is opened again when its add
// button is not on screen.
// split appear (ours, not read): 'Hello big world' with Pop, Split Words and a Stagger of 0.1 s. Preview plays its three
// words 0, 0.1 and 0.2 s apart while the block's own box stays still, and leaves the text's HTML as it was; Split None
// plays the block whole and makes no spans.
{ await fresh();
  q(`const next = JSON.parse(JSON.stringify(fe.model)); next.sections[1].blocks.find((b) => b.id === ${JSON.stringify(id)}).html = '<p>Hello big world</p>'; fe.load(next); await sleep(300); fe.select(next.sections[1].id, ${JSON.stringify(id)}); await sleep(120); if (!panel.querySelector('[data-anim="add"]')?.getBoundingClientRect().width) { document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(200); panel.querySelector('[data-btab="Animation"]')?.click(); await sleep(150); } return 'true';`);
  await clickSel(act('add')); await pickTrigger('On Appear'); await clickRadio('appear-1', 80); await clickSel(act('gear'), 300); await clickTab('Timing');
  // Split is the Timing tab's last row, below the panel's fold: scrolled to the panel's middle first, clear of the foot's Save
  // button that stands over the panel's bottom, as the Saved tile is; then back to the top, where Back is pressed next.
  const pickSplit = async (v) => { q(`panel.querySelector('.an-sel[data-key="split"]').scrollIntoView({ block: 'center' }); await sleep(100); return 'true';`); await clickSel(`panel.querySelector('.an-sel[data-key="split"]')`); await clickSel(`[...pop.querySelectorAll('[data-an-opt]')].find((e) => e.textContent === ${JSON.stringify(v)})`); q(`panel.querySelector('.an-back').scrollIntoView({ block: 'nearest' }); await sleep(100); return 'true';`); };
  add('split appear: Timing has Split None, no Stagger yet', q(`const s = panel.querySelector('.an-sel[data-key="split"]'); return JSON.stringify(!!s && s.textContent.trim() === 'None' && !panel.querySelector('[data-afield="stagger"]'));`));
  await pickSplit('Words');
  add('split appear: Split Words shows Stagger 0.05s', q(`return JSON.stringify(panel.querySelector('[data-afield="stagger"]')?.value === '0.05s');`));
  q(`const i = panel.querySelector('[data-afield="stagger"]'); i.value = '0.1'; i.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); return 'true';`);
  const sm = model()[0];
  add('split appear: the row keeps Split Words, Stagger 0.1s', sm?.split === 'Words' && sm?.stagger === '0.1s', JSON.stringify(sm));
  await clickSel(`panel.querySelector('.an-back')`); await clickSel(`panel.querySelector('.an-back')`);
  const play = () => q(`const blk = d.querySelector('.fe-block[data-block-id="${id}"]'), box = blk.querySelector('.sqs-html-content'), was = box.innerHTML; panel.querySelector('.an-pv').click(); const parts = [...box.querySelectorAll('[data-split]')], first = parts.map((p) => p.style.transform), at = parts.map(() => null), t0 = W.performance.now(); let moved = false; await new Promise((res) => { const tick = () => { const t = W.performance.now() - t0; parts.forEach((p, i) => { if (at[i] == null && p.style.transform !== first[i]) at[i] = t; }); if (blk.style.transform) moved = true; if (t < 1700) W.requestAnimationFrame(tick); else res(); }; W.requestAnimationFrame(tick); }); await sleep(200); return JSON.stringify({ words: parts.map((p) => p.textContent), at, moved, same: box.innerHTML === was, left: box.querySelectorAll('[data-split]').length });`);
  const w = play();
  add('split appear: Preview makes 3 word spans', w.words.join() === 'Hello,big,world', JSON.stringify(w));
  add('split appear: they start 0, 0.1 and 0.2 s apart', w.at.length === 3 && w.at.every((x) => x != null) && near((w.at[1] - w.at[0]) / 1000, 0.1, 0.02) && near((w.at[2] - w.at[0]) / 1000, 0.2, 0.02), JSON.stringify(w.at));
  add('split appear: the block box stays still', !w.moved, JSON.stringify(w));
  add('split appear: after the play the HTML is as it was', w.same && w.left === 0, JSON.stringify(w));
  await clickSel(`panel.querySelector('.an-open')`); await clickTab('Timing');
  await pickSplit('None');
  add('split appear: Split None hides Stagger', q(`return JSON.stringify(!panel.querySelector('[data-afield="stagger"]'));`));
  await clickSel(`panel.querySelector('.an-back')`); await clickSel(`panel.querySelector('.an-back')`);
  const n = play();
  add('split appear: Split None makes no spans', n.words.length === 0 && n.same, JSON.stringify(n)); }

// stage ghosts (anim-ghost.js, ours): the editor's stage draws the row's start and end poses as two faint squares, with a
// dotted line between their centres, and names the motion for screen readers. Pure: no page needed.
{ const { poseTransform, ghostsOf, ghostLabel, pathLine } = await import('../app/src/anim-ghost.js');
  const { newAnimation, REST } = await import('../app/src/animations.js');
  const { animEditorHtml } = await import('../app/src/anim-panel.js');
  const hover = newAnimation('hover'); hover.end[4] = '120px';
  const scroll = newAnimation('scroll', 'scroll-1'), appear = newAnimation('appear', 'appear-2');
  const g = ghostsOf(hover), s = ghostsOf(scroll), ap = ghostsOf(appear), l = pathLine(scroll.start, scroll.end, 36);
  add('stage ghosts: poseTransform(REST) is no move, turn, scale or skew', poseTransform(REST) === 'translate(0px, 0px) rotate(0deg) scale(1, 1) skewX(0deg) skewY(0deg)', poseTransform(REST));
  add('stage ghosts: an On Hover row with End Move X 120px goes from translate(0px to translate(120px', g.from.startsWith('translate(0px, 0px) ') && g.to.startsWith('translate(120px, 0px) '), JSON.stringify(g));
  add('stage ghosts: an On Scroll row starts at its Start pose', s.from.startsWith('translate(-25%, 25%) rotate(15deg) ') && s.to.startsWith('translate(0%, 0px) rotate(0deg) '), JSON.stringify(s));
  add('stage ghosts: an On Appear row goes from its Start to rest', ap.from.startsWith('translate(0px, 100%) rotate(-10deg) ') && ap.to === poseTransform(REST), JSON.stringify(ap));
  add('stage ghosts: the dotted line joins the centres, a % move of the 36px square', JSON.stringify(l) === JSON.stringify({ x1: -9, y1: 9, x2: 0, y2: 0 }), JSON.stringify(l));
  add("stage ghosts: ghostLabel of the hover row says 'From 0 px to 120 px'", ghostLabel(hover) === 'From 0 px to 120 px', ghostLabel(hover));
  const turned = { ...hover, end: [...hover.end] }; turned.end[1] = '45°';
  add("stage ghosts: with Rotate 45 it says 'From 0 px to 120 px, turning 45 degrees'", ghostLabel(turned) === 'From 0 px to 120 px, turning 45 degrees', ghostLabel(turned));
  const html = animEditorHtml(hover, 'End');
  add('stage ghosts: the editor stage has two ghosts, its name and a Ghosts switch', (html.match(/class="an-ghost"/g) || []).length === 2 && html.includes('aria-label="From 0 px to 120 px"') && html.includes('role="switch"') && html.includes('translate(120px, 0px)'), html.slice(0, 600));
  add('stage ghosts: an On Scroll editor has the switch with no scrub bar', /data-an-ghosts/.test(animEditorHtml(scroll, 'Start')) && !/data-an-scrub[ >]/.test(animEditorHtml(scroll, 'Start')));
}

// Apply to section (ours, not read): Text A (row 1, col 1) with an On Appear row at Delay 0s, B (row 1, col 7) and C (row 4,
// col 1); a Stagger of 0.15s gives B 0.15s and C 0.3s, A's pose and time otherwise, as one undo step named for it.
{ const { staggerRows } = await import('../app/src/animations.js');
  const blk = (id, area) => ({ id, layout: { desktop: { area } } });
  add('staggerRows: by row, then column, a step more each', JSON.stringify(staggerRows([blk('c', [4, 1, 6, 6]), blk('b', [1, 7, 3, 12]), blk('d', [4, 7, 6, 12])], { trigger: 'appear', delay: '0.2s' }, 0.1).map((x) => [x.block.id, x.row.delay])) === JSON.stringify([['b', '0.3s'], ['c', '0.4s'], ['d', '0.5s']]));
  await fresh();
  await clickSel(act('add')); await pickTrigger('On Appear'); await clickRadio('appear-1', 80); await clickSel(`panel.querySelector('.an-back')`);
  q(`const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1], a = s.blocks.find((b) => b.id === ${JSON.stringify(id)}); a.layout.desktop.area = [1, 1, 3, 6]; a.animations[0].delay = '0s'; const c = JSON.parse(JSON.stringify(a)); delete c.animations; const B = { ...JSON.parse(JSON.stringify(c)), id: 'stag-b' }, C = { ...JSON.parse(JSON.stringify(c)), id: 'stag-c' }; B.layout.desktop.area = [1, 7, 3, 12]; C.layout.desktop.area = [4, 1, 6, 6]; s.blocks.push(C, B); fe.load(next); await sleep(300); fe.select(s.id, ${JSON.stringify(id)}); await sleep(150); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(220); panel.querySelector('[data-btab="Animation"]').click(); await sleep(180); return 'true';`);
  const depth0 = q(`return JSON.stringify(fe.undoDepth);`);
  await clickSel(`panel.querySelector('.an-item .an-ra')`);
  add('Row actions: Apply to section fourth', q(`return JSON.stringify([...pop.querySelectorAll('button')][3]?.textContent === 'Apply to section');`));
  await clickSel(`pop.querySelector('[data-an-clip="section"]')`);
  add('Apply to section: asks for a Stagger, 0.1s to start', q(`const i = pop.querySelector('[data-an-stagger]'); return JSON.stringify(!pop.hidden && !!i && i.value === '0.1' && i.min === '0' && i.max === '2');`));
  q(`pop.querySelector('[data-an-stagger]').value = '0.15'; return 'true';`);
  await clickSel(`pop.querySelector('[data-an-clip="section-go"]')`, 300);
  const st = q(`const s = fe.model.sections[1], r = (bid) => s.blocks.find((b) => b.id === bid).animations || []; return JSON.stringify({ a: r(${JSON.stringify(id)}), b: r('stag-b'), c: r('stag-c'), note: [...document.querySelectorAll('.undo-toast')].map((e) => e.hidden ? '' : e.textContent).join('|'), steps: fe.undoDepth });`);
  const sameBut = (x, a) => x.length === 1 && JSON.stringify({ ...x[0], delay: '0s' }) === JSON.stringify(a[0]);
  add('Apply to section: B at 0.15s, C at 0.3s, as A otherwise', st.a.length === 1 && sameBut(st.b, st.a) && sameBut(st.c, st.a) && st.b[0].delay === '0.15s' && st.c[0].delay === '0.3s', JSON.stringify(st));
  add('Apply to section: one undo step, a note says 2 blocks animated', st.steps === depth0 + 1 && st.note.includes('2 blocks animated'), JSON.stringify([st.steps, depth0, st.note]));
  add('Apply to section: the step is named Apply animation to section', q(`return JSON.stringify(document.querySelector('[aria-label="Undo"]')?.title === 'Undo Apply animation to section');`));
  q(`fe.undo(); await sleep(250); return 'true';`);
  add('Apply to section: one undo leaves only A animated', q(`return JSON.stringify(fe.model.sections[1].blocks.filter((b) => b.animations?.length).map((b) => b.id));`).join() === id, ''); }

// The eye switches a row off and on, one undo step each: an off row keeps its values, shows faded, and is left out of the
// published file's rows; on again, or undo, brings it back as it was.
await fresh();
await clickSel(act('add')); await pickTrigger('On Appear'); await clickRadio('appear-1', 80); await clickSel(`panel.querySelector('.an-back')`);
await clickSel(act('add')); await clickRadio('hover-1', 80); await clickSel(`panel.querySelector('.an-back')`);
const twoRows = model(), eyeDepth = q(`return JSON.stringify(fe.undoDepth);`);
const fileRows = () => q(`const { exportHtml } = await import('./src/render.js'); const m = /const ROWS = (\\{.*?\\}), phone =/s.exec(exportHtml(fe.model, '')); const r = m ? JSON.parse(m[1]) : {}; return JSON.stringify((r[${JSON.stringify(id)}] || []).map((a) => a.trigger));`);
await clickSel(act('eye', '[data-i="0"]'));
const offRows = model();
add('Eye: Appear off, its values kept, one undo step', offRows[0]?.off === true && offRows[1]?.trigger === 'hover' && !offRows[1].off && JSON.stringify({ ...offRows[0], off: undefined }) === JSON.stringify({ ...twoRows[0], off: undefined }) && q(`return JSON.stringify(fe.undoDepth);`) === eyeDepth + 1, JSON.stringify(offRows));
add('Eye: the off row is faded, its eye pressed', q(`const r = panel.querySelectorAll('.an-item'); return JSON.stringify(r[0].classList.contains('is-off') && !r[1].classList.contains('is-off') && r[0].querySelector('.an-eye').getAttribute('aria-pressed') === 'true');`));
same2('Eye: the published file plays only Hover', fileRows(), ['hover']);
await clickSel(act('eye', '[data-i="0"]'));
add('Eye: on again brings Appear back as it was', JSON.stringify(model()) === JSON.stringify(twoRows), JSON.stringify(model()));
same2('Eye: on again, the file plays both', fileRows(), ['appear', 'hover']);
q(`fe.undo(); await sleep(250); return 'true';`);
add('Eye: undo switches it off again', model()[0]?.off === true, JSON.stringify(model()));
q(`fe.undo(); await sleep(250); return 'true';`);
add('Eye: undo again brings Appear back', JSON.stringify(model()) === JSON.stringify(twoRows) && q(`return JSON.stringify(!panel.querySelector('.an-item.is-off'));`), JSON.stringify(model()));

// Typing, scrub and Reset on a field.
await fresh();
await clickSel(act('add')); await clickRadio('hover-1', 80); await clickSel(act('gear')); await clickTab('End');
const typeInto = async (i, text) => { const c = q(`const e = panel.querySelectorAll('.an-box input')[${i}]; e.focus(); e.value = ${JSON.stringify(text)}; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(220); return 'true';`); };
await typeInto(0, '50%');
add('Typed Opacity 50%', fieldsNow()[0] === '50%', fieldsNow());
add('The block shows it', poseNow()[1] === '0.5', poseNow());
q(`fe.undo(); await sleep(220); return 'true';`);
add('One undo for a typed value', fieldsNow()[0] === '100%', fieldsNow());
await typeInto(1, '12');
add('A bare number takes the unit', fieldsNow()[1] === '12°', fieldsNow());
add('Reset is on the fields off their default', q(`return JSON.stringify([...panel.querySelectorAll('.an-box .sc-reset')].map((e) => e.classList.contains('is-on')));`).join() === 'false,true,true,true,false,false,false,false', '');
const rz = q(`const e = panel.querySelectorAll('.an-box .sc-reset'); return JSON.stringify([rel(e[1]), rel(e[2]), rel(e[3])]);`);
add('Reset boxes: 291, 197, 291', near(rz[0][0], 291, 2) && near(rz[1][0], 197, 2) && near(rz[2][0], 291, 2) && rz[0][2] === 16, JSON.stringify(rz));
// Typed without Enter: no Reset yet. Enter takes it, keeps the focus, and Reset can be pressed (CAP-L6RESET.json).
const resetState = (sel) => q(`const f = ${sel}, b = f.closest('.sc-box').querySelector('.sc-reset'), c = getComputedStyle(b), r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return JSON.stringify({ value: f.value, focused: document.activeElement === f, opacity: c.opacity, pointer: c.pointerEvents, onTop: t === b || b.contains(t) });`);
// The edges of a narrow field are scrub zones, so the press goes just inside the left one.
const realType = async (sel, text) => { const c = q(`const r = (${sel}).closest('.sc-box').getBoundingClientRect(); return JSON.stringify([r.left + 16, r.top + r.height / 2]);`); mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(150); browser(S, 'press', 'End'); for (const k of text) browser(S, 'press', k); await pause(150); };
const af = (i) => `panel.querySelectorAll('.an-box input')[${i}]`;
await realType(af(6), '5');
let rs = resetState(af(6));
add('Animation: typed without Enter, no Reset', rs.focused && rs.opacity === '0' && rs.pointer === 'none' && !rs.onTop, JSON.stringify(rs));
browser(S, 'press', 'Enter'); await pause(300);
rs = resetState(af(6));
add('Animation: 0° then 5 is 5°, as read', rs.value === '5°', JSON.stringify(rs));
add('Animation: Enter keeps the focus, Reset can be pressed', rs.focused && rs.opacity === '1' && rs.pointer === 'auto' && rs.onTop, JSON.stringify(rs));
q(`fe.undo(); await sleep(220); return 'true';`);
q(`document.activeElement.blur(); await sleep(100); return 'true';`);
const hover = (sel) => { const c = q(`const r = ${sel}.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`); mouse(S, 'move', c[0], c[1]); return c; };
await clickSel(`panel.querySelectorAll('.an-box input')[1]`); await pause(120);
await clickSel(`panel.querySelectorAll('.an-box .sc-reset')[1]`);
add('Reset goes back to the default', fieldsNow()[1] === '0°', fieldsNow());
const drag = async (sel, dx) => { const c = q(`const r = ${sel}.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`); mouse(S, 'move', c[0], c[1]); await pause(80); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(50); for (let i = 1; i <= 4; i++) { mouse(S, 'move', c[0] + (i * dx) / 4, c[1], { buttons: 1 }); await pause(30); } mouse(S, 'up', c[0] + dx, c[1]); await pause(220); };
await clickSel(`panel.querySelectorAll('.an-box')[1].querySelector('.sc-r')`);
add('A click on the edge changes nothing', fieldsNow()[1] === '0°', fieldsNow());
await drag(`panel.querySelectorAll('.an-box')[1].querySelector('.sc-r')`, 20);
add('20px on Rotate is 8°, as read', fieldsNow()[1] === F.scrub.design20px.Rotate[1], fieldsNow());
await drag(`panel.querySelectorAll('.an-box')[2].querySelector('.sc-r')`, 20);
add('20px on Scale goes on from its value', fieldsNow()[2] === '118%', fieldsNow());
q(`fe.undo(); await sleep(220); return 'true';`);
add('One undo for a drag', fieldsNow()[2] === '110%', fieldsNow());
// Animation's fields show thousands commas; the model keeps the bare number, and a drag goes on from it (CAP-T15CHEAP.json).
await typeInto(4, '2000');
add('End Offset X typed 2000 shows 2,000px, as read', fieldsNow()[4] === '2,000px', fieldsNow());
await typeInto(1, '2000');
add('End Rotate typed 2000 shows 2,000°, as read', fieldsNow()[1] === '2,000°', fieldsNow());
await drag(`panel.querySelectorAll('.an-box')[4].querySelector('.sc-r')`, 20);
add('A drag on from 2,000px is pulled to 1,000px (inferred, as Design: CAP-T15FIELDENDS.json)', fieldsNow()[4] === '1,000px', fieldsNow());
// A drag stops at the bar's ends on Animation's fields, the focus left on the input with the caret at its end (CAP-T15FIELDS2.json, read twice;
// Rotate in CAP-Y2BAR.json, R1 and R2).
// Opacity goes by its left edge: from its right one, 50px on is over the page's frame, which takes the let-go.
for (const [i, from, dx, want, edge] of [[0, '95', 50, '100%', 'sc-l'], [1, '350', 50, '360°', 'sc-l'], [1, '-350', -50, '-360°', 'sc-l'], [2, '190', 50, '200%'], [3, '10', -50, '0%'], [4, '990', 50, '1,000px'], [5, '-990', -50, '-1,000px'], [6, '55', 50, '60°']]) {
  await typeInto(i, from);
  await drag(`panel.querySelectorAll('.an-box')[${i}].querySelector('.${edge || 'sc-r'}')`, dx);
  const f = q(`const e = panel.querySelectorAll('.an-box input')[${i}]; return JSON.stringify({ v: e.value, focused: document.activeElement === e, caret: e.selectionStart === e.value.length });`);
  add(`Animation field ${i}: ${from} dragged ${dx}px stops at ${want}, focused, as read`, f.v === want && f.focused && f.caret, JSON.stringify(f));
}
// Cmd+Z with typing not yet taken is the page's undo: the typing goes, the last change is undone, the field keeps the focus (CAP-T15FIELDS3.json, read twice).
await typeInto(0, '50');
const rotTaken = fieldsNow()[1];
await realType(af(1), '25');
const typedNow = q(`return JSON.stringify(document.activeElement === panel.querySelectorAll('.an-box input')[1] && document.activeElement.value);`);
browser(S, 'press', 'Meta+z'); await pause(350);
const zNow = q(`const e = panel.querySelectorAll('.an-box input')[1]; return JSON.stringify({ rotate: e.value, opacity: panel.querySelectorAll('.an-box input')[0].value, focused: document.activeElement === e, caret: e.selectionStart === e.value.length });`);
add('Cmd+Z with 25 typed in Rotate: the typing goes and Opacity 50% is undone, the focus stays, as read', typedNow && String(typedNow).includes('25') && zNow.rotate === rotTaken && zNow.opacity === '100%' && zNow.focused && zNow.caret, JSON.stringify([rotTaken, typedNow, zNow]));
q(`document.activeElement.blur(); await sleep(100); return 'true';`);
await clickTab('Timing');
await drag(`panel.querySelectorAll('.an-box')[1].querySelector('.sc-r')`, 40);
add('40px on Duration is 2.1s, as read', fieldsNow().includes(F.scrub.duration40px[1]), fieldsNow());
// The scrub and Reset on the Design tab's transforms.
await fresh();
q(`panel.querySelector('[data-btab="Design"]').click(); await sleep(220); return 'true';`);
const dv = (k) => q(`return JSON.stringify(String(parseFloat(panel.querySelector('input[data-design="${k}"]').value.replace(/,/g, ''))));`);
const dbox = (k) => `panel.querySelector('input[data-design="${k}"]').closest('.bp-box')`;
for (const [k, name, want] of [['rotate', 'Rotate', '8'], ['sx', 'ScaleX', '108'], ['tx', 'OffsetX', '8']]) {
  await drag(`${dbox(k)}.querySelector('.sc-r')`, 20);
  add(`Design ${name}: 20px, as read`, dv(k) === want && parseFloat(F.scrub.design20px[name][1]) === Number(want), dv(k));
}
await drag(`${dbox('opacity')}.querySelector('.sc-r')`, 20);
add('Design Opacity stays at its top', dv('opacity') === '100', dv('opacity'));
add('Design: a rule follows the drag', q(`const b = d.querySelector('.fe-block[data-block-id="${id}"]'); return JSON.stringify(W.getComputedStyle(b).transform !== 'none');`));
await clickSel(`${dbox('rotate')}.querySelector('input')`); await pause(120);
await clickSel(`${dbox('rotate')}.querySelector('.sc-reset')`);
add('Design Reset: back to 0', dv('rotate') === '0', dv('rotate'));
q(`fe.undo(); await sleep(220); return 'true';`);
add('Design Reset: one undo', dv('rotate') === '8', dv('rotate'));
const dIn = `${dbox('ty')}.querySelector('input')`;
await realType(dIn, '5');
rs = resetState(dIn);
add('Design: typed without Enter, no Reset', rs.opacity === '0' && rs.pointer === 'none' && !rs.onTop, JSON.stringify(rs));
browser(S, 'press', 'Enter'); await pause(300);
rs = resetState(dIn);
add('Design: Enter keeps the focus, Reset can be pressed', rs.focused && rs.opacity === '1' && rs.pointer === 'auto' && rs.onTop, JSON.stringify(rs));
// A drag stops at the bar's ends: Scale 0 and 200%, Offset 1,000px, Skew 60° (CAP-T15CHEAP.json past).
const setD = (k, text) => q(`const e = panel.querySelector('input[data-design="${k}"]'); e.focus(); e.value = ${JSON.stringify(text)}; e.dispatchEvent(new Event('change', { bubbles: true })); e.blur(); await sleep(220); return 'true';`);
const dFocused = (k) => q(`return JSON.stringify(document.activeElement === panel.querySelector('input[data-design="${k}"]'));`);
for (const [k, from, dx, want] of [['sx', '190', 50, '200'], ['sy', '10', -50, '0'], ['tx', '990', 50, '1000'], ['ty', '-990', -50, '-1000'], ['kx', '55', 50, '60'], ['ky', '-55', -50, '-60']]) {
  setD(k, from);
  await drag(`${dbox(k)}.querySelector('.sc-r')`, dx);
  add(`Design ${k}: ${from} dragged ${dx}px stops at ${want}, as read`, dv(k) === want && dFocused(k), `${dv(k)} focused ${dFocused(k)}`);
}
add('Design Offset Y shows -1,000px', q(`return JSON.stringify(panel.querySelector('input[data-design="ty"]').value);`) === '-1,000px', '');
// Cmd+Z with the focus left in the field after a drag: the value goes back, the focus stays, caret at the end (CAP-T15CHEAP.json undo).
const rot0 = dv('rotate');
setD('rotate', '10');
await drag(`${dbox('rotate')}.querySelector('.sc-l')`, 50); // from the left edge, so the pointer stays over the panel
const rf = () => q(`const e = panel.querySelector('input[data-design="rotate"]'); return JSON.stringify({ v: e.value, focused: document.activeElement === e, caret: e.selectionStart });`);
let u = rf();
add('Design Rotate 10 dragged 50px is 30°, focused', u.v === '30°' && u.focused, JSON.stringify(u));
browser(S, 'press', 'Meta+z'); await pause(250);
u = rf();
add('Cmd+Z in the field: 10°, the focus stays, caret 3, as read', u.v === '10°' && u.focused && u.caret === 3, JSON.stringify(u));
browser(S, 'press', 'Meta+z'); await pause(250);
u = rf();
add('A second Cmd+Z: the value before the typing, focus stays, as read', u.v === `${rot0}°` && u.focused, JSON.stringify(u));
// A value typed past an end is kept as typed, and a drag moves it from the bar's end (CAP-T15FIELDENDS.json, F1 and F2 alike).
const E = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T15FIELDENDS.json', import.meta.url), 'utf8')).reads;
const dshow = (k) => q(`return JSON.stringify(panel.querySelector('input[data-design="${k}"]').value);`);
for (const [k, from, dx, read] of [['rotate', '400', 20, 'rotate 400 +20'], ['rotate', '400', -20, 'rotate 400 -20'], ['sx', '900', -20, 'scale 900 -20'], ['tx', '5000', 20, 'offset 5000 +20']]) {
  setD(k, from);
  const was = dshow(k), from1 = E[`F1 ${read}`].from;
  add(`Design ${k} typed ${from} shows ${from1}, as read`, was === from1 && E[`F2 ${read}`].from === from1, was);
  await drag(`${dbox(k)}.querySelector('.sc-l')`, dx);
  const want = E[`F1 ${read}`].after;
  add(`Design ${k} ${from} dragged ${dx}px is ${want}, as read`, dshow(k) === want && E[`F2 ${read}`].after === want, dshow(k));
}
// Cmd+Z with typing not yet taken in a Design field: the page's undo; the typing stays, focused, caret at its end.
setD('opacity', '50');
await clickSel(`${dbox('rotate')}.querySelector('input')`); await pause(120);
q(`panel.querySelector('input[data-design="rotate"]').select(); return 'true';`);
for (const k of '33') browser(S, 'press', k);
await pause(150);
const drows = () => q(`const v = (k) => panel.querySelector('input[data-design="' + k + '"]').value; const a = document.activeElement; return JSON.stringify({ Opacity: v('opacity'), Rotate: v('rotate'), Offset: v('tx'), focus: a?.dataset?.design === 'rotate' ? { value: a.value, caret: a.selectionStart } : null });`);
const same = (o, r) => o.Opacity === r.Opacity[0] && o.Rotate === r.Rotate[0] && o.Offset === r.Offset[0] && o.focus?.value === r.focus.value && o.focus?.caret === r.focus.caret;
browser(S, 'press', 'Meta+z'); await pause(300);
u = drows();
add('Cmd+Z with typing untaken: Opacity 100%, 33 kept and focused, as read', same(u, E['F1 after Cmd+Z']) && same(u, E['F2 after Cmd+Z']), JSON.stringify(u));
browser(S, 'press', 'Meta+z'); await pause(300);
u = drows();
add('A second Cmd+Z: Offset 5,000px, 33 still kept, as read', same(u, E['F1 after 2nd Cmd+Z']) && same(u, E['F2 after 2nd Cmd+Z']), JSON.stringify(u));
browser(S, 'press', 'Enter'); await pause(300);
u = drows();
add('Enter takes the kept 33: Rotate 33° (inferred)', u.Rotate === '33°' && u.Offset === '5,000px', JSON.stringify(u));

// On Scroll's stage plays by scroll (ours, not read): the wheel over it moves the square by progress, and after Back an
// editor opened again starts at rest and from 0.
await fresh();
await clickSel(act('add')); await pickTrigger('On Scroll'); await clickRadio('scroll-1', 80); await clickSel(act('gear'), 1800);
const sqNow = `const sq = panel.querySelector('.an-editor .an-stage .an-sq'); return JSON.stringify([sq.style.transform, sq.style.translate, sq.style.opacity].join('|'));`;
const wheel = (dy) => q(`const st = panel.querySelector('.an-editor .an-stage'), r = st.getBoundingClientRect(); st.dispatchEvent(new WheelEvent('wheel', { deltaY: ${dy}, clientX: r.left + 10, clientY: r.top + 10, bubbles: true, cancelable: true })); ${sqNow}`);
const rest0 = q(sqNow), w1 = wheel(150), w2 = wheel(150), w3 = wheel(-150);
add('On Scroll stage: the wheel plays the pose by progress', rest0 === '||' && w1 !== '||' && w2 !== w1 && w3 === w1, JSON.stringify([rest0, w1, w2, w3]));
await clickSel(`panel.querySelector('.an-back')`);
const backOn = q(`return JSON.stringify(!panel.querySelector('.an-editor') && !!panel.querySelector('.an-picker'));`);
await clickSel(act('gear'), 60);
const rest1 = q(sqNow), again = wheel(150);
add('On Scroll stage: after Back it is at rest and starts from 0', backOn && rest1 === '||' && again === w1, JSON.stringify([backOn, rest1, again]));

// stage scrub: a timed row's stage has a scrub bar under it (ours, not read), from the start of the Delay to the end of the
// Duration. Half way the square is between rest and End and the time reads 0.5s; End puts it at its End (Grow's scale
// squared); Escape at rest. Nothing is written.
await fresh();
await clickSel(act('add')); await clickRadio('hover-1', 120); await clickSel(act('gear'), 60);
await clickTab('Timing');
q(`const e = panel.querySelector('[data-afield="duration"]'); e.focus(); e.value = '1s'; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150); e.blur(); return 'true';`);
await pause(2400); // the opening play is over
{ const stored0 = JSON.stringify(model()), rest2 = q(sqNow);
const scrubAt = (v) => q(`const b = panel.querySelector('.an-editor [data-an-scrub]'); if (!b) return JSON.stringify(null); b.value = '${v}'; b.dispatchEvent(new Event('input', { bubbles: true })); await sleep(50); return JSON.stringify({ max: b.max, at: panel.querySelector('[data-an-scrub-at]').textContent });`);
const half = scrubAt(0.5), halfPose = q(sqNow);
q(`panel.querySelector('.an-editor [data-an-scrub]').focus(); return 'true';`);
browser(S, 'press', 'End'); await pause(150);
const endAt = q(`return JSON.stringify(panel.querySelector('[data-an-scrub-at]').textContent);`), endPose = q(sqNow);
add('stage scrub: half way reads 0.5s, between rest and End', !!half && half.max === '1' && half.at === '0.5s' && rest2 === '||' && halfPose !== '||' && halfPose !== endPose, JSON.stringify([half, rest2, halfPose, endPose]));
add('stage scrub: End puts the square at its End pose', endAt === '1s' && /scale\(1\.21, 1\.21\)/.test(endPose) && /rotate\(0deg\)/.test(endPose), JSON.stringify([endAt, endPose]));
q(`panel.querySelector('.an-editor [data-an-scrub]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(50); return 'true';`);
const escPose = q(sqNow), escAt = q(`return JSON.stringify(panel.querySelector('[data-an-scrub-at]')?.textContent ?? null);`);
add('stage scrub: Escape puts it at rest, and nothing is stored', escPose === '||' && escAt === '0s' && JSON.stringify(model()) === stored0, JSON.stringify([escPose, escAt, JSON.stringify(model()) === stored0])); }

// The other triggers' Timing rows.
await fresh();
q(`panel.querySelector('[data-btab="Animation"]').click(); await sleep(200); return 'true';`);
await clickSel(act('add')); await pickTrigger('On Scroll'); await clickRadio('scroll-1', 80); await clickSel(act('gear')); await clickTab('Timing');
const labels = () => q(`return JSON.stringify([...panel.querySelectorAll('.an-rows .an-l')].map((e) => e.textContent));`);
add('On Scroll Passes: its rows', labels().join() === 'When,Action,Start,Passes,End,Passes,Ease,Iterations', labels());
add('On Scroll: Scroll to preview is a live button', q(`const b = panel.querySelector('.an-footbtn'); return JSON.stringify(!b.disabled && b.dataset.anim === 'play' && b.textContent === 'Scroll to preview');`));
add('On Scroll: edges chosen Top and Bottom', q(`return JSON.stringify([...panel.querySelectorAll('.an-edge.is-on')].map((e) => e.getAttribute('aria-label')));`).join() === 'Top,Bottom', '');
const pressed = () => q(`return JSON.stringify([...panel.querySelectorAll('.an-edge')].map((e) => e.getAttribute('aria-pressed') === String(e.classList.contains('is-on')) ? e.getAttribute('aria-pressed') : 'x'));`);
await clickSel(`panel.querySelector('[data-anim="edge"][data-key="startEdge"][data-v="Middle"]')`);
add('Start edge Middle: the Middle button reads as pressed', pressed().join() === 'false,true,false,false,false,true', pressed());
await clickSel(`panel.querySelector('[data-anim="edge"][data-key="startEdge"][data-v="Top"]')`);
add('Edge buttons: boxes as read', (() => { const o = F.views.scrollPasses.c.filter((x) => /\|(Top|Middle|Bottom)\|/.test(x)).map((x) => x.split('|').pop().split(',').map(Number)); const v = q(`return JSON.stringify([...panel.querySelectorAll('.an-edge')].map((e) => rel(e)));`); return o.length === 6 && v.length === 6 && v.every((b, i) => nearBox(b, o[i], 2)); })());
const pickAt = async (n, name) => { await clickSel(`panel.querySelectorAll('.an-sel')[${n}]`); await clickSel(`[...pop.querySelectorAll('[data-an-opt]')].find((e) => e.textContent === ${JSON.stringify(name)})`); };
await clickSel(`panel.querySelectorAll('.an-sel')[1]`);
add('Action: the five', q(`return JSON.stringify([...pop.querySelectorAll('[data-an-opt]')].map((e) => e.textContent));`).join() === F.options.action.map((x) => x.split(' @')[0]).join(), '');
await clickSel(`[...pop.querySelectorAll('[data-an-opt]')].find((e) => e.textContent === 'Enters')`);
add('On Scroll Enters: its rows', labels().join() === 'When,Action,Start,End,Ease,Iterations', labels());
await pickAt(1, 'Custom');
add('On Scroll Custom: its rows', labels().join() === 'When,Action,Top Inset,Bottom Inset,Start,Passes,End,Passes,Ease,Iterations', labels());
await clickSel(`panel.querySelectorAll('.an-sel')[2]`);
add('Crossing: the six', q(`return JSON.stringify([...pop.querySelectorAll('[data-an-opt]')].map((e) => e.textContent));`).join() === F.options.crossing.map((x) => x.split(' @')[0]).join(), '');
await clickSel(`[...pop.querySelectorAll('[data-an-opt]')].find((e) => e.textContent === 'Cover')`);
add('Crossing: a pick shows', fieldsNow().includes('Cover'), fieldsNow());
await clickTab('Start');
add('On Scroll Start: the note', q(`return JSON.stringify(panel.querySelector('.an-note')?.textContent);`) === 'Values are relative to design settings', '');
add('On Scroll Start: the block in the Start pose', poseNow()[0] === F.poses.scroll1.Start[0][0], poseNow());
await clickSel(`panel.querySelector('.an-back')`);
await pickTrigger('On Appear'); await clickRadio('appear-3', 80); await clickSel(act('gear')); await clickTab('Timing');
add('On Appear: its rows, then our Split on a Text block', labels().join() === 'Ease,Bounce,Duration,Delay,When,Edge,Passes Screen,Split', labels());
await clickTab('Start');
add('On Appear Start: the block in the Start pose', poseNow()[0] === F.poses.appear3.Start[0][0] && poseNow()[1] === F.poses.appear3.Start[0][1], poseNow());
await clickSel(`panel.querySelector('.an-back')`);
await pickTrigger('Follow'); await clickRadio('follow-1', 80); await clickSel(act('gear')); await clickTab('Timing');
add('Follow: its rows', labels().join() === 'Motion,On,Smoothing,Radius,Bounce,Snap Back', labels());
add('Follow: Snap Back on', q(`return JSON.stringify(panel.querySelector('[data-afield="snap"]').checked);`));
await clickTab('Range');
add('Follow Range: its fields and note', fieldsNow().join() === F.poses.follow1.Range[1].join() && !!q(`return JSON.stringify(!!panel.querySelector('.an-note'));`), fieldsNow());
add('Follow Range: the block moved by its offset', q(`const b = d.querySelector('.fe-block[data-block-id="${id}"]'); return JSON.stringify(W.getComputedStyle(b).translate);`) === F.poses.follow1.Range[0][2], '');
await clickSel(`panel.querySelector('.an-back')`);
await pickTrigger('Loop'); await clickRadio('loop-2', 80); await clickSel(act('gear')); await clickTab('Timing');
add('Loop: its rows, then our Repeat and Pause on hover', labels().join() === 'Type,Ease,Duration,Delay,Repeat,Wait between rounds,Pause on hover', labels());
await clickSel(`panel.querySelector('.an-sel')`);
add('Type: Ping Pong and Continuous', q(`return JSON.stringify([...pop.querySelectorAll('[data-an-opt]')].map((e) => e.textContent));`).join() === F.options.type.map((x) => x.split(' @')[0]).join(), '');
await clickSel(`[...pop.querySelectorAll('[data-an-opt]')][1]`);
await clickTab('End');
add('Loop End: the block in its pose', poseNow()[0] === F.poses.loop2.End[0][0], poseNow());
await clickSel(`panel.querySelector('.an-back')`);
// Start blank: each trigger's values.
for (const [t, label] of [['hover', 'On Hover'], ['press', 'On Press'], ['loop', 'Loop'], ['scroll', 'On Scroll'], ['appear', 'On Appear'], ['follow', 'Follow']]) {
  q(`fe.select(fe.model.sections[1].id, ${JSON.stringify(id)}); await sleep(60); return 'true';`);
  await clickSel(`panel.querySelector('.an-back') || panel.querySelector('[data-anim="add"]')`, 120);
  if (q(`return JSON.stringify(!!panel.querySelector('.an-list'));`)) await clickSel(act('add'));
  await pickTrigger(label);
  await clickSel(act('blank'));
  await clickTab('Timing');
  const got = fieldsNow(), want = Object.values(F.blank[t]).filter((v) => typeof v === 'string');
  add(`${label}: Start blank's values`, want.every((w) => got.includes(w)), `${got} / ${want}`);
  await clickSel(`panel.querySelector('.an-back')`);
  add(`${label}: blank shows a Custom tile`, q(`return JSON.stringify(!!panel.querySelector('[data-anim-tile="custom"]'));`));
  await clickSel(`panel.querySelector('.an-back')`);
  await clickSel(`panel.querySelector('.an-item:last-child .an-rm')`);
}

// The Custom ease's graph (ours, not read): from In Out it starts on In Out's four numbers; a drag on a handle is one undo
// step and a key on a focused handle moves it 0.01.
await fresh();
await clickSel(act('add')); await clickRadio('hover-1', 600); await clickSel(act('gear')); await clickTab('Timing');
await pick('In Out'); await pick('Custom');
const cbox = () => q(`return JSON.stringify(panel.querySelector('input[data-afield="custom"]').value);`);
add('Custom from In Out: In Out\'s numbers, and a graph with two handles', cbox() === '0.816, 0.037, 0.184, 0.966' && q(`return JSON.stringify(panel.querySelectorAll('.an-cgraph .an-ch').length === 2);`), cbox());
{ const [h, to] = q(`const h = panel.querySelector('.an-ch[data-ch="0"]').getBoundingClientRect(), g = panel.querySelector('.an-cgraph svg').getBoundingClientRect(); return JSON.stringify([[h.left + h.width / 2, h.top + h.height / 2], [g.left + g.width / 2, g.top]]);`);
  const depth = q(`return JSON.stringify(fe.undoDepth);`);
  mouse(S, 'move', h[0], h[1]); await pause(60); mouse(S, 'down', h[0], h[1], { buttons: 1 }); await pause(40);
  for (let k = 1; k <= 6; k++) { mouse(S, 'move', h[0] + (to[0] - h[0]) * k / 6, h[1] + (to[1] - h[1]) * k / 6, { buttons: 1 }); await pause(30); }
  mouse(S, 'up', to[0], to[1]); await pause(300);
  add('Custom graph: a drag of the first handle to the middle-top stores 0.5, 1', cbox() === '0.5, 1, 0.184, 0.966' && model()[0].custom === '0.5, 1, 0.184, 0.966' && q(`return JSON.stringify(fe.undoDepth);`) === depth + 1, `${cbox()} / ${model()[0].custom}`); }
q(`fe.undo(); await sleep(250); return 'true';`);
add('Custom graph: one undo takes the drag back', cbox() === '0.816, 0.037, 0.184, 0.966' && model()[0].custom === '0.816, 0.037, 0.184, 0.966', `${cbox()} / ${model()[0].custom}`);
q(`panel.querySelector('.an-ch[data-ch="1"]').focus(); return 'true';`);
browser(S, 'press', 'ArrowRight'); await pause(250);
add('Custom graph: ArrowRight on the second handle moves its x 0.01', cbox() === '0.816, 0.037, 0.194, 0.966' && model()[0].custom === '0.816, 0.037, 0.194, 0.966', cbox());

// Preview: frames against the oracle's, for each ease.
const sample = (play, ms, sel = `d.querySelector('.fe-block[data-block-id="${id}"]')`) => q(`const el = ${sel}, win = el.ownerDocument.defaultView, out = []; const t0 = win.performance.now(); ${play} await new Promise((res) => { const tick = () => { const t = win.performance.now() - t0; const s = win.getComputedStyle(el); out.push([Math.round(t), s.transform, s.opacity, el.getAttribute('data-m-id') ? 1 : 0]); if (t < ${ms}) win.requestAnimationFrame(tick); else res(); }; win.requestAnimationFrame(tick); }); return JSON.stringify(out);`);
const scale = (s) => { const m = /matrix\(([\d.e-]+)/.exec(s); return m ? Number(m[1]) : 1; };
await fresh();
await clickSel(act('add')); await clickRadio('hover-1', 1600);
const setEase = (e) => q(`const next = JSON.parse(JSON.stringify(fe.model)); const r = next.sections[1].blocks.find((b) => b.id === ${JSON.stringify(id)}).animations[0]; r.ease = ${JSON.stringify(e)}; r.bounce = '0.3'; r.duration = '0.5s'; fe.load(next); await sleep(300); fe.select(next.sections[1].id, ${JSON.stringify(id)}); await sleep(120); return 'true';`);
await clickSel(`panel.querySelector('.an-back')`);
for (const name of ['Spring .3', 'Ease', 'In Out', 'In Back', 'Out Back', 'In Out Back', 'In', 'Out', 'Linear']) {
  setEase(name.replace(' .3', ''));
  q(`if (!panel.querySelector('.an-item')) { document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(200); panel.querySelector('[data-btab="Animation"]')?.click(); await sleep(150); } return 'true';`);
  const fr = sample(`panel.querySelector('.an-pv').click();`, 560);
  const ours = fr.filter((x) => x[1] !== 'none').map((x) => [x[0], (scale(x[1]) - 1) / 0.1]);
  const at = (t) => { const a = ours.filter((x) => x[0] <= t).pop(), b = ours.find((x) => x[0] >= t); if (!a || !b) return null; return a[1] + (b[1] - a[1]) * (b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0])); };
  // Each side's start is known to a frame or so: take the best lag within 30 ms. An oracle point
  // before our first frame isn't compared, if that frame came in the first 40 ms. Any other point
  // with no frame of ours around it is a miss: a preview that never moves, or stops early, has none.
  const first = ours[0]?.[0];
  const worstAt = (lag) => Math.max(...F.curves[name].map(([t, v]) => { const o = at(t + lag); if (o != null) return Math.abs(o - v); return first <= 40 && t + lag < first ? 0 : Infinity; }));
  const worst = Math.min(...[-30, -20, -10, 0, 10, 20, 30].map(worstAt));
  add(`Preview, ${name}: the curve within .08`, worst <= 0.08, `${worst.toFixed(3)} (${ours.length} frames of ours, ${ours[0]?.[0] ?? '-'}..${ours.at(-1)?.[0] ?? '-'} ms)`);
}
setEase('Spring');
q(`if (!panel.querySelector('.an-item')) { document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(200); panel.querySelector('[data-btab="Animation"]')?.click(); await sleep(150); } return 'true';`);
const fw = sample(`panel.querySelector('.an-pv').click();`, 1800);
const m0 = fw.find((x) => x[3] === 1)?.[0] ?? 0, backAt = fw.find((x) => x[0] > m0 + 620 && Math.abs(scale(x[1]) - 1.1) > 0.002)?.[0], endAt = fw.find((x) => x[0] > m0 + 620 && x[3] === 0)?.[0];
add('Preview: turns back 1 s in (.5s run, .5s hold)', backAt != null && near(backAt - m0, F.preview.backStartsMs - F.preview.startMs, 70), backAt - m0);
add('Preview: the block is itself again after', fw.at(-1)[1] === 'none' && endAt != null, fw.at(-1));
add('Preview: leaves no inline style', q(`return JSON.stringify(!d.querySelector('.fe-block[data-block-id="${id}"]').getAttribute('style'));`));
// The page in preview mode: Look on Hover, Grow on Press.
await fresh();
await clickSel(act('add')); await clickRadio('hover-3', 80); await clickSel(`panel.querySelector('.an-back')`); await clickSel(act('add')); await pickTrigger('On Press'); await clickRadio('press-1', 900);
q(`document.getElementById('preview').click(); await sleep(450); return 'true';`);
const rc0 = q(`const b = d.querySelector('.fe-block[data-block-id="${id}"]'), r = b.getBoundingClientRect(), f = fr.getBoundingClientRect(); return JSON.stringify([f.left + r.left + r.width / 2, f.top + r.top + r.height / 2]);`);
const blockState = () => q(`const c = W.getComputedStyle(d.querySelector('.fe-block[data-block-id="${id}"]')); return JSON.stringify(c.transform);`);
mouse(S, 'move', rc0[0], rc0[1]); await pause(600);
const Hv = /matrix\(([\d.e-]+), ([\d.e-]+), ([\d.e-]+), ([\d.e-]+)/.exec(blockState());
add('Preview mode: Hover goes to its End', Hv && near(Math.hypot(+Hv[1], +Hv[2]), Math.hypot(0.837, 0.0744), 0.03), blockState());
mouse(S, 'down', rc0[0], rc0[1], { buttons: 1 }); await pause(600);
add('Preview mode: a press goes to Press End', near(scale(blockState()), 1.1, 0.01), blockState());
mouse(S, 'up', rc0[0], rc0[1]); await pause(600);
add('Preview mode: up comes back to Hover End', near(scale(blockState()), 0.836, 0.03), blockState());
mouse(S, 'move', 1500, 900); await pause(600);
add('Preview mode: leaving goes back', blockState() === 'none', blockState());
q(`document.getElementById('preview').click(); await sleep(350); return 'true';`);
// press stays: Stay after press on an On Press row (anim-press-toggle.js). A press and let go keeps the End pose and
// aria-pressed true; the next press plays back to rest, aria-pressed false. With the switch off, letting go comes back.
{
  await fresh();
  await clickSel(act('add')); await pickTrigger('On Press'); await clickRadio('press-1', 900);
  await clickSel(act('gear')); await clickTab('Timing');
  await clickSel(`panel.querySelector('[data-afield="stay"]').closest('.sp-switch')`, 350);
  add('press stays: the Timing switch writes the row', (await model())[0]?.stay === true, JSON.stringify(model()));
  const setRow = (stay) => q(`const next = JSON.parse(JSON.stringify(fe.model)), b = next.sections[1].blocks.find((x) => x.id === ${JSON.stringify(id)}); b.animations[0].end = ['100%', '0°', '120%', '120%', '0px', '0px', '0°', '0°']; b.animations[0].stay = ${stay}; fe.load(next); await sleep(350); return 'true';`);
  const at = () => q(`const b = d.querySelector('.fe-block[data-block-id="${id}"]'), r = b.getBoundingClientRect(), f = fr.getBoundingClientRect(); return JSON.stringify([f.left + r.left + r.width / 2, f.top + r.top + r.height / 2]);`);
  const now = () => q(`const b = d.querySelector('.fe-block[data-block-id="${id}"]'); return JSON.stringify({ t: W.getComputedStyle(b).transform, pressed: b.getAttribute('aria-pressed') });`);
  const click = async (c) => { mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(60); mouse(S, 'up', c[0], c[1]); await pause(900); };
  await setRow(true);
  q(`document.getElementById('preview').click(); await sleep(450); return 'true';`);
  let c = at(); mouse(S, 'move', c[0], c[1]); await pause(200);
  await click(c);
  const held = now();
  add('press stays: after let go the block stays at scale 1.2', near(scale(held.t), 1.2, 0.01), JSON.stringify(held));
  add('press stays: aria-pressed is true', held.pressed === 'true', JSON.stringify(held));
  await click(c);
  const back = now();
  add('press stays: the next press plays back to scale 1', back.t === 'none' && back.pressed === 'false', JSON.stringify(back));
  q(`document.getElementById('preview').click(); await sleep(350); return 'true';`);
  await setRow(false);
  q(`document.getElementById('preview').click(); await sleep(450); return 'true';`);
  c = at(); mouse(S, 'move', c[0], c[1]); await pause(200);
  mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(600);
  const down = now();
  mouse(S, 'up', c[0], c[1]); await pause(900);
  const off = now();
  add('press stays: switch off, held down it plays, let go it comes back', near(scale(down.t), 1.2, 0.01) && off.t === 'none' && off.pressed == null, JSON.stringify({ down, off }));
  mouse(S, 'move', 1500, 900); await pause(200);
  q(`document.getElementById('preview').click(); await sleep(350); return 'true';`);
}
// On Press from the keyboard on the published page: Enter held on a button's focused link presses it, keyup lets go.
{
  const { newAnimation } = await import('../app/src/animations.js');
  await fresh('Button');
  const row = { ...newAnimation('press', 'press-1'), end: ['100%', '0°', '150%', '150%', '0px', '0px', '0°', '0°'] };
  q(`const b = fe.model.sections[1].blocks.find((x) => x.id === ${JSON.stringify(id)}); b.href = 'https://example.com/'; b.animations = [${JSON.stringify(row)}]; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true';`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const keyed = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const el = document.querySelector('.fe-block[data-block-id="${id}"]'), a = el && el.querySelector('a[href]'); if (!a) return JSON.stringify({ none: true }); const sc = () => { const m = /matrix\\(([\\d.e-]+), ([\\d.e-]+)/.exec(getComputedStyle(el).transform); return m ? Math.hypot(+m[1], +m[2]) : 1; }; a.focus(); await sleep(100); const key = (type, repeat = false) => a.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true, cancelable: true, repeat })); key('keydown'); let peak = 0; const t0 = performance.now(); while (performance.now() - t0 < ${parseFloat(row.duration) * 1000}) { peak = Math.max(peak, sc()); await sleep(16); } key('keydown', true); await sleep(50); const held = sc(); key('keyup'); await sleep(900); return JSON.stringify({ focused: document.activeElement === a, peak, held, after: getComputedStyle(el).transform }); })()`);
  add('Published: Enter held on a focused button plays On Press', keyed.focused && keyed.peak > 1.2 && keyed.held > 1.2, JSON.stringify(keyed));
  add('Published: keyup Enter goes back to rest', keyed.after === 'none', JSON.stringify(keyed));
}
// On Hover on the published page from a touch screen: a tap plays it and lifting the finger lets go; a mouse that
// presses and lets go without leaving keeps it.
{
  const { newAnimation } = await import('../app/src/animations.js');
  await fresh();
  const row = { ...newAnimation('hover', 'hover-1'), end: ['100%', '0°', '130%', '130%', '0px', '0px', '0°', '0°'] }, ms = parseFloat(row.duration) * 1000;
  q(`const b = fe.model.sections[1].blocks.find((x) => x.id === ${JSON.stringify(id)}); b.animations = [${JSON.stringify(row)}]; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true';`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const tap = (kind) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const el = document.querySelector('.fe-block[data-block-id="${id}"]'); if (!el) return JSON.stringify({ none: true }); const sc = () => { const m = /matrix\\(([\\d.e-]+), ([\\d.e-]+)/.exec(getComputedStyle(el).transform); return m ? Math.hypot(+m[1], +m[2]) : 1; }; const fire = (type) => el.dispatchEvent(new PointerEvent(type, { pointerType: '${kind}', pointerId: 1, isPrimary: true, bubbles: true, cancelable: true })); fire('pointerover'); fire('pointerdown'); let peak = 0; const t0 = performance.now(); while (performance.now() - t0 < ${ms}) { peak = Math.max(peak, sc()); await sleep(16); } fire('pointerup'); await sleep(${ms + 200}); return JSON.stringify({ peak, after: getComputedStyle(el).transform, scale: sc() }); })()`);
  const touch = tap('touch');
  add('Published: a tap plays On Hover', touch.peak > 1.2, JSON.stringify(touch));
  add('Published: lifting the finger goes back to rest', touch.after === 'none', JSON.stringify(touch));
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const click = tap('mouse');
  add('Published: a mouse click without leaving keeps On Hover', near(click.scale, 1.3, 0.02), JSON.stringify(click));
}

// Loop, On Appear and On Scroll on the page (CAP-T15TRIGGERS.json). First the rules against every
// read, with the oracle's box and frame, then the same rows in preview mode on ours.
{
  const T = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T15TRIGGERS.json', import.meta.url)));
  const { appearAt, scrollSpan, scrollProgress, newAnimation, PRESETS } = await import('../app/src/animations.js');
  const boxOf = (when) => (when === 'Section' ? { top: T.section.top, h: T.section.h, self: false } : { top: T.block.top, h: T.block.h, w: T.block.w, self: true });
  for (const r of T.appear.reads) {
    const y = appearAt(boxOf(r.when), r, r.view);
    const ok = r.after == null ? y > r.lastRead : y <= r.after && (r.before < 0 || y > r.before - 1);
    add(`On Appear rule: ${r.preset || ''} ${r.edge} ${r.screen} ${r.when} ${r.start[0]} ${r.start[2]} ${r.start[5]}`, ok, `plays at ${y}, read ${r.before} to ${r.after}`);
  }
  for (const [id, e] of Object.entries(T.appear.presetEdges)) add(`Edge of ${id}`, newAnimation('appear', id).edge === e, newAnimation('appear', id).edge);
  for (const [id, e] of Object.entries(T.scroll.presetEdges)) { const a = newAnimation('scroll', id); add(`Edges of ${id}`, a.startEdge === e.start && a.endEdge === e.end, `${a.startEdge} ${a.endEdge}`); }
  const worst = (r) => { let w = 0, at = null; for (const [y, v] of r.at) { const p = scrollProgress(r.row, y, scrollSpan(boxOf(r.row.when), { topInset: '0%', bottomInset: '0%', ...r.row }, r.view)); if (Math.abs(p - v) > w) { w = Math.abs(p - v); at = [y, v, +p.toFixed(4)]; } } return [w, at]; };
  for (const r of T.scroll.reads) { const [w, at] = worst(r); add(`On Scroll rule: ${r.row.action} ${r.row.startCross || r.row.startEdge || ''} ${r.row.startPasses} ${r.row.endCross || r.row.endEdge || ''} ${r.row.endPasses} ${r.row.when} x${r.row.iterations}`, w <= 0.006, JSON.stringify(at)); }
  for (const r of T.scroll.presets) { const [w, at] = worst(r); add(`On Scroll rule: ${r.preset} with its ease`, w <= 0.02, JSON.stringify(at)); }
  // Ease and the Back eases on scroll (CAP-T15EASE-*.json round 1, CAP-T15EASE2-*.json round 2): a new Shape, Start
  // Offset X -200px, so x / 200 + 1 is the progress, Back eases past 0 and 1 too. View 245, as in the trigger reads.
  for (const [round, start, end] of [['CAP-T15EASE', '0%', '100%'], ['CAP-T15EASE2', '20%', '70%']]) {
    for (const ease of ['Linear', 'Ease', 'In Back', 'Out Back', 'In Out Back']) {
      const url = new URL(`../parity/findings/${round}-${ease.replace(/ /g, '')}.json`, import.meta.url);
      if (round === 'CAP-T15EASE2' && ease === 'Linear') continue;
      const R = JSON.parse(readFileSync(url)).reads, row = { action: 'Scrolls', startPasses: start, endPasses: end, ease, iterations: '1' };
      const at = Object.keys(R).filter((k) => /^y\d+$/.test(k)).map((k) => [+k.slice(1), 1 + +R[k].style.transform.match(/-?[\d.e-]+/g)[4] / 200]);
      const [w, worstAt] = worst({ row: { when: 'Block', ...row }, view: 245, at });
      add(`On Scroll rule: ${ease}, Scrolls ${start} to ${end}, read by Offset X (${round})`, w <= 0.006, JSON.stringify(worstAt));
    }
  }

  const state = () => q(`const c = W.getComputedStyle(d.querySelector('.fe-block[data-block-id="${id}"]')); return JSON.stringify([c.transform, c.opacity, c.translate]);`);
  const angle = (t) => { const m = /matrix\(([\d.e-]+), ([\d.e-]+)/.exec(t); return m ? (Math.atan2(+m[2], +m[1]) * 180) / Math.PI : 0; };
  const previewBtn = (w) => q(`document.getElementById('preview').click(); await sleep(${w}); return 'true';`);
  const inlineNow = () => q(`return JSON.stringify(d.querySelector('.fe-block[data-block-id="${id}"]').getAttribute('style'));`);
  const scrollTo = (y, w = 120) => q(`W.scrollTo(0, ${y}); await sleep(${w}); return JSON.stringify(W.scrollY);`);
  const boxLive = () => q(`const e = d.querySelector('.fe-block[data-block-id="${id}"]'); let t = 0; for (let x = e; x; x = x.offsetParent) t += x.offsetTop; const r = e.getBoundingClientRect(); return JSON.stringify({ top: t, h: e.offsetHeight, self: true, rectTop: r.top + W.scrollY, view: W.innerHeight, max: d.documentElement.scrollHeight - W.innerHeight });`);
  // Spin: 36 degrees a second, from the moment preview goes on.
  await fresh();
  await clickSel(act('add')); await pickTrigger('Loop'); await clickRadio('loop-1', 500);
  await previewBtn(1000);
  const a0 = angle(state()[0]); await pause(1000); const a1 = angle(state()[0]);
  add('Loop: Spin turns 36 degrees a second', near(a1 - a0, T.loop.spin.degPerSecond, 12) && a0 > 15, `${a0} then ${a1}`);
  await previewBtn(300);
  add('Loop: out of preview it stops and leaves no style', state()[0] === 'none' && !inlineNow(), inlineNow());
  // The same Spin on the published page rests while the tab is hidden and turns again when it shows.
  q(`localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true';`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const hid = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const e = document.querySelector('.fe-block[data-block-id="${id}"]'), t = () => getComputedStyle(e).transform; e.scrollIntoView({ block: 'center', behavior: 'instant' }); let h = false; Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); const flip = (v) => { h = v; document.dispatchEvent(new Event('visibilitychange')); }; await sleep(300); flip(true); await sleep(50); const a = t(); await sleep(500); const b = t(); flip(false); await sleep(500); return JSON.stringify({ a, b, c: t() }); })()`);
  add('Loop: a hidden tab holds it on the published page', hid.a !== 'none' && hid.a === hid.b, JSON.stringify(hid));
  add('Loop: it turns again when the tab shows', hid.c !== hid.b, JSON.stringify(hid));
  // The same Spin on a block in the site footer plays on the published page, and the exported file carries its rows.
  {
    const fid = `${id}-foot`;
    // The tab is on page.html here: the editor's save is the model.
    evalJs(S, `(() => { const was = localStorage.getItem(${JSON.stringify(KEY)}), m = JSON.parse(was), sec = m.sections[1], b = sec.blocks.find((x) => x.id === ${JSON.stringify(id)}); m.footer = [...(m.footer || []), { ...sec, id: 'anim-foot', blocks: [{ ...b, id: ${JSON.stringify(fid)} }] }]; for (const s of m.sections) s.blocks = s.blocks.map((x) => (x.id === ${JSON.stringify(id)} ? { ...x, animations: [] } : x)); sessionStorage.setItem('anim-foot-was', was); localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(m)); return 'true'; })()`);
    goto(S, `${BASE}/page.html?saved`); await pause(1000);
    const foot = evalJs(S, `(async () => { const e = document.querySelector('#footer-sections .fe-block[data-block-id="${fid}"]'); const was = sessionStorage.getItem('anim-foot-was'); if (!e) { if (was) localStorage.setItem(${JSON.stringify(KEY)}, was); return JSON.stringify({ none: true }); } e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((res) => setTimeout(res, 400)); const c = getComputedStyle(e); const { exportHtml } = await import('./src/render.js'); const m = /const ROWS = (\\{.*?\\}), phone =/s.exec(exportHtml(JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})), '')); const out = { transform: c.transform, opacity: c.opacity, file: Object.keys(m ? JSON.parse(m[1]) : {}) }; if (was) localStorage.setItem(${JSON.stringify(KEY)}, was); return JSON.stringify(out); })()`);
    add('Loop: a footer block plays on the published page', !foot.none && (foot.transform !== 'none' || foot.opacity !== '1'), JSON.stringify(foot));
    add('Loop: Export HTML carries a footer block\'s rows', !!foot.file?.includes(fid), JSON.stringify(foot));
  }
  // The same Spin in the last section of a short window holds while off screen and turns once scrolled into view.
  {
    const lid = `${id}-last`;
    viewport(S, 1600, 300); await pause(400);
    evalJs(S, `(() => { const was = localStorage.getItem(${JSON.stringify(KEY)}), m = JSON.parse(was), b = m.sections[1].blocks.find((x) => x.id === ${JSON.stringify(id)}); m.sections.at(-1).blocks.push({ ...b, id: ${JSON.stringify(lid)} }); sessionStorage.setItem('anim-last-was', was); localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(m)); return 'true'; })()`);
    goto(S, `${BASE}/page.html?saved`); await pause(1500);
    const off = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const was = sessionStorage.getItem('anim-last-was'); if (was) localStorage.setItem(${JSON.stringify(KEY)}, was); const e = document.querySelector('.fe-block[data-block-id="${lid}"]'); if (!e) return JSON.stringify({ none: true }); const t = () => getComputedStyle(e).transform; scrollTo({ top: 0, behavior: 'instant' }); await sleep(300); const below = e.getBoundingClientRect().top > innerHeight; const a = t(); await sleep(300); const b = t(); e.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(300); const c = t(); await sleep(300); return JSON.stringify({ below, a, b, c, d: t() }); })()`);
    viewport(S, 1600, 1000); await pause(400);
    add('Loop: off screen it holds on the published page', !off.none && off.below && off.a === off.b, JSON.stringify(off));
    add('Loop: scrolled into view it turns again', !off.none && off.c !== off.d, JSON.stringify(off));
  }
  // Float: 2 s to its End, 2 s back.
  await fresh();
  await clickSel(act('add')); await pickTrigger('Loop'); await clickRadio('loop-2', 500);
  const h0 = boxLive().h;
  await previewBtn(0);
  await pause(1950); const fl1 = state(); await pause(2000); const fl2 = state();
  const ty = (t) => parseFloat(String(t).split(' ')[1]) || 0;
  add('Loop: Float reaches its End at 2 s', near(ty(fl1[2]), 20, 2) && near(scale(fl1[0]), T.loop.float.scale, 0.015), JSON.stringify(fl1));
  add('Loop: Float is back at 4 s', near(ty(fl2[2]), 0, 2) && near(scale(fl2[0]), 1, 0.015), JSON.stringify(fl2));
  await previewBtn(300);
  // Pop below the line holds, plays once as its middle meets the frame's bottom.
  await fresh();
  await clickSel(act('add')); await pickTrigger('On Appear'); await clickRadio('appear-1', 500);
  viewport(S, 1600, 300); await pause(500);
  await scrollTo(0, 300);
  const lb = boxLive();
  await previewBtn(500);
  const line = lb.top + lb.h / 2 - lb.view;
  add('On Appear: the page is long enough here', line > 40 && line < lb.max, JSON.stringify(lb));
  add('On Appear: holds Start before its line', near(scale(state()[0]), 0, 0.001), state()[0]);
  await scrollTo(Math.max(0, Math.floor(line - 30)), 500);
  add('On Appear: still Start just above the line', near(scale(state()[0]), 0, 0.001), state()[0]);
  await scrollTo(Math.ceil(line + 10), 1200);
  add('On Appear: plays past the line, to rest', state()[0] === 'none' && !inlineNow(), state()[0]);
  await scrollTo(0, 500);
  add('On Appear: does not play again', state()[0] === 'none', state()[0]);
  await previewBtn(300);
  viewport(S, 1600, 1000); await pause(400);
  // Drop on scroll: Top at the frame's bottom to Top at the frame's top.
  await fresh();
  await clickSel(act('add')); await pickTrigger('On Scroll'); await clickRadio('scroll-5', 500);
  viewport(S, 1600, 300); await pause(500);
  const lc = boxLive();
  await previewBtn(400);
  const row = newAnimation('scroll', 'scroll-5'), span = scrollSpan(lc, row, lc.view);
  for (const f of [0.25, 0.5, 0.8]) { const y = Math.round(span[0] + (span[1] - span[0]) * f); const got = await scrollTo(y); const want = scrollProgress(row, got, span); add(`On Scroll: Drop's opacity at ${f} of its span`, near(+state()[1], want, 0.01) && got === y, `${state()[1]} want ${want} at ${got}`); }
  await scrollTo(Math.ceil(span[1]) + 5);
  add('On Scroll: past its span it holds End', near(+state()[1], 1, 0.001) && near(scale(state()[0]), 1, 0.001), JSON.stringify(state()));
  await scrollTo(0, 200);
  await previewBtn(300);
  add('On Scroll: out of preview it leaves no style', state()[0] === 'none' && !inlineNow(), inlineNow());
  viewport(S, 1600, 1000); await pause(400);
}

// Follow on the page, its Preview, and Preview with the End tab open (CAP-T15FOLLOW.json).
{
  const T = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T15FOLLOW.json', import.meta.url)));
  const { followPose, newAnimation } = await import('../app/src/animations.js');
  const rad = (v) => (v * Math.PI) / 180;
  const mul = ([a, b, c, d], [e, f, g, h]) => [a * e + c * f, b * e + d * f, a * g + c * h, b * g + d * h];
  const matrix = (p) => [[Math.cos(rad(p.r)), Math.sin(rad(p.r)), -Math.sin(rad(p.r)), Math.cos(rad(p.r))], [p.sx, 0, 0, p.sy], [1, 0, Math.tan(rad(p.kx)), 1], [1, Math.tan(rad(p.ky)), 0, 1]].reduce(mul);
  for (const r of T.reads) {
    const p = followPose(r.row, r.at[0], r.at[1], r.R, r.away) || followPose(r.row, 0, 0, 1e9) && { o: 1, r: 0, sx: 1, sy: 1, kx: 0, ky: 0, xp: 0, xpx: 0, yp: 0, ypx: 0 };
    const m = matrix(p), tx = (p.xp * r.w) / 100 + p.xpx, ty = (p.yp * r.h) / 100 + p.ypx;
    const worst = Math.max(...m.map((v, i) => Math.abs(v - r.matrix[i])));
    add(`Follow rule: ${r.name} at ${r.at.map((v) => Math.round(v))}`, worst <= T.tolerance.matrix && near(tx, r.matrix[4], T.tolerance.px) && near(ty, r.matrix[5], T.tolerance.px) && near(p.o, r.opacity, T.tolerance.opacity), JSON.stringify({ m: m.map((v) => +v.toFixed(3)), tx, ty, o: p.o, read: r.matrix, opacity: r.opacity }));
  }
  // The chase, Follow's 24 Hz spring, against every traced step (CAP-T15CHASE.json): scripts/cases/anim-check/follow-chase.mjs.
  await runCaseFiles('anim-check', { add, knownMiss });

  const state = () => q(`const c = W.getComputedStyle(d.querySelector('.fe-block[data-block-id="${id}"]')); return JSON.stringify([c.transform, c.opacity, c.translate]);`);
  const inlineNow = () => q(`return JSON.stringify(d.querySelector('.fe-block[data-block-id="${id}"]').getAttribute('style'));`);
  const centre = () => q(`W.scrollTo(0, 0); const e = d.querySelector('.fe-block[data-block-id="${id}"]'); e.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(150); const r = e.getBoundingClientRect(), f = fr.getBoundingClientRect(); return JSON.stringify({ x: f.left + r.left + r.width / 2, y: f.top + r.top + r.height / 2, w: r.width, h: r.height });`);
  const tr = (s, i) => parseFloat(String(s).split(' ')[i]) || 0;
  // Follow: pulled as far as the rule says, and back past the radius.
  await fresh();
  await clickSel(act('add')); await pickTrigger('Follow'); await clickRadio('follow-1', 500);
  q(`document.getElementById('preview').click(); await sleep(400); return 'true';`);
  const c1 = centre(), R1 = Math.hypot(c1.w, c1.h);
  mouse(S, 'move', 5, 5); await pause(300);
  mouse(S, 'move', c1.x + 60, c1.y + 30); await pause(1500);
  const s1 = state();
  add('Follow on the page: goes where the rule says', near(tr(s1[2], 0), (150 * 60) / R1, 3) && near(tr(s1[2], 1), (150 * 30) / R1, 3), JSON.stringify([s1, R1]));
  mouse(S, 'move', c1.x + R1 + 60, c1.y); await pause(1500);
  add('Follow on the page: past the radius it snaps back', near(tr(state()[2], 0), 0, 0.5), state()[2]);
  q(`document.getElementById('preview').click(); await sleep(300); return 'true';`);
  add('Follow on the page: out of preview no style is left', !inlineNow(), inlineNow());
  // Follow's Preview: the button works, the block goes round and out, the square stays, it ends at rest.
  await fresh();
  await clickSel(act('add')); await pickTrigger('Follow'); await clickRadio('follow-1', 500);
  await clickSel(act('gear')); await clickTab('Timing'); // Timing holds no pose (ANIMFLOW.json), so the run shows alone
  add("Follow's Preview: on", q(`const b = panel.querySelector('[data-anim="play"]'); return JSON.stringify(!!b && !b.disabled && !b.hasAttribute('data-unbuilt'));`));
  const path = q(`const e = d.querySelector('.fe-block[data-block-id="${id}"]'), sq = panel.querySelector('.an-stage .an-sq'); const out = [], sqs = []; panel.querySelector('[data-anim="play"]').click(); const t0 = performance.now(); while (performance.now() - t0 < 2100) { const c = W.getComputedStyle(e).translate.split(' '); out.push([Math.round(performance.now() - t0), parseFloat(c[0]) || 0, parseFloat(c[1]) || 0]); if (sq) sqs.push(getComputedStyle(sq).transform); await sleep(40); } return JSON.stringify({ out, sqs: [...new Set(sqs)] });`);
  const rr = path.out.map((p) => Math.hypot(p[1], p[2])), far = Math.max(...rr), farAt = path.out[rr.indexOf(far)][0], angles = new Set(path.out.filter((p) => Math.hypot(p[1], p[2]) > 3).map((p) => Math.round(Math.atan2(p[2], p[1]) / 1.57)));
  add("Follow's Preview: goes out, late in its run", far > T.preview.farPx[0] && far < T.preview.farPx[1] && farAt > 1000, `${far} at ${farAt}`);
  add("Follow's Preview: goes all the way round", angles.size >= 4, [...angles].join());
  add("Follow's Preview: ends at rest", path.out.at(-1)[1] === 0 && path.out.at(-1)[2] === 0, JSON.stringify(path.out.at(-1)));
  add("Follow's Preview: the square stays still", path.sqs.length <= 1, path.sqs.join(' | '));
  // Preview with the End tab open stays at the End (one read, On Hover).
  await fresh();
  await clickSel(act('add')); await clickRadio('hover-1', 900);
  await clickSel(act('gear')); await clickTab('End');
  const stay = q(`const e = d.querySelector('.fe-block[data-block-id="${id}"]'), sq = panel.querySelector('.an-stage .an-sq'); const held = W.getComputedStyle(e).transform; panel.querySelector('[data-anim="play"]').click(); await sleep(40); const first = W.getComputedStyle(e).transform; await sleep(1300); return JSON.stringify({ held, first, then: W.getComputedStyle(e).transform, square: sq ? getComputedStyle(sq).transform : null });`);
  add('Preview on End: starts from rest', scale(stay.first) < 1.06, stay.first);
  add('Preview on End: stays at the End', near(scale(stay.then), 1.1, 0.005), stay.then);
}

// A phone: no list actions, no row actions, a wider row.
await fresh();
await clickSel(act('add')); await clickRadio('hover-1', 500); await clickSel(`panel.querySelector('.an-back')`);
q(`document.querySelector('[data-bp="mobile"], #view-mobile, [aria-label="Mobile View"]').click(); await sleep(500); return 'true';`);
const ph = q(`return JSON.stringify({ list: !!panel.querySelector('[data-anim="listacts"]'), ra: !!panel.querySelector('.an-ra'), open: panel.querySelector('.an-open') ? rel(panel.querySelector('.an-open')) : null, rm: panel.querySelector('.an-rm') ? rel(panel.querySelector('.an-rm')) : null });`);
add('Phone: no list or row actions', !ph.list && !ph.ra, JSON.stringify(ph));
add('Phone: row button and Remove boxes', ph.open && nearBox(ph.open, [72, 119, 133, 38]) && nearBox(ph.rm, [211, 120, 36, 36]), JSON.stringify(ph));
q(`document.querySelector('[data-bp="desktop"], #view-desktop, [aria-label="Desktop View"]').click(); await sleep(300); return 'true';`);

// An Animation set on a phone (CAP-L6ANIMPHONE.json), on a Shape.
{
  const AP = JSON.parse(readFileSync(new URL('../parity/findings/CAP-L6ANIMPHONE.json', import.meta.url)));
  const toView = async (v) => { q(`document.querySelector('[aria-label="${v} View"]').click(); await sleep(500); return 'true';`); };
  const toAnim = () => q(`panel.querySelector('[data-btab="Animation"]')?.click(); await sleep(150); return 'true';`);
  const toDesign = () => q(`panel.querySelector('[data-btab="Design"]')?.click(); await sleep(150); return 'true';`);
  const dots = () => q(`return JSON.stringify([...panel.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && e.textContent.trim() && getComputedStyle(e).textDecorationStyle === 'dotted').map((e) => e.textContent.trim()));`);
  const phoneBtn = () => q(`const e = panel.querySelector('[data-phone-btn]'); return JSON.stringify(e ? e.disabled : null);`);
  const setField = (k, v) => q(`const e = panel.querySelector('[data-afield="${k}"]'); e.focus(); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(180); return 'true';`);
  const fieldV = (k) => q(`return JSON.stringify(panel.querySelector('[data-afield="${k}"]')?.value ?? null);`);
  const openRow = (n = 0) => clickSel(`panel.querySelectorAll('.an-open')[${n}]`, 260);
  const values = async (n = 0) => { await openRow(n); if (q(`return JSON.stringify(!!panel.querySelector('[data-anim="gear"]'));`)) await clickSel(act('gear'), 260); };
  const toList = async () => { for (let k = 0; k < 3 && q(`return JSON.stringify(!!panel.querySelector('.an-back'));`); k++) await clickSel(`panel.querySelector('.an-back')`, 200); };
  const phoneAct = async (a) => { await toDesign(); await clickSel(`panel.querySelector('[data-phone-btn]')`, 200); await clickSel(`document.querySelector('[data-phone-act="${a}"]')`, 300); await toAnim(); };
  const undo = () => q(`fe.undo(); await sleep(200); return 'true';`);

  await fresh('Shape');
  await toView('Mobile');
  q(`if (!panel.querySelector('[data-btab]')) throw new Error('no panel on the phone'); return 'true';`);
  await toAnim();
  const add0 = q(`const e = panel.querySelector('[aria-label="Add a new animation"]'); const s = e.querySelector('svg'); return JSON.stringify({ disabled: e.disabled, svg: getComputedStyle(s).color, cursor: getComputedStyle(e).cursor });`);
  add('Phone, empty: + is off and grey, as read', add0.disabled === AP.add.disabled && add0.svg === AP.add.svg && add0.cursor === AP.add.cursor, JSON.stringify(add0));
  add('Phone, empty: no prompt under Triggers', q(`return JSON.stringify(!byText('Press + to get started') && !panel.querySelector('.an-empty'));`));
  add('Phone: no phone button on the Animation tab', phoneBtn() === null, String(phoneBtn()));
  await toDesign();
  add('Phone: on Design the button is there, off', phoneBtn() === true, String(phoneBtn()));
  await clickSel(`panel.querySelector('[data-btab="Animation"]')`);
  q(`panel.querySelector('[aria-label="Add a new animation"]').click(); await sleep(150); return 'true';`);
  add('Phone: pressing + does nothing', q(`return JSON.stringify(!!byText('Triggers') && !panel.querySelector('.an-back'));`));

  // A row made on desktop: shared, and a value set on the phone is the phone's.
  await toView('Desktop'); await toAnim();
  await clickSel(act('add')); await clickRadio('hover-1', 400); await toList();
  await toView('Mobile'); await toAnim();
  same2('Phone sees the row desktop made', rows(), ['On Hover0.5s']);
  await values();
  add('Row with nothing set: no dotted label', dots().length === 0, JSON.stringify(dots()));
  await setField('end:0', '37');
  same2('Opacity on the phone: only Opacity dotted', dots(), AP.reads.aOpacity.dots);
  await toList();
  const ownMark = () => q(`return JSON.stringify([...panel.querySelectorAll('.an-item')].map((r) => r.querySelector('.an-ico').classList.contains('is-own')));`);
  same2('Its row gets the dotted line under its icon', ownMark(), [true]);
  const mk = q(`const e = panel.querySelector('.an-ico.is-own'), r = e.getBoundingClientRect(), c = getComputedStyle(e, '::after'), p = panel.getBoundingClientRect(); return JSON.stringify({ box: [r.left - p.left + parseFloat(c.left), r.bottom - p.top - parseFloat(c.borderBottomWidth), parseFloat(c.width), parseFloat(c.borderBottomWidth)], style: [c.borderBottomStyle, c.borderBottomColor, c.height] });`);
  add('The dotted line: box as read', nearBox(mk.box, AP.rowMark.box), JSON.stringify(mk));
  same2('The dotted line: a dotted border, as measured', mk.style, AP.rowMark.measured);
  await openRow();
  add('A row changed on the phone opens on its values', q(`return JSON.stringify(!!panel.querySelector('.an-tabs') && !panel.querySelector('[data-anim="gear"]'));`));
  await toList(); await toDesign();
  add('The phone button lights', phoneBtn() === false, String(phoneBtn()));
  add('No dotted label on Design for it', dots().length === 0, JSON.stringify(dots()));
  undo();
  add('One undo takes it back', q(`return JSON.stringify(!fe.model.sections[1].blocks.find((b) => b.id === ${JSON.stringify(id)}).animations[0].phone);`));
  await toAnim(); await values(); await setField('end:0', '37'); await toList();
  await toView('Desktop'); await toAnim();
  await openRow();
  add('Desktop keeps its row on its preset', q(`return JSON.stringify(!!panel.querySelector('[data-anim="gear"]'));`));
  await clickSel(act('gear'), 260);
  add('Desktop keeps its Opacity', fieldV('end:0') === '100%', fieldV('end:0'));
  await setField('end:1', '30');
  await toList();
  await toView('Mobile'); await toAnim(); await values();
  add('A value the phone did not set follows desktop', fieldV('end:1') === '30°' && fieldV('end:0') === '37%', `${fieldV('end:1')} ${fieldV('end:0')}`);
  // Timing: Delay.
  await clickTab('Timing');
  add('Timing: no dot from an End value', dots().length === 0, JSON.stringify(dots()));
  await setField('delay', '0.9');
  same2('Delay on the phone: Delay dotted', dots(), AP.reads.jDuration.dots);
  await clickTab('End'); await toList();
  add('The phone row shows its delay', rows()[0].replace(/\s/g, '') === AP.reads.jList.rows[0].replace(/\s/g, ''), rows()[0]);
  await toView('Desktop'); await toAnim();
  add('Desktop row does not', rows()[0].replace(/\s/g, '') === 'OnHover0.5s', rows()[0]);
  same2('Desktop row has no dotted line', ownMark(), [false]);
  // Reset all, and Push.
  await toView('Mobile'); await toAnim(); await phoneAct('reset');
  await values();
  add('Reset all: the phone follows again, dots gone', fieldV('end:0') === '100%' && fieldV('end:1') === '30°' && dots().length === 0, `${fieldV('end:0')} ${dots()}`);
  await setField('end:0', '44'); await toList(); await phoneAct('push');
  await values();
  add('Push: phone keeps the value, no dot', fieldV('end:0') === '44%' && dots().length === 0, `${fieldV('end:0')} ${dots()}`);
  await toList(); await toDesign();
  add('Push: the button goes off', phoneBtn() === true, String(phoneBtn()));
  await toAnim(); await toView('Desktop'); await toAnim(); await values();
  add('Push: desktop has the value', fieldV('end:0') === '44%', fieldV('end:0'));
  await toList();

  // A pick on the phone is the phone's alone.
  await fresh('Shape');
  await clickSel(act('add')); await clickRadio('hover-1', 400); await toList();
  await toView('Mobile'); await toAnim();
  await openRow(); await clickRadio('hover-2', 400);
  await clickSel(act('gear'), 260);
  same2('A pick: all of End dotted', dots(), AP.reads.pEditor.dots);
  await toList();
  same2('A pick: the phone row is Lift', rows(), AP.reads.pPickedList.rows);
  await toView('Desktop'); await toAnim();
  same2('A pick: desktop stays on Grow', rows(), AP.reads.dAfter.rows);
  // Preview plays the phone's values on a phone.
  await toView('Mobile'); await toAnim();
  await values(); await setField('end:1', '45'); await setField('end:0', '40'); await toList();
  const peak = async () => { const before = q(`const e = d.querySelector('.fe-block[data-block-id="${id}"]'); window.__pk = []; const go = () => { const c = fr.contentWindow.getComputedStyle(e); window.__pk.push([c.transform, c.opacity]); if (window.__pk.length < 90) requestAnimationFrame(go); }; go(); return 'true';`); await clickSel(`panel.querySelector('[data-anim="play"]')`, 900); return q(`return JSON.stringify(window.__pk.map((x) => [x[0] === 'none' ? 1 : Number(x[0].split(',')[1]), Number(x[1])]).reduce((m, x) => [Math.max(m[0], Math.abs(x[0]) === 1 ? 0 : Math.abs(x[0])), Math.min(m[1], x[1])], [0, 1]));`); };
  const ph = await peak();
  add('Preview on a phone turns and fades by its values', ph[0] > 0.5 && near(ph[1], 0.4, 0.06), JSON.stringify(ph));
  await pause(1300);
  await toView('Desktop'); await toAnim();
  const dk = await peak();
  add('Preview on desktop stays on desktop values', dk[0] === 0 && dk[1] === 1, JSON.stringify(dk));
  await pause(1300);

  // Three rows: a trigger changed on the phone goes last, and Remove is for both.
  await fresh('Shape');
  await clickSel(act('add')); await clickRadio('hover-1', 400); await toList();
  await clickSel(act('add')); await clickRadio('hover-2', 400); await toList();
  await clickSel(act('add')); await clickRadio('hover-3', 400); await toList();
  await toView('Mobile'); await toAnim();
  same2('Three rows on the phone', rows(), AP.reads.oPhone.rows);
  await openRow(1); await clickRadio('hover-4', 400); await toList();
  same2('Same trigger: the row keeps its place', rows(), AP.reads.oPicked.rows);
  await openRow(0); await pickTrigger('Loop'); await clickRadio('loop-1', 400); await toList();
  same2('A changed trigger goes last', rows(), AP.reads.oLoop.rows);
  same2('Rows with phone values are marked, as read', q(`return JSON.stringify([...panel.querySelectorAll('.an-item')].map((r) => r.querySelector('.an-ico').classList.contains('is-own')));`), AP.rowMark.oLoop);
  await toView('Desktop'); await toAnim();
  same2('Desktop rows stay', rows(), AP.reads.oLoopDesk.rows);
  await toView('Mobile'); await toAnim();
  await clickSel(`[...panel.querySelectorAll('[aria-label="Remove animation"]')].pop()`, 300);
  same2('Remove the last row', rows(), AP.reads.oRmLast.rows);
  await toView('Desktop'); await toAnim();
  same2('It goes from desktop too', rows(), AP.reads.oRmLastDesk.rows);
  await toView('Mobile'); await toAnim(); await phoneAct('reset');
  same2('Reset all: rows as desktop', rows(), AP.reads.oReset.rows);
  await values(); await setField('end:0', '37');
  // The field is the Design tab's field (CAP-T6FIELDS.json).
  const TF = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T6FIELDS.json', import.meta.url)));
  const fp = (k) => q(`const i = panel.querySelector('[data-afield="${k}"]'), b = i.closest('.sc-box'), r = b.getBoundingClientRect(), bar = b.querySelector('.sc-bar'), rs = b.querySelector('.sc-reset'), c = getComputedStyle(rs); return JSON.stringify({ v: i.value, w: r.width, at: [r.left, r.top], arrows: !!b.querySelector('.sc-arrows'), letter: b.querySelector('.an-axis')?.textContent ?? null, bar: bar ? Math.round((bar.querySelector('i').getBoundingClientRect().left - r.left) * 10) / 10 : null, barOn: bar ? getComputedStyle(bar).opacity : null, ring: getComputedStyle(b).outlineStyle + ' ' + getComputedStyle(b).outlineWidth, chip: [c.backgroundColor, c.borderRadius, rs.getBoundingClientRect().width], focus: document.activeElement === i, caret: [i.selectionStart, i.selectionEnd] });`);
  const f0 = fp('end:0'), fX = fp('end:2X');
  add('Animation field: <>, no letter, and the bar at 37%', f0.arrows && f0.letter === null && Math.abs(f0.bar + 114.7) < 0.15, JSON.stringify(f0));
  add('Animation pair: a letter, no <>', !fX.arrows && fX.letter === 'X', JSON.stringify(fX));
  add('Animation field: the black chip, as read', f0.chip.join() === 'rgb(14, 14, 14),4px,16', JSON.stringify(f0.chip));
  const fieldDrag = async (k) => { const a = fp(k), x = a.at[0] + a.w / 2, y = a.at[1] + 4; mouse(S, 'move', x, y); await pause(70); mouse(S, 'down', x, y, { buttons: 1 }); await pause(50); mouse(S, 'move', x + 10, y, { buttons: 1 }); await pause(90); mouse(S, 'move', x + 20, y, { buttons: 1 }); await pause(170); const during = fp(k); mouse(S, 'up', x + 20, y); await pause(300); return [a, during, fp(k)]; };
  const [r0, rD, rA] = await fieldDrag('end:1');
  add('Rotate in a drag: 8 up, the bar and ring on', parseFloat(rD.v) === parseFloat(r0.v) + 8 && rD.barOn === '1' && rD.ring === 'solid 2px', JSON.stringify(rD));
  add('Let go: the bar off, focus on the input, caret at the end', rA.barOn === '0' && rA.focus && rA.caret.join() === `${rA.v.length},${rA.v.length}`, JSON.stringify(rA));
  await clickSel(`panel.querySelector('[data-anim="tab"][data-v="Timing"]')`, 260);
  const [t0, tD, tA] = await fieldDrag('duration');
  add('Timing field: <> and no bar, width as read', t0.arrows && t0.bar === null && t0.w === TF.timing.box[0], JSON.stringify(t0));
  add('Timing drag: 0.8s up, ring on, focus after', Math.abs(parseFloat(tD.v) - parseFloat(t0.v) - 0.8) < 0.001 && tD.ring === 'solid 2px' && tA.focus, JSON.stringify([tD, tA]));
  q(`document.activeElement?.blur?.(); return 'true';`);
  await toList();
  await clickSel(`panel.querySelector('[aria-label="Remove animation"]')`, 300);
  same2('A row with own values removed', rows(), AP.reads.oOwnRm.rows);
  await toDesign();
  add('The button stays on after that (read three times)', phoneBtn() === false, String(phoneBtn()));
  await toView('Desktop');
}

// Nothing leaks to a block made after.
await fresh();
add('A new block starts empty', q(`return JSON.stringify(!!byText('Press + to get started'));`));

// The same session, no reload: a pick stays on its block (ANIMFLOW.carry).
await fresh();
await clickSel(act('add'));
await clickRadio('hover-1', 120);
const picked = id;
add('After a pick: the first block has its row', (await model()).length === 1);
for (const name of ['Text', 'Image']) {
  const off = q(`const r = d.querySelectorAll('.page-section')[1].getBoundingClientRect(), o = fr.getBoundingClientRect(); return JSON.stringify([o.left + r.left + r.width - 60, 500]);`);
  mouse(S, 'move', off[0], off[1]); await pause(60); mouse(S, 'down', off[0], off[1], { buttons: 1 }); await pause(40); mouse(S, 'up', off[0], off[1]); await pause(350);
  id = q(`document.querySelector('[data-sc="add-block"]').click(); await sleep(200); document.querySelector('button[data-add="${name}"]').click(); await sleep(450); const b = fe.model.sections[1].blocks.at(-1); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(250); panel.querySelector('[data-btab="Animation"]').click(); await sleep(200); return JSON.stringify(b.id);`);
  add(`After a pick: a new ${name} has no row`, id !== picked && (await model()).length === 0 && q(`return JSON.stringify(!!byText('Press + to get started'));`), JSON.stringify(model()));
}
id = picked;
add('After a pick: the first block keeps its row', (await model()).length === 1);

// Saved presets (ours, not read): an On Hover row saved as 'Soft' shows as a Saved tile in the Hover picker, makes the same
// row on another block after a reload, and Remove on its tile leaves no Saved group.
{
  const setField = (k, v) => q(`const e = panel.querySelector('[data-afield="${k}"]'); e.focus(); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(180); return 'true';`);
  // The Saved group sits below the six tiles, past the panel's 500px: scrolled to, as a hand would, before the press.
  const savedTile = (more = '') => `(() => { panel.querySelector('.an-tile[data-saved]')?.scrollIntoView({ block: 'center', behavior: 'instant' }); return panel.querySelector('.an-tile[data-saved]${more}'); })()`;
  const saved = () => q(`return JSON.stringify({ head: !!panel.querySelector('.an-shead'), names: [...panel.querySelectorAll('.an-tile[data-saved] .an-tname')].map((e) => e.textContent) });`);
  await fresh('Text');
  await clickSel(act('add')); await clickRadio('hover-1', 200); await clickSel(act('gear'));
  await clickTab('Timing'); await setField('duration', '1.2');
  await clickTab('End'); await setField('end:0', '40');
  const mine = (await model())[0];
  add('Save as preset: on the foot beside Preview', q(`const b = [...panel.querySelectorAll('.an-foot .an-footbtn:not(.an-speed)')].map((e) => e.textContent); /* the speed chip (anim-slowmo.js, ours) sits between */ return JSON.stringify(b[0] === 'Preview' && b[1] === 'Save as preset');`));
  await clickSel(act('saveas'));
  add('Save as preset: asks for a name, On Hover 1 by default', q(`return JSON.stringify(panel.querySelector('[data-anim-name]')?.value === 'On Hover 1');`), q(`return JSON.stringify(panel.querySelector('[data-anim-name]')?.value ?? null);`));
  q(`const n = panel.querySelector('[data-anim-name]'); n.value = 'Soft'; n.dispatchEvent(new Event('input', { bubbles: true })); return 'true';`);
  await clickSel(act('savename'));
  await clickSel(act('back'));
  const s1 = await saved();
  add('Save as preset: the Hover picker shows a Saved tile named Soft', s1.head && JSON.stringify(s1.names) === '["Soft"]', JSON.stringify(s1));
  // Another block, after a reload: the tile is still there, and a press makes the same row, one undo step.
  await fresh('Text');
  await clickSel(act('add'));
  const s2 = await saved();
  add('Save as preset: a reload keeps it', s2.head && JSON.stringify(s2.names) === '["Soft"]', JSON.stringify(s2));
  await clickSel(savedTile(), 300);
  const got = (await model())[0];
  add('Save as preset: a press on another block makes a Hover row, 1.2s, the same pose', got?.trigger === 'hover' && got.duration === '1.2s' && mine.duration === '1.2s' && String(mine.end[0]).startsWith('40') && JSON.stringify(got.end) === JSON.stringify(mine.end) && !got.off, JSON.stringify({ got, mine }));
  await clickSel(savedTile(' [data-anim="unsave"]'));
  const s3 = await saved();
  add('Save as preset: Remove on the tile leaves no Saved group', !s3.head && !s3.names.length && q(`return JSON.stringify(!localStorage.getItem('fe-anim-presets') || localStorage.getItem('fe-anim-presets') === '{}');`), JSON.stringify(s3));
}


// U11, T15: Copy Properties and Paste Properties on the block menu (parity/findings/CAP-COPYANIM.json).
{
  const C = JSON.parse(readFileSync(new URL('../parity/findings/CAP-COPYANIM.json', import.meta.url)));
  const bs = C.boxes;
  await fresh('Text');
  await clickSel(act('add')); await clickRadio('hover-1', 200);
  const one = (await model())[0];
  const proto = q(`const b = JSON.parse(JSON.stringify(fe.model.sections[1].blocks.find((x) => x.id === ${JSON.stringify(id)}))); delete b.animations; return JSON.stringify(b);`);
  const row = (k) => ({ ...one, preset: `p${k}` });
  const blk = (bid, top, extra = {}) => ({ ...proto, id: bid, layout: { desktop: { ...proto.layout.desktop, area: [top, 2, top + 4, 10] }, mobile: { ...proto.layout.mobile, area: [top, 2, top + 4, 10] } }, ...extra });
  const base = { a: blk('a', 1, { animations: [row(1), row(2)], design: { opacity: 50, rotate: 10 } }), b: blk('b', 6), c: blk('c', 11, { animations: [row(3)], design: { opacity: 80, rotate: 30 } }), e: blk('e', 16), z: blk('z', 21, { animations: [row(9)] }) };
  const load = () => q(`const next = JSON.parse(JSON.stringify(fe.model)); next.sections = [{ ...next.sections[0], id: 's1', blocks: ${JSON.stringify(Object.values(base))}, rows: { desktop: 40, mobile: 40 } }, { ...next.sections[0], id: 's2', blocks: [${JSON.stringify(blk('o', 1))}], rows: { desktop: 8, mobile: 8 } }]; fe.load(next); await sleep(300); d.querySelector('.fe-block[data-block-id="a"]').scrollIntoView({ block: 'center' }); await sleep(120); return 'true';`);
  const anims = (bid) => q(`const b = fe.model.sections.flatMap((s) => s.blocks).find((x) => x.id === '${bid}'); return JSON.stringify((b.animations || []).map((r) => r.preset));`);
  const menu = async (bid) => { q(`document.getElementById('arrange-menu').hidden = true; const e = d.querySelector('.fe-block[data-block-id="${bid}"]'); e.scrollIntoView({ block: 'center' }); await sleep(60); const r = e.getBoundingClientRect(); e.firstElementChild.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 30, clientY: r.top + 10, button: 2, view: W })); await sleep(120); return 'true';`); };
  const hover = async (label) => { const c = q(`const e = document.querySelector('#context-menu [aria-label="${label}"]'); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`); mouse(S, 'move', c[0], c[1]); await pause(160); };
  const subRows = () => q(`const m = document.getElementById('arrange-menu'); return JSON.stringify(m.hidden ? null : [...m.querySelectorAll('button:not([data-ours])')].map((b) => [b.getAttribute('aria-label'), !b.disabled]));`);
  const press = (label) => clickSel(`document.querySelector('#arrange-menu [aria-label="${label}"]')`, 200);
  const copyAnim = async (bid) => { await menu(bid); await hover('Copy Properties'); await press('Animations'); };
  const paste = async (bid, label) => { await menu(bid); await hover('Paste Properties'); await press(label); };
  const undoNow = () => q(`fe.undo(); await sleep(150); return 'true';`);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  load(); await pause(200);
  await menu('b');
  const mm = q(`const m = document.getElementById('context-menu'), r = m.getBoundingClientRect(), f = m.querySelector('button').getBoundingClientRect(), c = getComputedStyle(m); const ours = [...m.querySelectorAll('[data-ours]')].reduce((t, x) => t + x.offsetHeight + parseFloat(getComputedStyle(x).marginTop) + parseFloat(getComputedStyle(x).marginBottom), 0); return JSON.stringify({ w: r.width, h: r.height - ours, top: f.top - r.top, radius: c.borderRadius, shadow: c.boxShadow, font: getComputedStyle(m.querySelector('button')).fontSize });`);
  add('The block menu: box', near(mm.w, bs.menu[2], 0.5) && near(mm.h, bs.menu[3]) && near(mm.top, bs.menuFirstRowTop), JSON.stringify(mm));
  add('The block menu: corner and type', mm.radius === bs.menuRadius && mm.font === bs.fontSize, JSON.stringify(mm));
  add('The block menu: shadow', mm.shadow.includes('0px 2px 8px 0px') && mm.shadow.includes('0px 0px 1px 0px'), mm.shadow);
  await hover('Arrange');
  const ar = q(`const m = document.getElementById('arrange-menu').getBoundingClientRect(), p = document.querySelector('#context-menu [aria-label="Arrange"]').getBoundingClientRect(); return JSON.stringify({ w: m.width, h: m.height, top: m.top - p.top, gap: m.left - p.right });`);
  add('Arrange: a hover opens it, box', near(ar.w, bs.arrangeSub[2], 0.5) && near(ar.h, bs.arrangeSub[3]) && near(ar.top, 0) && near(ar.gap, bs.arrangeSub[0] - bs.arrangeParentRow[0] - bs.arrangeParentRow[2], 1), JSON.stringify(ar));
  await hover('Copy Properties');
  add('Copy Properties: a hover opens it, Animations grey with no rows', same(subRows(), [['Transforms', true], ['Animations', false]]), JSON.stringify(subRows()));
  const sub = (label) => q(`const m = document.getElementById('arrange-menu').getBoundingClientRect(), p = document.querySelector('#context-menu [aria-label="${label}"]').getBoundingClientRect(), it = document.querySelector('#arrange-menu button'), t = it.querySelector('span').getBoundingClientRect(), c = getComputedStyle(it), g = getComputedStyle(document.querySelector('#arrange-menu button:disabled')); return JSON.stringify({ gap: m.left - p.right, top: m.top - p.top, w: m.width, h: m.height - [...document.querySelectorAll('#arrange-menu [data-ours]')].reduce((t, x) => t + x.offsetHeight, 0), row: it.getBoundingClientRect().height, text: t.left - m.left, font: c.fontSize, on: c.color, grey: g.color, radius: getComputedStyle(document.getElementById('arrange-menu')).borderRadius });`);
  const cs = sub('Copy Properties');
  add('Copy Properties rows: box', near(cs.gap, bs.copySub[0] - bs.copyParentRow[0] - bs.copyParentRow[2], 1) && near(cs.top, 0) && near(cs.w, bs.copySub[2]) && near(cs.h, bs.copySub[3]) && near(cs.row, bs.copySubRow[3]) && near(cs.text, bs.rowTextLeft), JSON.stringify(cs));
  add('Copy Properties rows: type', cs.font === bs.fontSize && cs.on === bs.on && cs.grey === bs.grey && cs.radius === bs.subRadius, JSON.stringify(cs));
  await clickSel(`document.querySelector('#arrange-menu [aria-label="Animations"]')`, 150);
  add('A press on a grey row leaves the menu open', q(`return JSON.stringify(!document.getElementById('arrange-menu').hidden && !document.getElementById('context-menu').hidden);`));
  await hover('Paste Properties');
  add('Paste Properties: three rows, all grey with nothing copied', same(subRows(), [['Transforms', false], ['Animations', false], ['Replace Animations', false]]), JSON.stringify(subRows()));
  const ps = sub('Paste Properties');
  add('Paste Properties rows: box', near(ps.top, 0) && near(ps.w, bs.pasteSub[2]) && near(ps.h, bs.pasteSub[3]), JSON.stringify(ps));
  await hover('Duplicate');
  add('A hover on another row closes them', q(`return JSON.stringify(document.getElementById('arrange-menu').hidden);`));

  await menu('a'); await hover('Copy Properties');
  add('Copy: Animations on for a block with rows', same(subRows(), [['Transforms', true], ['Animations', true]]), JSON.stringify(subRows()));
  await press('Animations');
  add('Copy: an on row closes the menu', q(`return JSON.stringify(document.getElementById('arrange-menu').hidden && document.getElementById('context-menu').hidden);`));
  await menu('b'); await hover('Paste Properties');
  add('After copying animations: Transforms grey, the other two on', same(subRows(), [['Transforms', false], ['Animations', true], ['Replace Animations', true]]), JSON.stringify(subRows()));
  await press('Animations');
  add('Animations on a block with none: the rows in order', same(anims('b'), ['p1', 'p2']), JSON.stringify(anims('b')));
  add('The block carries data-has-block-animations', q(`return JSON.stringify(d.querySelector('.fe-block[data-block-id="b"] .sqs-block').hasAttribute('data-has-block-animations'));`));
  await paste('b', 'Animations');
  add('Animations twice: four rows', same(anims('b'), ['p1', 'p2', 'p1', 'p2']), JSON.stringify(anims('b')));
  undoNow(); add('One undo for one paste', same(anims('b'), ['p1', 'p2']), JSON.stringify(anims('b')));
  undoNow(); add('Undo back to none, the mark goes', same(anims('b'), []) && q(`return JSON.stringify(!d.querySelector('.fe-block[data-block-id="b"] .sqs-block').hasAttribute('data-has-block-animations'));`), JSON.stringify(anims('b')));
  await paste('c', 'Replace Animations');
  add('Replace Animations: the copied rows only', same(anims('c'), ['p1', 'p2']), JSON.stringify(anims('c')));
  undoNow(); add('Replace Animations: one undo restores', same(anims('c'), ['p3']), JSON.stringify(anims('c')));
  await paste('c', 'Animations');
  add('Animations keeps its own rows first', same(anims('c'), ['p3', 'p1', 'p2']), JSON.stringify(anims('c')));
  await copyAnim('z');
  q(`const b = fe.model.sections[0].blocks.find((x) => x.id === 'z'); b.animations.push({ ...b.animations[0], preset: 'later' }); return 'true';`);
  await paste('e', 'Replace Animations');
  add('The clip is what the block had at the copy', same(anims('e'), ['p9']), JSON.stringify(anims('e')));
  q(`const b = fe.model.sections[0].blocks.find((x) => x.id === 'z'); b.animations.pop(); return 'true';`);

  // Grey copy keeps the clip; the clip reaches another section.
  load(); await pause(200);
  await copyAnim('a');
  await menu('b'); await hover('Copy Properties'); await clickSel(`document.querySelector('#arrange-menu [aria-label="Animations"]')`, 120);
  await paste('o', 'Replace Animations');
  add('A grey copy keeps the clip; it reaches another section', same(anims('o'), ['p1', 'p2']), JSON.stringify(anims('o')));

  // One clip with the panel.
  load(); await pause(200);
  await copyAnim('a');
  const animTab = async (bid) => { q(`fe.select('s1', '${bid}'); await sleep(150); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(220); panel.querySelector('[data-btab="Animation"]').click(); await sleep(180); return 'true';`); };
  await animTab('b');
  await clickSel(act('listacts'), 180);
  add('The panel can paste what the menu copied', q(`const p = pop.querySelector('[data-an-clip="paste"]'); return JSON.stringify(!!p && !p.disabled);`));
  q(`pop.querySelector('[data-an-clip="paste"]').click(); await sleep(200); return 'true';`);
  add('The panel paste adds the rows', same(anims('b'), ['p1', 'p2']), JSON.stringify(anims('b')));
  await animTab('c');
  await clickSel(act('listacts'), 180);
  q(`pop.querySelector('[data-an-clip="copy"]').click(); await sleep(200); return 'true';`);
  q(`fe.select('s1', 'e'); await sleep(150); return 'true';`);
  await paste('e', 'Replace Animations');
  add('The menu pastes what the panel copied', same(anims('e'), ['p3']), JSON.stringify(anims('e')));

  // One clip for both kinds, and Transforms.
  load(); await pause(200);
  await copyAnim('a');
  await menu('a'); await hover('Copy Properties'); await press('Transforms');
  await menu('b'); await hover('Paste Properties');
  add('Copying transforms greys the animation rows', same(subRows(), [['Transforms', true], ['Animations', false], ['Replace Animations', false]]), JSON.stringify(subRows()));
  await press('Transforms');
  const des = (bid) => q(`const b = fe.model.sections.flatMap((s) => s.blocks).find((x) => x.id === '${bid}'); return JSON.stringify([b.design?.opacity ?? null, b.design?.rotate ?? null]);`);
  add('Transforms paste the values', same(des('b'), [50, 10]), JSON.stringify(des('b')));
  await menu('e'); await hover('Copy Properties'); await press('Transforms');
  await paste('c', 'Transforms');
  add('Transforms from a block with defaults reset the target', same(des('c'), [null, null]), JSON.stringify(des('c')));
  undoNow(); add('Transforms: one undo restores', same(des('c'), [80, 30]), JSON.stringify(des('c')));
  await copyAnim('a');
  await menu('b'); await hover('Paste Properties');
  add('Copying animations greys Transforms', same(subRows(), [['Transforms', false], ['Animations', true], ['Replace Animations', true]]), JSON.stringify(subRows()));

  // A paste goes to the block the menu opened on, not to the rest of a group.
  load(); await pause(200);
  await copyAnim('a');
  q(`fe.select('s1', 'b'); await sleep(100); return 'true';`);
  const ec = q(`const f = fr.getBoundingClientRect(), r = d.querySelector('.fe-block[data-block-id="e"]').getBoundingClientRect(); return JSON.stringify([f.left + r.left + r.width / 2, f.top + r.top + r.height / 2]);`);
  mouse(S, 'move', ec[0], ec[1], { mods: ['Shift'] }); await pause(60); mouse(S, 'down', ec[0], ec[1], { buttons: 1, mods: ['Shift'] }); await pause(40); mouse(S, 'up', ec[0], ec[1], { mods: ['Shift'] }); await pause(200);
  const grouped = q(`return JSON.stringify(!!d.querySelector('.fe-indicator.is-group'));`);
  await menu('b');
  const dropped = q(`return JSON.stringify(!d.querySelector('.fe-indicator.is-group'));`);
  await hover('Paste Properties'); await press('Replace Animations');
  add('A right press on a group leaves that block; the paste goes to it', grouped && dropped && same(anims('b'), ['p1', 'p2']) && same(anims('e'), []), JSON.stringify([grouped, dropped, anims('b'), anims('e')]));
}

// The editor's stage square on an On Hover row (CAP-T15STAGE.json, CAP-T15STAGE2.json, CAP-T15STAGE3.json): still after a
// change and on Preview; the mouse on the stage plays it once, End's scale squared, there and back.
{
  const R = (n) => JSON.parse(readFileSync(new URL(`../parity/findings/${n}.json`, import.meta.url))).reads;
  const sx = (m) => (!m || m === 'none' ? 1 : parseFloat(m.slice(7)));
  const motion = (frames) => { const v = frames.map(([t, m]) => [t, sx(m)]), moving = v.filter(([, x]) => Math.abs(x - 1) > 0.001); if (!moving.length) return null; const peak = Math.max(...v.map(([, x]) => x)), t0 = moving[0][0], top = v.find(([, x]) => x >= peak - 0.01)[0], back = v.find(([t, x]) => t > top && x < peak - 0.01)?.[0], end = moving.at(-1)[0]; return { peak: Math.round(peak * 1000) / 1000, up: top - t0, back: back == null ? null : back - t0, end: end - t0 }; };
  const theirs = (r) => motion(r.frames.map((f) => [f[0], f[1][0][0]]));
  const watch = (ms) => q(`const w = window.__stw = []; const t0 = window.__stwT0 = performance.now(); const tick = () => { const e = panel.querySelector('.an-stage .an-sq'); w.push([Math.round(performance.now() - t0), e ? getComputedStyle(e).transform : null]); if (performance.now() - t0 < ${ms}) requestAnimationFrame(tick); }; requestAnimationFrame(tick); return 'true';`);
  const frames = () => q(`return JSON.stringify(window.__stw);`);
  await fresh('Shape');
  await clickSel(act('add'));
  await clickSel(act('blank'));
  const stage = q(`const r = panel.querySelector('.an-stage').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`);
  watch(2500); q(`const e = panel.querySelector('[data-afield="end:2X"]'); e.focus(); e.value = '150%'; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(100); return 'true';`); await pause(2700);
  const ch = motion(frames()), ch0 = theirs(R('CAP-T15STAGE2').change);
  add('Stage square: still after Scale X goes to 150% on On Hover', ch === null && ch0 === null, JSON.stringify(ch));
  watch(3000); await clickSel(act('play'), 60); await pause(3200);
  const pv = motion(frames());
  add('Stage square: still while Preview plays the block', pv === null && theirs(R('CAP-T15STAGE2').preview) === null, JSON.stringify(pv));
  // D of an ease-out fitted to the run out, p = 1 - (1 - (t - ts) / D)^3 (as in CAP-T15STAGE5-PREDICTED.json).
  const fitD = (pairs) => { const peak = Math.max(...pairs.map(([, x]) => x)), at = pairs.findIndex(([, x]) => x >= peak - 1e-4), fwd = pairs.slice(0, at + 1).map(([t, x]) => [t, (x - 1) / (peak - 1)]); let best = null; for (let D = 100; D <= 5000; D += 5) for (let ts = fwd[0][0] - 50; ts <= fwd[0][0] + 400; ts += 4) { let e = 0; for (const [t, p] of fwd) { const x = Math.min(Math.max((t - ts) / D, 0), 1); e += (1 - (1 - x) ** 3 - p) ** 2; } if (!best || e < best.e) best = { D, e }; } return best.D; };
  const oursPairs = (f) => f.map(([t, m]) => [t, sx(m)]), theirPairs = (r) => r.frames.map((f) => [f[0], sx(f[1][0][0])]);
  const hoverRun = async (ms) => { mouse(S, 'move', stage[0], stage[1] + 120); await pause(1600); watch(ms); mouse(S, 'move', stage[0], stage[1]); await pause(ms + 200); return frames(); };
  const h1 = await hoverRun(3000), hv = motion(h1), hv0 = theirs(R('CAP-T15STAGE3').hover), dOurs = hv && fitD(oursPairs(h1)), dThem = fitD(theirPairs(R('CAP-T15STAGE3').hover));
  add(`Stage square: the mouse on it plays it once, to Scale X ${hv0.peak} and back, out in ${dThem} ms at Duration 0.4s`, !!hv && near(hv.peak, hv0.peak, 0.01) && hv.back != null && Math.abs(dOurs - dThem) <= 0.1 * dThem, JSON.stringify({ ...hv, D: dOurs }));
  watch(1500); await pause(1700);
  add('Stage square: resting on it, it does not play again', motion(frames()) === null, 'it played');
  await clickSel(`panel.querySelector('[data-anim="tab"][data-v="Timing"]')`, 260);
  q(`const e = panel.querySelector('[data-afield="duration"]'); e.focus(); e.value = '1s'; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150); e.blur(); return 'true';`);
  const h2 = await hoverRun(4200), d1 = h2 && motion(h2) && fitD(oursPairs(h2)), d1Them = fitD(theirPairs(R('CAP-T15STAGE4').d1));
  add(`Stage square: at Duration 1s it goes out in ${d1Them} ms, as read`, !!d1 && Math.abs(d1 - d1Them) <= 0.1 * d1Them, String(d1));

  // The other triggers (CAP-T15STAGE6-*.json, one read each at Duration 0.4s): still after a change; the mouse on the square
  // plays it. On Press as On Hover; a Loop twice in the Duration, then at its End; On Appear and On Scroll from their Start.
  const settle = async () => { mouse(S, 'move', stage[0], stage[1] + 120); await pause(400); };
  for (const [name, n, tab] of [['On Press', 'PRESS', 'end'], ['Loop', 'LOOP', 'end'], ['On Scroll', 'SCROLL', 'start'], ['On Appear', 'APPEAR', 'start']]) {
    const T = R(`CAP-T15STAGE6-${n}`);
    await settle(); await fresh('Shape'); await clickSel(act('add')); await pickTrigger(name); await clickSel(act('blank'));
    const fill = (k) => q(`const e = panel.querySelector('[data-afield="${tab}:${k}"]'); e.focus(); e.value = '150%'; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(100); return 'true';`);
    fill('3Y'); await pause(1500); watch(2500); fill('2X'); await pause(2700);
    const c = motion(frames());
    add(`Stage square on ${name}: still after Scale X goes to 150%`, c === null && theirs(T.change) === null, JSON.stringify(c));
    const h = await hoverRun(3000), mine = oursPairs(h), them = theirPairs(T.hover), hm = motion(h), ht = theirs(T.hover);
    const snaps = (v) => v.filter(([, x], i) => i && x < v[i - 1][1] - 0.5).length;
    const run = (v) => { const m = v.filter(([, x]) => Math.abs(x - 1) > 0.001); return m.length ? [Math.round(Math.max(...v.map(([, x]) => x)) * 100) / 100, Math.round(m[0][1] * 100) / 100, m.at(-1)[0] - m[0][0]] : null; };
    let ok, got;
    if (n === 'PRESS') { const a1 = fitD(mine), b1 = fitD(them); got = { ...hm, D: a1, theirs: b1 }; ok = !!hm && near(hm.peak, ht.peak, 0.01) && hm.back != null && Math.abs(a1 - b1) <= 0.1 * b1; }
    else if (n === 'LOOP') { const a1 = fitD(mine), b1 = fitD(them); got = { snaps: snaps(mine), last: mine.at(-1)[1], D: a1, theirs: [snaps(them), them.at(-1)[1], b1] }; ok = !!hm && snaps(mine) === 1 && snaps(them) === 1 && near(mine.at(-1)[1], them.at(-1)[1], 0.01) && Math.abs(a1 - b1) <= 0.1 * b1; }
    else { const a1 = run(mine), b1 = run(them); got = { ours: a1, theirs: b1 }; ok = !!a1 && near(a1[0], b1[0], 0.01) && near(a1[1], b1[1], 0.05) && Math.abs(a1[2] - b1[2]) <= 0.15 * b1[2]; }
    add(`Stage square on ${name}: the mouse on it plays it as read`, ok, JSON.stringify(got));
  }
  // A second read (CAP-T15STAGE7-*.json): Loop and On Appear at Duration 1.2s run in the Duration; a Ping Pong Loop goes out
  // and straight back on its ease, once; the stage clips the square (held shot: 70 of its 81 px show).
  const setup = async (name, tab, more = async () => {}) => {
    await settle(); await fresh('Shape'); await clickSel(act('add')); await pickTrigger(name); await clickSel(act('blank'));
    for (const k of ['3Y', '2X']) { q(`const e = panel.querySelector('[data-afield="${tab}:${k}"]'); e.focus(); e.value = '150%'; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(100); e.blur(); return 'true';`); await pause(300); }
    await clickSel(`panel.querySelector('[data-anim="tab"][data-v="Timing"]')`, 260); await more();
  };
  const duration = async (v) => { q(`const e = panel.querySelector('[data-afield="duration"]'); e.focus(); e.value = '${v}'; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150); e.blur(); return 'true';`); await pause(300); };
  const snapsOf = (v) => v.filter(([, x], i) => i && x < v[i - 1][1] - 0.5).length;
  await setup('Loop', 'end', () => duration('1.2s'));
  { const mine = oursPairs(await hoverRun(3200)), them = theirPairs(R('CAP-T15STAGE7-LOOP12').hover), a1 = fitD(mine), b1 = fitD(them);
    add(`Stage square on Loop at 1.2s: out in ${b1} ms, twice, as read`, snapsOf(mine) === 1 && snapsOf(them) === 1 && Math.abs(a1 - b1) <= 0.1 * b1, JSON.stringify([a1, snapsOf(mine)]));
    const clip = q(`const st = panel.querySelector('.an-stage'), r = st.getBoundingClientRect(), b = st.querySelector('.an-sq').getBoundingClientRect(); return JSON.stringify([getComputedStyle(st).overflow, Math.round(b.height), Math.round(r.height)]);`);
    add('Stage square: grown past the stage, it is cut to the stage', clip[0] === 'hidden' && clip[1] > clip[2] && clip[2] === 70, JSON.stringify(clip)); }
  await setup('On Appear', 'start', () => duration('1.2s'));
  { const run = (v) => { const m = v.filter(([, x]) => Math.abs(x - 1) > 0.001); return m.length ? m.at(-1)[0] - m[0][0] : null; };
    const mine = oursPairs(await hoverRun(2500)), them = theirPairs(R('CAP-T15STAGE7-APPEAR12').hover), a1 = run(mine), b1 = run(them);
    add(`Stage square on On Appear at 1.2s: back to rest in ${b1} ms, as read`, a1 != null && Math.abs(a1 - b1) <= 0.15 * b1 && near(mine.find(([, x]) => x !== 1)[1], 2.25, 0.05), String(a1)); }
  await setup('Loop', 'end', async () => { await clickSel(`panel.querySelector('.an-sel')`); await clickSel(`document.querySelector('[data-an-opt="Ping Pong"]')`); });
  { const mine = oursPairs(await hoverRun(2500)), them = theirPairs(R('CAP-T15STAGE7-PINGPONG').hover), ok = (v) => snapsOf(v) === 0 && near(Math.max(...v.map(([, x]) => x)), 2.25, 0.01) && near(v.at(-1)[1], 1, 0.001);
    add('Stage square on a Ping Pong Loop: out and back on its ease, once, then at rest', ok(mine) && ok(them), JSON.stringify([snapsOf(mine), mine.at(-1)[1]])); }
  // A preset's editor (CAP-T15STAGE8-GROW.json, opened by Grow's unnamed Edit button, pressed by an on-top check against its
  // tile): the same stage. Still after Opacity goes to 50% on End; the mouse on it plays End once, to Grow's scale squared, and back.
  await settle(); await fresh('Shape'); await clickSel(act('add')); await clickRadio('hover-1', 120); await clickSel(act('gear')); await pause(3000);
  { const T = R('CAP-T15STAGE8-GROW');
    watch(2500); q(`const e = panel.querySelector('[data-afield="end:0"]'); e.focus(); e.value = '50%'; e.dispatchEvent(new Event('change', { bubbles: true })); await sleep(100); e.blur(); return 'true';`); await pause(2700);
    const c = motion(frames());
    add('Stage square in a preset\'s editor: still after Opacity goes to 50%', c === null && theirs(T.change) === null, JSON.stringify(c));
    const hm = motion(await hoverRun(2600)), ht = theirs(T.hover);
    add(`Stage square in a preset's editor: the mouse on it plays Grow to ${ht.peak} and back in ${ht.end} ms, as read`, !!hm && near(hm.peak, ht.peak, 0.015) && Math.abs(hm.end - ht.end) <= 0.15 * ht.end, JSON.stringify(hm)); }
  // Opening a preset's editor plays it once on the stage: Float moves first about 800 ms after the press's click, down to its
  // End's scale squared, back to rest, then still. The click, not the pointerdown, starts it: with the tile's Edit held 1.5 s
  // and 0.8 s between down and up it first moved 777 and 817 ms after the click, 2333 and 1680 after the pointerdown
  // (CAP-T15FLOATHOLD1.json, CAP-T15FLOATHOLD2.json; CAP-T15FLOATOPEN1/2 read 844 and 845 from an unsplit press).
  // The oracle's times run from its press's click on the page clock (scripts/oracle-capture.mjs watchFresh), so ours do too: a
  // capture listener stamps the pointerdown and the click on watch's clock, and the spawns before the press don't count. Ours is
  // pressed twice, held 0.8 s and 1.5 s as the oracle's were, each against the read with that hold. A play timed from the
  // pointerdown moves by the difference in the two holds, so no one timer passes both within 150 ms (777 and 817 differ by 40).
  // That needs the stamped holds at least 400 ms apart; closer ones can't tell the two apart, so the row fails. Load that
  // stretches a hold is fine otherwise: the click stays the clock. A third press has no hold, against both unsplit reads
  // (CAP-T15FLOATOPEN1/2: 844 and 845 ms, from their pointerdown, since those reads stamp no click; down to click is a few ms).
  // Ours is one click in one CDP step and timed from our click, the app's clock, so load between down and up can't move our
  // start (two spawns apart it reached 2.9 s; task-ec1372530f005f39). So a play that waits on the pointerdown only after a
  // long hold (the later of click + 470 and pointerdown + 1300, which passes both holds) fails here at about 1640 ms. A gap
  // makes the quick press a hold and hides that play: the later of click + 470 and pointerdown + X starts about X - gap - 330
  // ms after our click, so a gap of g lets X up to about 670 + g pass. One step stamps 1-3 ms; a stall inside it (330 to 500
  // ms read) let X = 1100 pass. So a stamped down to click over 50 ms presses again on a fresh block, up to 3 tries, and the
  // last one over 50 ms fails as "press gap" (task-bd8894c04cbd8427, task-2993be0c394525e1). Every try's gap goes in the line.
  { const sum = (v) => { const m = v.filter(([, x]) => Math.abs(x - 1) > 0.002); return m.length ? { start: m[0][0], end: m.at(-1)[0], min: Math.round(Math.min(...v.map(([, x]) => x)) * 1000) / 1000, last: v.at(-1)[1] } : null; };
    // Once: from its first move to its last, down to its low with no rise on the way and back with no fall (a second play shows one).
    const once = (v) => { const w = v.map(([, x]) => x), i = w.findIndex((x) => Math.abs(x - 1) > 0.002), j = w.findLastIndex((x) => Math.abs(x - 1) > 0.002); if (i < 0) return false; const r = w.slice(i, j + 1), lo = r.indexOf(Math.min(...r)); let m = r[0]; return r.every((x, k) => { if (k === lo) m = x; const ok = k <= lo ? x <= m + 0.003 : x >= m - 0.003; m = k <= lo ? Math.min(m, x) : Math.max(m, x); return ok; }); };
    // Each read's square from its zero: the click after a hold, the pointerdown on a quick press. Ours is from our click.
    const read = (name, label, at) => { const H = JSON.parse(readFileSync(new URL(`../parity/findings/${name}.json`, import.meta.url))).reads[label]; return { H, them: H.frames.map((f) => [f[0] - (at === 'click' ? H.click : H.down), f.slice(1).find((e) => e[0][0] >= 595 && e[0][0] <= 612 && e[0][1] >= 365 && e[0][1] <= 390 && e[0][2] < 45)]).filter(([, e]) => e).map(([t, e]) => [t, sx(e[1])]) }; };
    const run = async (names, label, holdMs) => {
      const at = holdMs ? 'click' : 'pointerdown', reads = names.map((n) => read(n, label, at)), { H } = reads[0];
      await settle(); await fresh('Shape'); await clickSel(act('add')); await pickTrigger('Loop'); await clickRadio('loop-2', 120); await pause(600);
      // The watch and the press stamps start in one step, and the watch runs to 6000 ms after the stamped click as well as
      // holdMs + 7000 from its start: spawns before the press can't eat the play's end (task-507949c82e6a468a).
      q(`const w = window.__stw = [], p = window.__stwP = {}, t0 = window.__stwT0 = performance.now(); window.__stwDone = false; for (const ty of ['pointerdown', 'click']) addEventListener(ty, () => { if (p[ty] == null) p[ty] = Math.round(performance.now() - t0); }, { capture: true, once: true }); const tick = () => { const e = panel.querySelector('.an-stage .an-sq'), n = performance.now() - t0; w.push([Math.round(n), e ? getComputedStyle(e).transform : null]); if (n < ${holdMs + 7000} || (p.click != null && n < p.click + 6000)) requestAnimationFrame(tick); else window.__stwDone = true; }; requestAnimationFrame(tick); return 'true';`);
      const gear = q(`const r = panel.querySelector('[data-anim="gear"]').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`);
      if (holdMs) { mouse(S, 'move', gear[0], gear[1]); mouse(S, 'down', gear[0], gear[1], { buttons: 1 }); await pause(holdMs); mouse(S, 'up', gear[0], gear[1]); }
      else browser(S, 'click', '#block-panel [data-anim="gear"]');
      await pause(6200);
      const press = q(`for (let i = 0; i < 100 && !window.__stwDone; i++) await sleep(50); return JSON.stringify(window.__stwP);`), click = press.click;
      const mine = Number.isFinite(click) ? oursPairs(frames()).map(([t, x]) => [t - click, x]) : [];
      const a = sum(mine), held = click - press.pointerdown, theirHeld = holdMs ? H.click - H.down : null, bs = reads.map((r) => sum(r.them)), b = bs[0];
      const why = [!holdMs && !(held <= 50) && `press gap ${held} ms, over 50`, !a && 'no play', a && !once(mine) && 'not once', ...reads.flatMap(({ them }, k) => { const b = bs[k], n = names.length > 1 ? ` (${names[k]})` : ''; return [!once(them) && `theirs not once${n}`, a && !near(a.min, b.min, 0.01) && `low${n}`, a && Math.abs(a.end - b.end) > 0.15 * b.end && `end${n}`, a && Math.abs(a.start - b.start) > 150 && `start${n}`]; }), a && !near(a.last, 1, 0.001) && 'last'].filter(Boolean);
      return { b, why, said: { held, theirHeld, ours: a, theirs: names.length > 1 ? bs : b, press } };
    };
    const r8 = await run(['CAP-T15FLOATHOLD2'], 'open, held 0.8 s', 800), r15 = await run(['CAP-T15FLOATHOLD1'], 'open, held 1.5 s', 1500);
    let r0; const gaps = [];
    for (let k = 0; k < 3 && !(r0?.said.held <= 50); k++) { r0 = await run(['CAP-T15FLOATOPEN1', 'CAP-T15FLOATOPEN2'], 'open', 0); gaps.push(r0.said.held); }
    const what = `Stage square: opening Float's editor plays it once, from ${r8.b.start} and ${r15.b.start} ms after the click (held 0.8 s and 1.5 s) and ${r0.b.start} after a quick press's pointerdown, down to ${r15.b.min}, at rest by ${r15.b.end} ms, as read`;
    const apart = r15.said.held - r8.said.held >= 400;
    add(what, apart && !r8.why.length && !r15.why.length && !r0.why.length, JSON.stringify({ apart: apart || `holds ${r8.said.held} and ${r15.said.held} ms, under 400 apart`, 'held 0.8 s': { off: r8.why, ...r8.said }, 'held 1.5 s': { off: r15.why, ...r15.said }, quick: { off: r0.why, gaps, ...r0.said } })); }
  // Follow on the stage, a table of two agreed reads (CAP-T15STAGE6-FOLLOW.json, CAP-T15STAGE7-FOLLOW6.json) at Scale 150% by 150%:
  // still a while after the mouse comes on (692 and 1230 ms in these reads; ours 751, the median of 4 reads that vary), up to 1.837 in 1.5 s, down to 0.889, then at rest.
  await setup('Follow', 'end');
  { const shape = (v) => { const i = v.findIndex(([, x]) => Math.abs(x - 1) > 0.001); if (i < 1) return null; const t0 = v[i - 1][0], w = v.slice(i - 1).map(([t, x]) => [t - t0, x]); const top = w.reduce((a, b) => (b[1] > a[1] ? b : a)), low = w.filter(([t]) => t > top[0]).reduce((a, b) => (b[1] < a[1] ? b : a), [0, 9]); return { start: t0, peak: Math.round(top[1] * 1000) / 1000, at: top[0], dip: Math.round(low[1] * 1000) / 1000, dipAt: low[0], last: w.at(-1)[1] }; };
    const mine = shape(oursPairs(await hoverRun(5200))), r1 = shape(theirPairs(R('CAP-T15STAGE6-FOLLOW').hover)), r2 = shape(theirPairs(R('CAP-T15STAGE7-FOLLOW6').hover));
    add(`Stage square on Follow: still ${r2.start} to ${r1.start} ms, to ${r2.peak} at ${r2.at} ms, down to ${r2.dip}, then at rest, as read`, !!mine && mine.start >= r2.start - 100 && mine.start <= r1.start + 100 && near(mine.peak, r1.peak, 0.02) && near(mine.peak, r2.peak, 0.02) && Math.abs(mine.at - r2.at) <= 100 && Math.abs(mine.at - r1.at) <= 100 && near(mine.dip, r2.dip, 0.02) && Math.abs(mine.dipAt - r2.dipAt) <= 100 && near(mine.last, 1, 0.003), JSON.stringify({ mine, r1, r2 })); }
  await settle();
}

// loop pause (ours, not read): a Loop row with Pause on hover holds in Preview while the pointer is on its block and goes
// on when it leaves; the published page has one Pause motion button that holds every loop and then reads Play motion.
{
  viewport(S, 1600, 1000);
  await fresh();
  await clickSel(act('add')); await pickTrigger('Loop'); await clickRadio('loop-1', 300); await clickSel(act('gear')); await clickTab('Timing');
  // Pause on hover ends the Loop's Timing rows, under Repeat (anim-loop-count.js): scrolled to the panel's middle, clear of the sticky foot.
  await clickSel(`(() => { const e = panel.querySelector('input[data-afield="hoverPause"]').closest('label'); e.scrollIntoView({ block: 'center', behavior: 'instant' }); return e; })()`);
  const on = model()[0]?.hoverPause === true;
  add('loop pause: the Timing switch sets Pause on hover', on, JSON.stringify(model()));
  q(`document.getElementById('preview').click(); await sleep(1000); return 'true';`);
  const turn = () => q(`return JSON.stringify(W.getComputedStyle(d.querySelector('.fe-block[data-block-id="${id}"]')).transform);`);
  const two = async () => { const a = turn(); await pause(400); return [a, turn()]; };
  const at = q(`const f = fr.getBoundingClientRect(), r = d.querySelector('.fe-block[data-block-id="${id}"]').getBoundingClientRect(); return JSON.stringify([f.left + r.left + r.width / 2, f.top + r.top + r.height / 2, f.left + 8, f.top + 8]);`);
  mouse(S, 'move', at[0], at[1]); await pause(300);
  const held = await two();
  add('loop pause: in Preview it holds while pointed at', on && held[0] !== 'none' && held[0] === held[1], JSON.stringify(held));
  mouse(S, 'move', at[2], at[3]); await pause(300);
  const going = await two();
  add('loop pause: it goes on when the pointer leaves', on && going[0] !== going[1], JSON.stringify(going));
  q(`document.getElementById('preview').click(); await sleep(300); localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true';`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const pg = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const e = document.querySelector('.fe-block[data-block-id="${id}"]'), t = () => getComputedStyle(e).transform, btns = () => [...document.querySelectorAll('button')].filter((b) => /^(Pause|Play) motion$/.test(b.textContent.trim())); ${body} })()`);
  const b0 = pg(`e.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(400); const b = btns(), r = b[0]?.getBoundingClientRect(); return JSON.stringify({ names: b.map((x) => x.textContent.trim()), at: r ? [r.left + r.width / 2, r.top + r.height / 2] : null });`);
  add('loop pause: the published page has one Pause motion button', b0.names.length === 1 && b0.names[0] === 'Pause motion', JSON.stringify(b0));
  if (b0.at) { mouse(S, 'move', b0.at[0], b0.at[1]); await pause(60); mouse(S, 'down', b0.at[0], b0.at[1], { buttons: 1 }); await pause(40); mouse(S, 'up', b0.at[0], b0.at[1]); await pause(300); }
  const after = pg(`const a = t(); await sleep(500); const out = { a, b: t(), names: btns().map((x) => x.textContent.trim()), kept: sessionStorage.getItem('fe-motion-paused') }; sessionStorage.removeItem('fe-motion-paused'); return JSON.stringify(out);`);
  add('loop pause: pressed, every loop holds and it reads Play motion', !!b0.at && after.a !== 'none' && after.a === after.b && after.names.join() === 'Play motion' && after.kept === '1', JSON.stringify(after));
}

// tilt (ours, not read): Follow's third Motion turns the block toward the pointer by up to its Max angle (anim-tilt.js), in
// Preview and on the published page, and back to none within 1 s when the pointer leaves.
{
  const { tiltAt } = await import('../app/src/anim-tilt.js');
  const t = tiltAt({ left: 0, top: 0, width: 200, height: 100 }, 200, 50, 10);
  add('tilt: the right edge turns Y by the Max angle and X not at all', t?.ry === 10 && t?.rx === 0, JSON.stringify(t));
  viewport(S, 1600, 1000);
  await fresh();
  await clickSel(act('add')); await pickTrigger('Follow'); await clickRadio('follow-1', 300); await clickSel(act('gear')); await clickTab('Timing');
  await clickSel(`panel.querySelector('.an-sel[data-key="motion"]')`); await clickSel(`[...pop.querySelectorAll('[data-an-opt]')].find((e) => e.textContent === 'Tilt')`);
  await clickTab('Range');
  add('tilt: Motion Tilt, its Range tab a Max angle of 10°', model()[0]?.motion === 'Tilt' && fieldsNow().join() === '10°', JSON.stringify([model()[0]?.motion, fieldsNow()]));
  const turnY = (s) => { const m = /rotateY\((-?[\d.e-]+)deg\)/.exec(String(s)); return m ? +m[1] : 0; };
  q(`document.getElementById('preview').click(); await sleep(600); return 'true';`);
  const inPreview = () => q(`return JSON.stringify(d.querySelector('.fe-block[data-block-id="${id}"]').style.transform);`);
  const at = q(`W.scrollTo(0, 0); const e = d.querySelector('.fe-block[data-block-id="${id}"]'); e.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(150); const f = fr.getBoundingClientRect(), r = e.getBoundingClientRect(); return JSON.stringify([f.left + r.right - 1, f.top + r.top + r.height / 2, f.left + 8, f.top + 8]);`);
  mouse(S, 'move', at[0] - 40, at[1]); await pause(100); mouse(S, 'move', at[0], at[1]); await pause(1500);
  const on = inPreview();
  add('tilt: in Preview the pointer at the right edge turns it near 10deg about Y', near(turnY(on), 10, 0.6), on);
  mouse(S, 'move', at[2], at[3]); await pause(1000);
  const off = inPreview();
  add('tilt: in Preview the pointer away, no turn within 1 s', Math.abs(turnY(off)) < 0.1, off);
  q(`document.getElementById('preview').click(); await sleep(300); localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(fe.model)); return 'true';`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const pat = evalJs(S, `(async () => { const e = document.querySelector('.fe-block[data-block-id="${id}"]'); e.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((res) => setTimeout(res, 300)); const r = e.getBoundingClientRect(); return JSON.stringify([r.right - 1, r.top + r.height / 2]); })()`);
  mouse(S, 'move', pat[0] - 40, pat[1]); await pause(100); mouse(S, 'move', pat[0], pat[1]); await pause(1500);
  const pub = evalJs(S, `(() => JSON.stringify(document.querySelector('.fe-block[data-block-id="${id}"]').style.transform))()`);
  add('tilt: the published page turns it near 10deg about Y too', near(turnY(pub), 10, 0.6), pub);
}

// less motion (anim-reduced.js, ours): each row says what a visitor who asks for less motion gets. An On Appear row
// set to Fade, in Preview with reduced motion emulated, fades in: opacity from 0 to 1, no transform on the way.
{
  const { reducedPlan } = await import('../app/src/anim-reduced.js');
  add('less motion: an On Appear row rests by default, Fade fades', reducedPlan({ trigger: 'appear' }) === 'still' && reducedPlan({ trigger: 'appear', reduced: 'fade' }) === 'fade', JSON.stringify([reducedPlan({ trigger: 'appear' }), reducedPlan({ trigger: 'appear', reduced: 'fade' })]));
  viewport(S, 1600, 1000);
  await fresh();
  await clickSel(act('add')); await pickTrigger('On Appear'); await clickRadio('appear-1', 300); await clickSel(act('gear')); await clickTab('Timing');
  // With less motion ends the Timing tab, past the panel's 500px on a Text's On Appear: scrolled to the panel's middle, clear of
  // the sticky foot, as pickSplit does; Back is scrolled to before its press after.
  await clickSel(`(() => { const e = panel.querySelector('.an-sel[data-key="reduced"]'); e?.scrollIntoView({ block: 'center', behavior: 'instant' }); return e; })()`); await clickSel(`[...pop.querySelectorAll('[data-an-opt]')].find((e) => e.textContent === 'Fade')`);
  add('less motion: Timing keeps With less motion Fade, and the preset', model()[0]?.reduced === 'Fade' && model()[0]?.preset === 'appear-1', JSON.stringify(model()[0]));
  for (let n = 0; n < 3 && !q(`return JSON.stringify(!!panel.querySelector('.an-list'));`); n++) await clickSel(`(() => { const e = panel.querySelector('.an-back'); e?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); return e; })()`);
  add('less motion: the list row shows its mark', q(`return JSON.stringify(!!panel.querySelector('.an-item .an-less'));`));
  const js = `(async () => { ${lib} const e = d.querySelector('.fe-block[data-block-id="${id}"]'); e.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(150); const seen = [];
    const read = () => { const c = W.getComputedStyle(e); seen.push([Number(c.opacity), c.transform, c.translate]); };
    document.getElementById('preview').click(); read(); const t0 = performance.now();
    while (performance.now() - t0 < 1500) { await new Promise((res) => requestAnimationFrame(res)); read(); }
    const reduced = W.matchMedia('(prefers-reduced-motion: reduce)').matches; document.getElementById('preview').click(); await sleep(300); return JSON.stringify({ reduced, seen }); })()`;
  const got = String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-reduced-motion', value: 'reduce' }], js })) : null;
  const flat = (x) => ['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(x[1]) && ['none', '0px', '0px 0px'].includes(x[2]);
  add('less motion: Fade in Preview, reduced motion emulated: opacity 0 to 1, transform none', !!got && got.reduced && got.seen[0][0] < 0.05 && got.seen.at(-1)[0] > 0.99 && got.seen.every(flat), got ? JSON.stringify([got.reduced, got.seen[0], got.seen.at(-1), got.seen.find((x) => !flat(x))]) : 'needs a cdp surface to emulate reduced motion');
}

writeFileSync(new URL('../parity/anim-check.json', import.meta.url), JSON.stringify({ pass, total, ...(known.length && { known }), results }, null, 2) + '\n');
console.log(`\nAnimation: ${pass}/${total}${known.length ? `, ${known.length} named known miss` : ''}`);
process.exit(pass + known.length === total && total > 0 ? 0 : 1);
