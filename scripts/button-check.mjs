// T5: a new button through the real menu, its Design tab, Fit, Fill and Alignment, pulls with the
// mouse, the phone's own container, against parity/findings/BUTTONDESIGN.json. Writes
// parity/button-check.json. Usage: FLUID_SURFACE=cdp:<port> npm run button-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, mouse, drag } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { near } from './lib/near.mjs';

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/BUTTONDESIGN.json', import.meta.url)));
const finding = (n) => JSON.parse(readFileSync(new URL(`../parity/findings/${n}.json`, import.meta.url))).reads;
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail) => { total++; if (ok) pass++; results.push({ what, ok }); console.log(`${what.padEnd(40)} ${ok ? 'match' : `DIFF ${detail}`}`); };
const sleep = 'const sleep = (ms) => new Promise((res) => setTimeout(res, ms));';

ensureVisible(S);
viewport(S, 1600, 1000);
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1800);
const sid = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].id))()`);
const spot = evalJs(S, `(async () => { ${sleep} const next = JSON.parse(JSON.stringify(fe.model)); next.sections[1].blocks = []; fe.load(next); await sleep(350); const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('.page-section')[1]; sec.scrollIntoView(); await sleep(200); const r = sec.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 40, Math.max(o.top + r.top + 30, 120)]); })()`);
mouse(S, 'move', spot[0], spot[1]); await pause(350);
const id = evalJs(S, `(async () => { ${sleep} const had = new Set(fe.model.sections[1].blocks.map((x) => x.id)); document.querySelector('[data-sc="add-block"]').click(); await sleep(200); document.querySelector('button[data-add="Button"]').click(); await sleep(350); return JSON.stringify(fe.model.sections[1].blocks.find((x) => !had.has(x.id)).id); })()`);
const J = JSON.stringify(id);
const openDesign = async () => evalJs(S, `(async () => { ${sleep} fe.select(${JSON.stringify(sid)}, ${J}); await sleep(150); const tb = document.querySelector('#block-toolbar [data-tb="edit"]'); const p = document.getElementById('block-panel'); if (p.hidden) tb.click(); await sleep(200); document.querySelector('[data-btab="Design"]').click(); await sleep(200); return 'true'; })()`);
const rows = () => evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#block-panel .bp-bs-title, #block-panel .bp-btn-row .sp-label, #block-panel .bp-thead span:first-child')].map((e) => e.textContent.trim())))()`);
const press = async (label) => { evalJs(S, `(() => { document.querySelector('#block-panel [aria-label="${label}"]').click(); return 'true'; })()`); await pause(250); };
const read = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument; const fe = d.querySelector('.fe-block-${id}'); const q = fe.getBoundingClientRect(); const all = [...fe.querySelectorAll('.sqs-block-button-container')]; const k = all.find((e) => e.offsetHeight) || all[0]; const a = k.querySelector('a'); const r = a.getBoundingClientRect(); const rd = (v) => Math.round(v * 10) / 10; return JSON.stringify({ count: all.length, area: fe && window.fe.model.sections[1].blocks.find((b) => b.id === ${J}).layout[document.getElementById('bp-mobile').classList.contains('is-on') ? 'mobile' : 'desktop'].area, block: [rd(q.width), rd(q.height)], a: [r.x - q.x, r.y - q.y, r.width, r.height].map(rd), pad: getComputedStyle(a).padding, cls: all.map((e) => [...e.classList].filter((c) => /--|stretched|system/.test(c)).join(' ')) }); })()`);
const classes = (x, want) => x.split(' ').filter((c) => /--|stretched/.test(c)).sort().join() === want.split(' ').sort().join();
const pull = async (dir, cols, rowsBy) => {
  const p = evalJs(S, `(async () => { ${sleep} fe.select(${JSON.stringify(sid)}, ${J}); await sleep(150); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), r = f.contentDocument.querySelector('.fe-handle[data-dir="${dir}"]').getBoundingClientRect(), m = fe.measure(${JSON.stringify(sid)}); return JSON.stringify({ x: o.left + r.x + r.width / 2, y: o.top + r.y + r.height / 2, col: m.colStart[2] - m.colStart[1], row: m.pitch }); })()`);
  console.log('DIAG pull', dir, JSON.stringify(p), JSON.stringify(evalJs(S, `(() => { const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), top = document.elementFromPoint(${p.x}, ${p.y}); const inner = f.contentDocument.elementFromPoint(${p.x} - o.left, ${p.y} - o.top); const h = f.contentDocument.querySelector('.fe-handle[data-dir="${dir}"]'); const r = h.getBoundingClientRect(); return JSON.stringify({ bp: fe.bp, sel: fe.sel, top: top && (top.id || top.className || top.tagName), inner: inner && (inner.className || inner.tagName).toString().slice(0, 80), h: [r.x, r.y, r.width, r.height], hcs: getComputedStyle(h).display + '/' + getComputedStyle(h).visibility + '/' + getComputedStyle(h).pointerEvents }); })()`)));
  drag(S, [p.x, p.y], [p.x + cols * p.col, p.y + rowsBy * p.row]); await pause(350);
  return read();
};
const setArea = async (area) => { evalJs(S, `(async () => { ${sleep} const next = JSON.parse(JSON.stringify(fe.model)); next.sections[1].blocks.find((x) => x.id === '${id}').layout.desktop.area = ${JSON.stringify(area)}; fe.load(next); await sleep(250); return 'true'; })()`); await pause(100); };

// Design tab.
await openDesign();
add('Design rows on Fill', rows().join() === [...F.designRows.fill].join(), rows());
let x = read();
add('Fill box', near(x.a, F.box.fill.a, 1) && x.pad === F.box.fill.padding && classes(x.cls[0], F.box.fill.container), JSON.stringify(x));
evalJs(S, `(() => { window.__start = JSON.stringify(fe.model); return 'true'; })()`);
const restore = async () => { evalJs(S, `(async () => { fe.load(JSON.parse(window.__start)); return 'true'; })()`); await pause(300); };
await press('Fit');
add('Design rows on Fit', rows().join() === [...F.designRows.fit].join(), rows());
x = read();
add('Fit box', near(x.a, F.box.fit.a, 1) && x.pad === F.box.fit.padding && classes(x.cls[0], F.box.fit.container), JSON.stringify(x));
await press('Align Left'); x = read();
add('Fit, Align Left', near(x.a, F.box.fitLeft.a, 1) && classes(x.cls[0], F.box.fitLeft.container), JSON.stringify(x));
await press('Align Right'); x = read();
add('Fit, Align Right', near(x.a, F.box.fitRight.a, 1) && classes(x.cls[0], F.box.fitRight.container), JSON.stringify(x));
evalJs(S, `(() => { fe.undo(); return 'true'; })()`); await pause(250); x = read();
add('Undo of Align Right is one step', classes(x.cls[0], F.box.fitLeft.container), JSON.stringify(x));
await press('Align Right'); await press('Fill'); x = read();
add('Fill keeps the alignment class', near(x.a, F.box.fillAfterRight.a, 1) && classes(x.cls[0], F.box.fillAfterRight.container), JSON.stringify(x));
await restore();

// The style list.
await openDesign();
const list = evalJs(S, `(async () => { ${sleep} document.querySelector('[data-bpstyle-toggle]').click(); await sleep(150); const panel = document.getElementById('block-panel').getBoundingClientRect(); return JSON.stringify({ opts: [...document.querySelectorAll('.bp-bs-opt')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.replace(/^Aa/, '').trim(), r.x - panel.x, r.width, r.height]; }), edit: document.querySelector('.bp-bs-edit').textContent.trim() }); })()`);
add('Style list', list.opts.map((o) => o[0]).join() === F.styleList.options.map((o) => o[0]).join() && list.opts.every((o) => o[2] === 276 && o[3] === 55) && list.edit.toUpperCase() === F.styleList.edit.text, JSON.stringify(list));
evalJs(S, `(async () => { document.querySelector('[data-bpstyle="secondary"]').click(); return 'true'; })()`); await pause(250);
const after = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument; const k = d.querySelector('.fe-block-${id} .sqs-block-button-container'); return JSON.stringify([k.dataset.buttonSize, k.dataset.buttonType]); })()`);
add('Secondary from the panel', after.join() === 'large,secondary', after);
evalJs(S, `(() => { fe.undo(); return 'true'; })()`); await pause(250);
await openDesign();
const ss = evalJs(S, `(async () => { ${sleep} document.querySelector('[data-bpstyle-toggle]').click(); await sleep(150); document.querySelector('[data-bpstyle-edit]').click(); await sleep(250); const p = document.getElementById('site-styles'); return JSON.stringify({ open: !p.hidden, text: p.innerText }); })()`);
add('Edit Button Styles opens Buttons', ss.open && /Buttons/.test(ss.text) && /Primary/i.test(ss.text), JSON.stringify(ss).slice(0, 120));
evalJs(S, `(() => { document.getElementById('site-styles-toggle').click(); return 'true'; })()`); await pause(200);

// Pulls on Fit, then on Fill.
await openDesign(); await press('Fit');
await setArea([1, 2, 7, 8]); x = await pull('s', 0, -4);
add('Fit: rows stop at 2', x.area.join() === F.fitPulls.steps[2][1].join() && near(x.a, F.fitPulls.steps[2][2], 1), JSON.stringify(x));
x = await pull('e', -1, 0); add('Fit e -1', x.area.join() === F.fitPulls.steps[3][1].join() && near(x.a, F.fitPulls.steps[3][2], 1), JSON.stringify(x));
x = await pull('e', -1, 0); add('Fit e -1 again', x.area.join() === F.fitPulls.steps[4][1].join() && near(x.a, F.fitPulls.steps[4][2], 1), JSON.stringify(x));
x = await pull('e', -1, 0); add('Fit e -1: wraps, one more row', x.area.join() === F.fitPulls.steps[5][1].join() && near(x.a, F.fitPulls.steps[5][2], 1.5), JSON.stringify(x));
x = await pull('e', -1, 0); add('Fit e -1: 3 columns is the least', x.area.join() === F.fitPulls.steps[6][1].join(), JSON.stringify(x));
x = await pull('s', 0, -2); add('Fit s -2 stays', x.area.join() === F.fitPulls.steps[7][1].join(), JSON.stringify(x));
await restore();
for (let n = 0; n < 5; n++) x = await pull('e', -1, 0);
add('Fill stops at 3 columns', x.area.join() === F.fillPulls.steps[4][0].join(), JSON.stringify(x));
x = await pull('s', 0, -1);
add('Fill then allows 1 row', x.area.join() === F.fillPulls.steps[5][0].join() && near(x.a, F.fillPulls.at1Row, 1), JSON.stringify(x));

// A long word does not break and sticks out on both sides.
evalJs(S, `(async () => { ${sleep} const next = JSON.parse(window.__start); const one = next.sections[1].blocks.find((x) => x.id === '${id}'); one.label = ${JSON.stringify(F.longWord.text)}; one.layout.desktop.area = [1, 2, 3, 5]; fe.load(next); await sleep(300); return 'true'; })()`); await pause(100);
x = read(); const wide = x.a[2];
add('Long word sticks out on both sides', wide > x.block[0] && Math.abs(x.a[0] + (wide - x.block[0]) / 2) < 1, JSON.stringify(x));

// The phone follows, then has its own.
await restore();
await openDesign(); await press('Fit');
evalJs(S, `(() => { fe.select(null); document.getElementById('bp-mobile').click(); return 'true'; })()`); await pause(700);
viewport(S, 1600, 1000);
await openDesign();
x = read();
add('Phone follows Fit: one container', x.count === 1 && near(x.a.slice(2), F.phone.desktopFit.a.slice(2), 1), JSON.stringify(x));
await press('Fill'); x = read();
add('Phone Fill adds system_mobile', x.count === 2 && x.cls[1].includes('system_mobile') && near(x.a, F.phone.mobileFill.a, 1), JSON.stringify(x));
await press('Fit'); await press('Align Left'); x = read();
add('Phone Fit, Align Left', x.cls[1].includes('--left') && near(x.a.slice(0, 1).concat(x.a.slice(2)), [0, ...F.phone.mobileFitLeft.a.slice(2)], 1), JSON.stringify(x));
evalJs(S, `(() => { fe.select(null); document.getElementById('bp-desktop').click(); return 'true'; })()`); await pause(700);
await openDesign(); await press('Align Right'); x = read();
add('Desktop change leaves the phone', x.cls[0].includes('--right') && x.cls[1].includes('--left') && near(x.a, F.box.fitRight.a, 1), JSON.stringify(x));

// A phone's least size, Fit and Fill (CAP-T5HANDLES.json, CAP-T5PHONE.json).
const oracleLink = (r) => { const b = r.block.box, a = (r.sel || r.inside).find((e) => e.tag === 'a').box; return [a[0] - b[0], a[1] - b[1], a[2], a[3]]; };
const phoneView = async () => { evalJs(S, `(() => { fe.select(null); document.getElementById('bp-mobile').click(); return 'true'; })()`); await pause(700); viewport(S, 1600, 1000); };
const deskView = async () => { evalJs(S, `(() => { fe.select(null); document.getElementById('bp-desktop').click(); return 'true'; })()`); await pause(700); };
const P5 = finding('CAP-T5PHONE'), H5 = finding('CAP-T5HANDLES');
const area = (x) => x.area.join('/');
await restore(); await deskView(); await openDesign(); await press('Fit');
await phoneView();
for (let n = 1; n <= 7; n++) {
  x = await pull('e', -1, 0); const o = H5[`phone e in ${n}`];
  add(`Phone Fit e in ${n}`, area(x) === o.block.mobile && near(x.a, oracleLink(o), 1.5), `${JSON.stringify(x)} ${o.block.mobile} ${oracleLink(o)}`);
}
x = await pull('s', 0, -1);
add('Phone Fit that wraps stays at 3 rows', area(x) === H5['phone s up 1'].block.mobile, JSON.stringify(x));
await deskView(); await restore(); await openDesign(); await press('Fit'); await press('Fill');
await phoneView();
for (let n = 1; n <= 8; n++) {
  x = await pull('e', -1, 0); const o = P5[`fill e in ${n}`];
  add(`Phone Fill e in ${n}`, area(x) === o.block.mobile && near(x.a, oracleLink(o), 1.5), `${JSON.stringify(x)} ${o.block.mobile} ${oracleLink(o)}`);
}
x = await pull('s', 0, -1); const o1 = P5['fill s up 1'];
add('Phone Fill s up: 1 row, 50 high', area(x) === o1.block.mobile && near(x.block, [o1.block.box[2], o1.block.box[3]], 1), `${JSON.stringify(x)} ${o1.block.mobile}`);
await deskView();

// The link editor suggests the site's pages as an address is typed: 'ab' leaves About, ArrowDown and Enter put its link in.
evalJs(S, `(async () => { ${sleep} const next = JSON.parse(window.__start); const one = next.sections[1].blocks.find((x) => x.id === '${id}'); delete one.href; delete one.newTab; fe.load(next); await sleep(300); return 'true'; })()`); await pause(100);
const sug = evalJs(S, `(async () => { ${sleep} fe.select(${JSON.stringify(sid)}, ${J}); await sleep(200); document.querySelector('#block-toolbar [data-tb="link"]').click(); await sleep(200);
  const P = document.getElementById('link-popover'), inp = P.querySelector('.lk-input'), list = P.querySelector('.lk-pages'), out = {};
  inp.value = 'ab'; inp.dispatchEvent(new Event('input', { bubbles: true })); await sleep(80);
  out.role = [inp.getAttribute('role'), list.getAttribute('role'), inp.getAttribute('aria-controls') === list.id && !!list.id];
  out.options = [...list.querySelectorAll('[role="option"]')].filter((o) => !o.hidden && !o.closest('[hidden]') && !list.hidden).map((o) => o.querySelector('span').textContent);
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); await sleep(60);
  const act = inp.getAttribute('aria-activedescendant'); out.active = act ? document.getElementById(act)?.dataset.href : null;
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(200);
  out.value = inp.value; out.model = fe.model.sections[1].blocks.find((x) => x.id === ${J}).href || '';
  out.a = document.getElementById('site-frame').contentDocument.querySelector('.fe-block-${id} a')?.getAttribute('href');
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(60);
  if (!P.hidden) inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(60);
  return JSON.stringify(out); })()`);
add('Link suggests About for ab', sug.role.join() === 'combobox,listbox,true' && sug.options.join() === 'About' && sug.active === '/about', JSON.stringify(sug));
add('ArrowDown, Enter links the About page', sug.value === '/about' && sug.model === '/about' && sug.a === '/about', JSON.stringify(sug));

// The link editor lists this page's section anchors under 'This page' on '#', and an Anchor Link another section has is refused.
evalJs(S, `(async () => { ${sleep} fe.select(null); const next = JSON.parse(window.__start); next.sections[1].anchor = 'services'; next.sections[2].anchor = 'contact-us'; const one = next.sections[1].blocks.find((x) => x.id === '${id}'); delete one.href; delete one.newTab; fe.load(next); await sleep(300); return 'true'; })()`); await pause(100);
const anc = evalJs(S, `(async () => { ${sleep} fe.select(${JSON.stringify(sid)}, ${J}); await sleep(200); document.querySelector('#block-toolbar [data-tb="link"]').click(); await sleep(200);
  const P = document.getElementById('link-popover'), inp = P.querySelector('.lk-input'), list = P.querySelector('.lk-pages'), out = {};
  inp.value = '#'; inp.dispatchEvent(new Event('input', { bubbles: true })); await sleep(80);
  const on = [...list.querySelectorAll('[role="option"]')].filter((o) => !o.hidden && !o.closest('[hidden]') && !list.hidden);
  out.options = on.map((o) => o.querySelector('span').textContent);
  out.groups = [...new Set(on.map((o) => o.closest('[role="group"]')?.getAttribute('aria-label')))];
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); await sleep(60);
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(200);
  out.model = fe.model.sections[1].blocks.find((x) => x.id === ${J}).href || '';
  out.a = document.getElementById('site-frame').contentDocument.querySelector('.fe-block-${id} a')?.getAttribute('href');
  for (let n = 0; n < 2 && !P.hidden; n++) { inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(60); }
  // Edit Section is on section 3's chrome with nothing selected and the pointer over it: a selected block takes it off (U9).
  const s3 = fe.model.sections[2], f3 = document.getElementById('site-frame'); fe.select(null); await sleep(100);
  f3.contentDocument.querySelector('section[data-section-id="' + s3.id + '"]').dispatchEvent(new f3.contentWindow.PointerEvent('pointermove', { bubbles: true })); await sleep(200);
  document.querySelector('#section-chrome [data-sc="edit"]').click(); await sleep(400);
  const box = document.querySelector('#section-panel input[data-act="anchor"]');
  box.value = 'services'; box.dispatchEvent(new Event('change', { bubbles: true })); await sleep(150);
  out.kept = fe.model.sections[2].anchor; out.box = box.value; out.msg = document.querySelector('#section-panel .sp-anchor-msg')?.textContent || '';
  return JSON.stringify(out); })()`);
add('# lists the page anchors under This page', anc.options.join() === '#services,#contact-us' && anc.groups.join() === 'This page', JSON.stringify(anc));
add('ArrowDown, Enter links #services', anc.model === '#services' && anc.a === '#services', JSON.stringify(anc));
add('A used Anchor Link is refused', anc.kept === 'contact-us' && anc.box === 'contact-us' && anc.msg === 'services is used by another section', JSON.stringify(anc));

// used links: a Text link to https://example.org/a and a Button to https://example.org/b elsewhere on the page; the new
// Button's link editor lists both under 'Used on this site', '/b' leaves only b, ArrowDown and Enter put it in the field.
evalJs(S, `(async () => { ${sleep} fe.select(null); const next = JSON.parse(window.__start); const one = next.sections[1].blocks.find((x) => x.id === '${id}'); delete one.href; delete one.newTab;
  const text = next.sections.flatMap((s) => s.blocks).find((x) => x.type === 'text' && x.html); text.html += '<p><a href="https://example.org/a">A</a></p>';
  next.sections[next.sections.length - 1].blocks.push({ ...JSON.parse(JSON.stringify(one)), id: 'used-b', href: 'https://example.org/b' });
  fe.load(next); await sleep(300); return 'true'; })()`); await pause(100);
const used = evalJs(S, `(async () => { ${sleep} fe.select(${JSON.stringify(sid)}, ${J}); await sleep(200); document.querySelector('#block-toolbar [data-tb="link"]').click(); await sleep(200);
  const P = document.getElementById('link-popover'), inp = P.querySelector('.lk-input'), list = P.querySelector('.lk-pages'), out = {};
  const group = () => list.querySelector('[role="group"][aria-label="Used on this site"]');
  const shown = () => (list.hidden || !group() || group().hidden ? [] : [...group().querySelectorAll('[role="option"]')].filter((o) => !o.hidden).map((o) => o.dataset.href));
  out.all = shown();
  inp.value = '/b'; inp.dispatchEvent(new Event('input', { bubbles: true })); await sleep(80);
  out.narrow = shown();
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); await sleep(60);
  inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(200);
  out.value = P.querySelector('.lk-input')?.value ?? '';
  for (let n = 0; n < 2 && !P.hidden; n++) { inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(60); }
  return JSON.stringify(out); })()`);
add('used links: both under Used on this site', used.all.includes('https://example.org/a') && used.all.includes('https://example.org/b'), JSON.stringify(used));
add('used links: /b leaves only b', used.narrow.join() === 'https://example.org/b', JSON.stringify(used));
add('used links: ArrowDown, Enter fills the field', used.value === 'https://example.org/b', JSON.stringify(used));
// A link kept only on another stored page (About) shows under Used on this site the first time the editor opens after it is
// stored, once the site's other pages are read, not only on the next opening.
evalJs(S, `(async () => { ${sleep} fe.select(null); const next = JSON.parse(window.__start); const one = next.sections[1].blocks.find((x) => x.id === '${id}'); delete one.href; delete one.newTab; fe.load(next); await sleep(300); return 'true'; })()`); await pause(100);
evalJs(S, `(() => { localStorage.setItem('fluid-editor:model:v2:about', JSON.stringify({ sections: [{ id: 'other-s', blocks: [{ id: 'other-b', type: 'button', href: 'https://example.org/elsewhere' }] }] })); return 'true'; })()`);
const other = evalJs(S, `(async () => { ${sleep} fe.select(${JSON.stringify(sid)}, ${J}); await sleep(200); document.querySelector('#block-toolbar [data-tb="link"]').click();
  const P = document.getElementById('link-popover'), list = () => P.querySelector('.lk-pages');
  const shown = () => { const g = list()?.querySelector('[role="group"][aria-label="Used on this site"]'); return !list() || list().hidden || !g || g.hidden ? [] : [...g.querySelectorAll('[role="option"]')].filter((o) => !o.hidden).map((o) => o.dataset.href); };
  let all = [];
  for (let n = 0; n < 30 && !(all = shown()).includes('https://example.org/elsewhere'); n++) await sleep(50);
  const focus = document.activeElement?.matches('.lk-input');
  for (let n = 0; n < 2 && !P.hidden; n++) { P.querySelector('.lk-input')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(60); }
  localStorage.removeItem('fluid-editor:model:v2:about');
  return JSON.stringify({ all, focus }); })()`);
add('used links: another page at first opening', other.all.includes('https://example.org/elsewhere') && other.focus, JSON.stringify(other));

// The link editor's kind menu from the keyboard: Enter on the pill opens it on URL, ArrowDown skips File to Email, Enter
// switches to Email with the focus in its field; Escape closes the menu alone, the typed address kept, the focus on the pill.
evalJs(S, `(async () => { ${sleep} fe.select(null); const next = JSON.parse(window.__start); const one = next.sections[1].blocks.find((x) => x.id === '${id}'); delete one.href; delete one.newTab; fe.load(next); await sleep(300); return 'true'; })()`); await pause(100);
const km = evalJs(S, `(async () => { ${sleep} fe.select(${JSON.stringify(sid)}, ${J}); await sleep(200); document.querySelector('#block-toolbar [data-tb="link"]').click(); await sleep(200);
  const P = document.getElementById('link-popover'), q = (s) => P.querySelector(s), out = {};
  const key = (k) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const at = () => { const a = document.activeElement; return a.matches('.lk-kind') ? a.dataset.kind : a.matches('.lk-pill') ? 'pill' : a.dataset.f || (a.matches('.lk-input') ? 'link' : a.tagName); };
  q('.lk-pill').focus(); key('Enter'); await sleep(60); out.open = [at(), !q('.lk-menu').hidden, q('.lk-pill').getAttribute('aria-expanded')];
  key('ArrowDown'); await sleep(40); out.down = at();
  key('Enter'); await sleep(150); out.picked = [P.dataset.kind, at(), !P.hidden, q('.lk-menu').hidden];
  const to = q('[data-f="to"]'); to.value = 'a@b.co'; to.dispatchEvent(new Event('input', { bubbles: true })); await sleep(60);
  q('.lk-pill').focus(); key('Enter'); await sleep(60); out.reopen = at();
  key('Escape'); await sleep(60); out.esc = [q('.lk-menu').hidden, !P.hidden, at(), q('[data-f="to"]')?.value, q('.lk-pill').getAttribute('aria-expanded')];
  for (let n = 0; n < 2 && !P.hidden; n++) { key('Escape'); await sleep(60); }
  return JSON.stringify(out); })()`);
add('Link kind menu: Enter on the pill opens on URL', km.open.join() === 'url,true,true', JSON.stringify(km));
add('Link kind menu: ArrowDown skips File', km.down === 'email', JSON.stringify(km));
add('Link kind menu: Enter picks Email, focus in To', km.picked.join() === 'email,to,true,true', JSON.stringify(km));
add('Link kind menu: Escape closes the menu alone', km.reopen === 'email' && km.esc.join() === 'true,true,pill,a@b.co,false', JSON.stringify(km));

// button icon: a Button 'Shop', Icon Arrow, Place After -> an svg after the words on the canvas, hidden from screen readers so the
// name stays 'Shop', and the same svg on the published page; Place Before puts it first; Icon None takes it off.
evalJs(S, `(async () => { ${sleep} fe.select(null); const next = JSON.parse(window.__start); const one = next.sections[1].blocks.find((x) => x.id === '${id}'); one.label = 'Shop'; delete one.href; delete one.btnIcon; delete one.btnIconAt; fe.load(next); await sleep(300); return 'true'; })()`); await pause(100);
const iconRead = () => evalJs(S, `(async () => { const a = document.getElementById('site-frame').contentDocument.querySelector('.fe-block-${id} .sqs-block-button-element'); const kids = [...a.childNodes].filter((n) => n.nodeType === 1 || n.textContent.trim());
  const svg = a.querySelector('svg'), name = a.getAttribute('aria-label') || kids.filter((n) => !(n.nodeType === 1 && n.getAttribute('aria-hidden') === 'true')).map((n) => n.textContent).join('').trim();
  const { exportHtml } = await import('./src/render.js'); const pub = new DOMParser().parseFromString(exportHtml(fe.model, ''), 'text/html').querySelector('.fe-block-${id} .sqs-block-button-element svg');
  return JSON.stringify({ order: kids.map((n) => (n.nodeType === 1 ? n.tagName.toLowerCase() : 'text')), hidden: svg?.getAttribute('aria-hidden') || null, name, pub: pub ? pub.outerHTML === svg?.outerHTML : false }); })()`);
const iconPick = async (v) => { evalJs(S, `(() => { document.querySelector('#block-panel [data-btn-icon="${v}"]').click(); return 'true'; })()`); await pause(250); };
await openDesign(); await iconPick('arrow'); await press('After'); x = iconRead();
add('button icon: Arrow After on the canvas', x.order.join() === 'text,svg' && x.hidden === 'true' && x.name === 'Shop', JSON.stringify(x));
add('button icon: the published page has the svg', x.pub === true, JSON.stringify(x));
await press('Before'); x = iconRead();
add('button icon: Place Before puts it first', x.order.join() === 'svg,text' && x.name === 'Shop', JSON.stringify(x));
await iconPick(''); x = iconRead();
add('button icon: None takes it off', x.order.join() === 'text' && x.hidden === null, JSON.stringify(x));

// copy link: a Button set to Copy text 'SAVE10' through the link editor -> the panel's link row reads 'Copy: SAVE10', the change is
// one undo step, and the published HTML holds a button with the text, no a[href]. In Preview, with a stubbed clipboard in the
// canvas, a press puts SAVE10 on it and the button reads Copied for 2 s, then its words again (app/src/link-copy.js).
evalJs(S, `(async () => { ${sleep} fe.select(null); const next = JSON.parse(window.__start); const one = next.sections[1].blocks.find((x) => x.id === '${id}'); one.label = 'Get code'; delete one.href; delete one.newTab; delete one.btnIcon; delete one.btnIconAt; fe.load(next); await sleep(300); return 'true'; })()`); await pause(100);
const cp = evalJs(S, `(async () => { ${sleep} fe.select(${JSON.stringify(sid)}, ${J}); await sleep(200);
  const P = document.getElementById('link-popover'), Q = document.getElementById('block-panel'), q = (s) => P.querySelector(s), out = {};
  document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(200); Q.querySelector('[data-btab="Content"]').click(); await sleep(150);
  const depth = fe.undoDepth; Q.querySelector('[data-link="open"]').click(); await sleep(150);
  q('.lk-pill').click(); await sleep(60); q('.lk-kind[data-kind="copy"]').click(); await sleep(100);
  out.pill = q('.lk-pill').textContent; out.after = q('[data-f="after"]')?.value;
  const f = q('[data-f="copy"]'); f.value = 'SAVE10'; f.dispatchEvent(new Event('input', { bubbles: true })); await sleep(60);
  for (let n = 0; n < 2 && !P.hidden; n++) { q('.lk-pill').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(80); }
  out.href = fe.model.sections[1].blocks.find((x) => x.id === ${J}).href; out.steps = fe.undoDepth - depth; await sleep(150);
  out.row = Q.querySelector('.bp-link-url')?.textContent.trim();
  const { exportHtml } = await import('./src/render.js'); const pub = new DOMParser().parseFromString(exportHtml(fe.model, ''), 'text/html').querySelector('#block-${id}');
  const pb = pub?.querySelector('.sqs-block-button-element'); out.pub = { tag: pb?.tagName, type: pb?.getAttribute('type'), copy: pb?.dataset.copy, links: pub?.querySelectorAll('a[href]').length };
  fe.select(null); await sleep(100); document.getElementById('preview').click(); await sleep(600);
  const fr = document.getElementById('site-frame'), w = fr.contentWindow, c = { data: null };
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async (t) => { c.data = String(t); }, readText: async () => c.data ?? '' }, configurable: true });
  const btn = () => fr.contentDocument.querySelector('#block-${id} .sqs-block-button-element');
  btn().click(); await sleep(150); out.press = { clip: c.data, words: btn().textContent.trim() };
  await sleep(2100); out.later = btn().textContent.trim();
  document.getElementById('preview').click(); await sleep(300);
  fe.undo(); await sleep(200); out.undone = fe.model.sections[1].blocks.find((x) => x.id === ${J}).href ?? null;
  return JSON.stringify(out); })()`);
add('copy link: the kind menu has Copy text', cp.pill.trim() === 'Copy text' && cp.after === 'Copied', JSON.stringify(cp));
add("copy link: the panel's row reads Copy: SAVE10", cp.href === 'copy:SAVE10' && cp.row === 'Copy: SAVE10', JSON.stringify(cp));
add('copy link: one undo step', cp.steps === 1 && cp.undone === null, JSON.stringify(cp));
add('copy link: published as a button, no a[href]', cp.pub.tag === 'BUTTON' && cp.pub.type === 'button' && cp.pub.copy === 'SAVE10' && cp.pub.links === 0, JSON.stringify(cp.pub));
add('copy link: Preview press copies SAVE10, reads Copied, then its words', cp.press.clip === 'SAVE10' && cp.press.words === 'Copied' && cp.later === 'Get code', JSON.stringify(cp));

console.log(`Button: ${pass} of ${total} checks match`);
writeFileSync(new URL('../parity/button-check.json', import.meta.url), `${JSON.stringify({ check: 'button design tab as on the oracle', pass, total, results }, null, 2)}\n`);
if (!total || pass !== total) process.exitCode = 1;
