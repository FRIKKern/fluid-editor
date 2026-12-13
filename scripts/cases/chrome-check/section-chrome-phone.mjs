// Section chrome in a phone-width window (scout 3, 2026-12-10; section-chrome.js sectionChromeLayout, sectionSheetTop). At 390
// by 844 the editor shows Mobile View with the chrome inside the canvas. Hovered by a real pointer, a section with blocks at
// three heights in the band of the phone's width chip, and a blank one: every control shown is at least 32 by 32, none meets
// another or the width chip, and each is what a press at its centre reaches. A real press on Edit Section opens the panel
// as a sheet under the card: no control of the card meets it, each still reachable, the sheet inside the stage. With the
// sheet open the lock shuts and Move Up is refused with its note, the order kept. By the keyboard: Escape closes the sheet,
// Alt+Shift+E on the blank section focuses Edit Section, Tab goes round every control shown, each reachable, and Escape gives
// the focus back to the canvas. At 1024 (Desktop View, the card and the panel at their oracle places), with the panel opened
// 49 under Edit Section, the lock and the grip stay clear of it. At 320 by 640 (scout 10) the width chip, inside the canvas,
// never shows over an open Block Editor. Scout 11: with the note strip shown at 390 and 320 the top Add Section is whole below
// it, and the phone card's Switch to Desktop View to add blocks shows Desktop View, or in a narrow window says how. Scout 12:
// at 720 by 450 and 390 by 844 Edit Section's sheet is at least 200 tall with 3 whole rows, its tabs kept at its top.
import { BASE } from '../../lib/base.mjs';
import { STUB_JS } from '../../lib/clip-guard.mjs';

// The chrome's controls that show in the stage, the width chip's parts, the panel and the stage, in window coordinates.
const READ = `(() => { const st = document.getElementById('stage').getBoundingClientRect();
  const box = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10); };
  const shown = (e) => { if (!e.getClientRects().length) return false; const q = e.getBoundingClientRect(), x = (q.left + q.right) / 2, y = (q.top + q.bottom) / 2; return x > st.left && x < st.right && y > st.top && y < st.bottom; };
  const name = (e) => e.dataset.sc || (e.classList.contains('sc-rows') ? 'rows' : e.classList.contains('sc-grip') ? 'grip' : e.className);
  const c = document.getElementById('section-chrome'), p = document.getElementById('section-panel');
  const controls = c.hidden ? [] : [...c.querySelectorAll('[data-sc], .sc-rows, .sc-grip')].filter(shown).map((e) => {
    const q = e.getBoundingClientRect(), hit = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2);
    return { name: name(e), box: box(e), hit: !!hit && (hit === e || e.contains(hit)), off: e.classList.contains('is-off') || e.getAttribute('aria-disabled') === 'true' }; });
  const chip = [...document.querySelectorAll('.phone-width:not([hidden]) > *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().width).map(box);
  return JSON.stringify({ bp: fe.bp, sid: c.hidden ? null : c.dataset.key?.split('|')[0], stage: box(document.getElementById('stage')), controls, chip,
    panel: p.hidden ? null : box(p), sheet: p.classList.contains('is-sheet'), order: fe.model.sections.map((s) => s.id).join(''),
    note: [...document.querySelectorAll('.lock-note')].filter((n) => !n.hidden && n.getClientRects().length).map((n) => n.textContent)[0] || null,
    focus: c.contains(document.activeElement) ? name(document.activeElement) : document.activeElement === document.getElementById('site-frame') ? 'frame' : document.activeElement?.id || document.activeElement?.tagName }); })()`;
const meet = (a, b) => a[0] < b[2] - 0.5 && a[2] > b[0] + 0.5 && a[1] < b[3] - 0.5 && a[3] > b[1] + 0.5;
const inside = (a, b) => a[0] >= b[0] - 0.5 && a[2] <= b[2] + 0.5 && a[1] >= b[1] - 0.5 && a[3] <= b[3] + 0.5;
const big = (c) => c.box[2] - c.box[0] >= 32 && c.box[3] - c.box[1] >= 32;
const CARD = ['layers', 'lock', 'edit', 'duplicate', 'save', 'up', 'down', 'remove', 'fold'];

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add, capture = () => {} }) => {
  const fresh = async (w, h, ours = true) => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
    goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20); await pause(800);
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    if (ours) evalJs(S, `(async () => { const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
      const shape = (id) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } });
      fe.load({ version: 1, title: 't', sections: [sec('s', [shape('a')]), sec('r', [shape('b')]), sec('e', []), sec('t', [shape('c')]), sec('u', [shape('d')])] }); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
  };
  // The section's top this far under the canvas's top, then a real pointer over its left half, away from the card.
  // sid: an id of the page loaded above, or the demo's section at that index.
  const hover = async (sid, under) => {
    const at = evalJs(S, `(async () => { const f = document.getElementById('site-frame'), W = f.contentWindow, d = f.contentDocument;
      const sec = ${typeof sid === 'number' ? `d.querySelectorAll('section.page-section')[${sid}]` : `d.querySelector('section[data-section-id="${sid}"]')`}; W.scrollTo(0, W.scrollY + sec.getBoundingClientRect().top - ${under}); await new Promise((r) => setTimeout(r, 250));
      const fr = f.getBoundingClientRect(), q = sec.getBoundingClientRect(); return JSON.stringify([fr.left + q.left + q.width * 0.3, fr.top + q.top + Math.min(q.height - 20, 160)]); })()`);
    mouse(S, 'move', at[0] - 6, at[1] - 6); mouse(S, 'move', at[0], at[1]); await pause(400);
    return evalJs(S, READ);
  };
  await fresh(390, 844);
  for (const [sid, under, what] of [['r', 0, 'a section with blocks, its top at the canvas top'], ['r', 20, 'a section with blocks, its top 20 under the canvas top'], ['r', 40, 'a section with blocks, its top 40 under'], ['e', 60, 'a blank section']]) {
    const r = await hover(sid, under);
    const c = r.controls, pairs = c.flatMap((a, i) => c.slice(i + 1).filter((b) => meet(a.box, b.box)).map((b) => `${a.name}/${b.name}`));
    const onChip = c.filter((a) => r.chip.some((b) => meet(a.box, b))).map((a) => a.name);
    const detail = JSON.stringify(r);
    add(`section chrome 390, ${what}: Mobile View, the card's controls all shown`, r.bp === 'mobile' && r.sid === sid && CARD.every((n) => c.some((x) => x.name === n)), detail);
    add(`section chrome 390, ${what}: every control shown is at least 32 by 32`, c.length > 0 && c.every(big), JSON.stringify(c.filter((x) => !big(x))));
    add(`section chrome 390, ${what}: no control meets another, nor the width chip`, c.length > 0 && !pairs.length && !onChip.length, JSON.stringify({ pairs, onChip, chip: r.chip }));
    add(`section chrome 390, ${what}: a press at each control's centre reaches it`, c.length > 0 && c.every((x) => x.hit), JSON.stringify(c.filter((x) => !x.hit)));
  }
  // A real press on Edit Section: the sheet under the card.
  await hover('r', 40);
  browser(S, 'click', '#section-chrome [data-sc="edit"]'); await pause(600);
  const open = evalJs(S, READ);
  const card = open.controls.filter((x) => CARD.includes(x.name));
  add('section chrome 390: Edit Section opens a sheet inside the stage, at least 240 tall',
    !!open.panel && open.sheet && inside(open.panel, open.stage) && open.panel[3] - open.panel[1] >= 240, JSON.stringify({ panel: open.panel, stage: open.stage, sheet: open.sheet }));
  add("section chrome 390: with the sheet open, the card's controls are all shown, none under the sheet, each reachable",
    !!open.panel && CARD.every((n) => card.some((x) => x.name === n)) && card.every((x) => !meet(x.box, open.panel) && x.hit && big(x)), JSON.stringify({ panel: open.panel, card }));
  // The lock refusing: shut it, then Move Up is held with its note; open it again.
  const order = open.order;
  browser(S, 'click', '#section-chrome [data-sc="lock"]'); await pause(300);
  browser(S, 'click', '#section-chrome [data-sc="up"]'); await pause(300);
  const held = evalJs(S, READ);
  add('section chrome 390: with the sheet open, the shut lock refuses Move Up with its note, the order kept',
    held.note === 'Section locked' && held.order === order && !!held.panel, JSON.stringify({ note: held.note, order: held.order, was: order, panel: held.panel }));
  browser(S, 'click', '#section-chrome [data-sc="lock"]'); await pause(300);
  // Keys: Escape closes the sheet; Alt+Shift+E on the blank section across the middle, Tab round, Escape back.
  browser(S, 'press', 'Escape'); await pause(300);
  const shut = evalJs(S, READ);
  add('section chrome 390: Escape closes the sheet', !shut.panel, JSON.stringify({ panel: shut.panel }));
  evalJs(S, `(async () => { const f = document.getElementById('site-frame'), W = f.contentWindow, q = f.contentDocument.querySelector('section[data-section-id="e"]').getBoundingClientRect();
    W.scrollTo(0, W.scrollY + q.top + q.height / 2 - W.innerHeight / 2); await new Promise((r) => setTimeout(r, 250)); fe.select(null); f.focus(); return 1; })()`);
  const bar = evalJs(S, `(() => { const r = document.querySelector('.bar').getBoundingClientRect(); return JSON.stringify([r.left + 40, r.top + r.height / 2]); })()`);
  mouse(S, 'move', bar[0], bar[1]); await pause(300);
  browser(S, 'press', 'Alt+Shift+e'); await pause(300);
  const keyed = evalJs(S, READ);
  add('section chrome 390: Alt+Shift+E on the blank section focuses its Edit Section', keyed.sid === 'e' && keyed.focus === 'edit', JSON.stringify({ sid: keyed.sid, focus: keyed.focus }));
  const seen = [], bad = [];
  for (let i = 0; i < keyed.controls.length + 1; i++) {
    browser(S, 'press', 'Tab'); await pause(120);
    const t = evalJs(S, READ), at = t.controls.find((x) => x.name === t.focus);
    seen.push(t.focus);
    if (!at || !at.hit || !big(at)) bad.push({ focus: t.focus, at });
  }
  const want = keyed.controls.filter((x) => !x.off).map((x) => x.name);
  add('section chrome 390: Tab goes round every control shown, each at least 32 by 32 and reachable',
    !bad.length && want.every((n) => seen.includes(n)), JSON.stringify({ seen, want, bad }));
  browser(S, 'press', 'Escape'); await pause(300);
  const back = evalJs(S, READ);
  add('section chrome 390: Escape gives the focus back to the canvas', back.focus === 'frame', JSON.stringify({ focus: back.focus, sid: back.sid }));
  // Scout 10 (main 5ed44bc3, slice 3 of its list; ours): at 320 by 640 the width chip sits inside the canvas, top left, and
  // was drawn over an open Block Editor's tabs (z 14 over 12). With the Block Editor open no part of the chip shows over
  // the panel and a press at each tab's centre reaches it; shut, the chip shows again.
  await fresh(320, 640);
  const CHIP = `(() => { const p = document.getElementById('block-panel'), box = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v)); };
    const pw = document.querySelector('.phone-width');
    const chip = [...document.querySelectorAll('.phone-width:not([hidden]) > *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden').map(box);
    const tabs = p.hidden ? [] : [...p.querySelectorAll('.sp-tab')].map((t) => { const q = t.getBoundingClientRect(), hit = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2); return { name: t.textContent, box: box(t), hit: !!hit && (hit === t || t.contains(hit)) }; });
    return JSON.stringify({ bp: fe.bp, inside: !!pw?.classList.contains('is-inside'), open: !p.hidden, panel: p.hidden ? null : box(p), chip, tabs }); })()`;
  evalJs(S, `(async () => { fe.select('r', 'b'); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
  try { browser(S, 'click', '#block-toolbar [data-tb="edit"]'); } catch {}
  waitFor(S, `(() => !document.getElementById('block-panel').hidden)()`, 10); await pause(400);
  const be = evalJs(S, CHIP);
  add('section chrome 320: with the Block Editor open, no part of the width chip shows over it, and a press at each tab\'s centre reaches the tab',
    be.bp === 'mobile' && be.inside && be.open && be.tabs.length > 0 && be.tabs.every((t) => t.hit) && !be.chip.some((c) => meet(c, be.panel)), JSON.stringify(be));
  evalJs(S, `(async () => { fe.select(null); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
  const shutBe = evalJs(S, CHIP);
  add('section chrome 320: with the Block Editor shut, the width chip shows again', !shutBe.open && shutBe.inside && shutBe.chip.length > 0, JSON.stringify(shutBe));
  // Desktop View at 1024, the demo's second section 40 under the canvas's top: the panel opens over the card at its oracle
  // place, 49 under Edit Section's top; the lock and the grip (ours) stay clear of it.
  await fresh(1024, 844, false);
  await hover(1, 40);
  browser(S, 'click', '#section-chrome [data-sc="edit"]'); await pause(600);
  const desk = evalJs(S, READ);
  const ours = desk.controls.filter((x) => x.name === 'lock' || x.name === 'grip');
  add('section chrome 1024: with Edit Section open, the lock and the grip are shown clear of the panel, each reachable',
    desk.bp === 'desktop' && !!desk.panel && !desk.sheet && desk.panel[1] === (desk.controls.find((x) => x.name === 'edit')?.box[1] ?? NaN) + 49 && ours.length === 2 && ours.every((x) => !meet(x.box, desk.panel) && x.hit), JSON.stringify({ panel: desk.panel, ours }));
  browser(S, 'press', 'Escape'); await pause(200);
  // Scout 10: the section clipboard follows the focused section controls even with a block selected.
  for (const [w, h] of [[1440, 900], [390, 844], [320, 640]]) {
    await fresh(w, h);
    evalJs(S, STUB_JS);
    evalJs(S, `(() => {
      const f = document.getElementById('site-frame'), block = f.contentDocument.querySelector('[data-block-id="a"]');
      fe.select('s', 'a');
      block.focus({ preventScroll: true });
      return 1;
    })()`);
    browser(S, 'press', 'Alt+Shift+e');
    const opened = evalJs(S, READ), selected = evalJs(S, 'fe.sel?.bid');
    browser(S, 'press', 'Meta+v');
    const empty = evalJs(S, `(() => {
      const n = document.querySelector('.fail-line:not([hidden])');
      return { alert: n?.getAttribute('role'), words: n?.querySelector('.fail-line-text').textContent, visible: !!n?.getClientRects().length,
        count: fe.model.sections.length, focus: document.activeElement.dataset.sc || document.activeElement.tagName };
    })()`);
    capture(`section-clipboard-empty-${w}`);
    add(`scout10 section clipboard ${w}: paste with an empty section clipboard explains what to copy and keeps focus`,
      empty.alert === 'alert' && empty.words === 'Copy a section before pasting.' && empty.visible && empty.count === 5 && empty.focus === 'edit',
      JSON.stringify({ opened: opened.focus, selected, empty }));
    browser(S, 'press', 'Meta+c');
    browser(S, 'press', 'Meta+v');
    await pause(250);
    const pasted = evalJs(S, READ);
    const copy = evalJs(S, `(() => {
      const s = fe.model.sections[1];
      return { sid: s.id, found: s.id !== 'r' && s.id !== 's' && s.blocks.length === 1 && s.blocks[0].id !== 'a' && s.blocks[0].label === 'a' };
    })()`);
    add(`scout10 section clipboard ${w}: Copy and Paste with a selected block add a section and focus its Edit Section`,
      selected === 'a' && opened.focus === 'edit' && opened.sid === 's' && pasted.order !== opened.order &&
        copy.found && pasted.sid === copy.sid && pasted.focus === 'edit',
      JSON.stringify({ selected, opened: { bp: opened.bp, sid: opened.sid, focus: opened.focus, order: opened.order },
        pasted: { sid: pasted.sid, focus: pasted.focus, order: pasted.order }, copy }));
    capture(`section-clipboard-pasted-${w}`);
  }
  // Scout 11 (main 58ce356a, slices 13 and 9; ours). At 390 by 844 and 320 by 640 the window is too narrow for Desktop View,
  // so the note strip shows over the canvas (view-fit.js, z 15). A section's top at the canvas top: its top Add Section was
  // half under the strip; now it is whole below it, neither over the other, no control meets another, and a press at its centre
  // reaches it. The phone card offers Switch to Desktop View to add blocks (the oracle's phone view has no Add Block,
  // CAP-T14PLACE.json): at least 32 by 32 and reachable; a real press keeps Mobile View, opens nothing, the strip says how to get
  // Desktop View, and the focus stays on it. At 1440 with Mobile View picked, a real press on it shows Desktop View with the
  // section's Add Block open, the focus in its Search.
  const STRIP = `(() => { const n = document.getElementById('view-fit-note'), q = n && !n.hidden ? n.getBoundingClientRect() : null, m = document.getElementById('add-block-menu');
    return JSON.stringify({ strip: q ? [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10) : null, words: q ? n.textContent : null, addBlock: m.hidden ? null : m.dataset.sid,
      search: !m.hidden && m.contains(document.activeElement) && document.activeElement.tagName === 'INPUT' }); })()`;
  const HOW = /^Mobile View\. To add blocks, zoom out or widen the window to at least \d+ px\.$/;
  for (const [w, h] of [[390, 844], [320, 640]]) {
    await fresh(w, h);
    for (const [sid, what] of [['r', 'a section with blocks'], ['e', 'a blank section']]) {
      const r = await hover(sid, 0), n = evalJs(S, STRIP);
      const top = r.controls.find((x) => x.name === 'add-section-above');
      const c = r.controls, pairs = c.flatMap((a, i) => c.slice(i + 1).filter((b) => meet(a.box, b.box)).map((b) => `${a.name}/${b.name}`));
      capture(`scout11-add-top-${w}-${sid}`);
      add(`scout11 section chrome ${w}, ${what}, its top at the canvas top: the top Add Section is whole below the note strip, neither over the other, a press at its centre reaches it`,
        r.bp === 'mobile' && !!n.strip && !!top && top.box[1] >= n.strip[3] - 0.5 && !meet(top.box, n.strip) && top.hit, JSON.stringify({ strip: n.strip, top }));
      add(`scout11 section chrome ${w}, ${what}, its top at the canvas top: no control meets another`, c.length > 0 && !pairs.length, JSON.stringify({ pairs }));
      const desk = c.find((x) => x.name === 'desktop');
      add(`scout11 section chrome ${w}, ${what}: the card offers Switch to Desktop View to add blocks, at least 32 by 32, a press at its centre reaches it`,
        !!desk && big(desk) && desk.hit && !desk.off, JSON.stringify(desk || null));
    }
    browser(S, 'click', '#section-chrome [data-sc="desktop"]'); await pause(400);
    const told = evalJs(S, READ), says = evalJs(S, STRIP);
    capture(`scout11-desk-told-${w}`);
    add(`scout11 section chrome ${w}: a real press on Switch to Desktop View to add blocks keeps Mobile View, opens nothing, the strip says how to get Desktop View, the focus stays on it`,
      told.bp === 'mobile' && !says.addBlock && HOW.test(says.words || '') && told.focus === 'desktop', JSON.stringify({ bp: told.bp, focus: told.focus, says }));
  }
  await fresh(1440, 900);
  browser(S, 'click', '#bp-mobile'); await pause(500);
  const picked = await hover('e', 60);
  add('scout11 section chrome 1440, Mobile View picked: the card offers Switch to Desktop View to add blocks, a press at its centre reaches it',
    picked.bp === 'mobile' && picked.controls.some((x) => x.name === 'desktop' && x.hit && big(x)), JSON.stringify(picked.controls));
  browser(S, 'click', '#section-chrome [data-sc="desktop"]'); await pause(700);
  const went = evalJs(S, STRIP);
  capture('scout11-desk-1440');
  add("scout11 section chrome 1440, Mobile View picked: a real press on it shows Desktop View with the section's Add Block open, the focus in its Search",
    evalJs(S, 'fe.bp') === 'desktop' && went.addBlock === 'e' && went.search, JSON.stringify(went));
  browser(S, 'press', 'Escape'); await pause(200);
  // Scout 12 (main f5c043e9, slice 3; ours). At 720 by 450 (1440 at 200 % zoom) the card's foot sits low, and Edit Section
  // opened as a 76 px sheet under it that showed only its tabs (36 after #2132's Switch button). Opened by a real press, the
  // sheet is at least 200 tall inside the stage, with its tabs and at least 3 whole rows under them; scrolled to its foot,
  // its tabs stay at its top and its last row shows whole under them. Where it starts over the card, the card's parts it
  // covers, and Layers, hide, so no control shown is under it. At 390 by 844 the same holds, the sheet still under the card.
  const SHEET = `(() => { const p = document.getElementById('section-panel'), st = document.getElementById('stage').getBoundingClientRect();
    const box = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10); };
    if (p.hidden) return JSON.stringify({ open: false });
    const P = box(p), t = p.querySelector('.sp-tabs'), T = t ? box(t) : null;
    const rows = [...p.querySelectorAll('.sp-row')].filter((r) => r.getClientRects().length).map(box);
    const whole = T ? rows.filter((r) => r[1] >= Math.max(P[1], T[3]) - 0.5 && r[3] <= Math.min(P[3], st.bottom) + 0.5).length : 0;
    // The chrome's controls still shown (not hidden while the sheet is open) that the sheet covers: none.
    const under = [...document.querySelectorAll('#section-chrome [data-sc]')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible').filter((e) => {
      const q = e.getBoundingClientRect(), hit = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2); return !hit || !e.contains(hit); }).map((e) => e.dataset.sc);
    const last = [...p.querySelectorAll('.sp-body > *')].filter((e) => e.getClientRects().length).map(box).at(-1) || null;
    return JSON.stringify({ open: true, sheet: p.classList.contains('is-sheet'), panel: P, stage: box(document.getElementById('stage')), tabs: T, whole, last, under,
      scrolls: p.scrollHeight > p.clientHeight + 1 }); })()`;
  for (const [w, h] of [[720, 450], [390, 844]]) {
    await fresh(w, h);
    await hover('r', 40);
    browser(S, 'click', '#section-chrome [data-sc="edit"]'); await pause(600);
    const a = evalJs(S, SHEET);
    capture(`scout12-sheet-${w}x${h}`);
    add(`scout12 section chrome ${w} by ${h}: Edit Section opens a sheet at least 200 tall inside the stage, its tabs and at least 3 whole rows shown, no control of the section shown under it`,
      a.open && a.sheet && inside(a.panel, a.stage) && a.panel[3] - a.panel[1] >= 200 && !!a.tabs && a.tabs[1] >= a.panel[1] - 0.5 && a.whole >= 3 && !a.under.length, JSON.stringify(a));
    evalJs(S, `(async () => { const p = document.getElementById('section-panel'); p.scrollTop = p.scrollHeight; await new Promise((r) => setTimeout(r, 200)); return 1; })()`);
    const b = evalJs(S, SHEET);
    capture(`scout12-sheet-foot-${w}x${h}`);
    add(`scout12 section chrome ${w} by ${h}: with the sheet's rows scrolled to its foot, its tabs stay at its top and its last row shows whole under them`,
      a.open && a.scrolls && b.open && !!b.tabs && Math.abs(b.tabs[1] - b.panel[1]) <= 1 && !!b.last && b.last[1] >= b.tabs[3] - 0.5 && b.last[3] <= Math.min(b.panel[3], b.stage[3]) + 0.5,
      JSON.stringify({ was: a.scrolls, b }));
    browser(S, 'press', 'Escape'); await pause(200);
  }
  viewport(S, 1600, 1000);
  cleanStart(S, BASE);
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
};
