// A blank section in a phone-width window (scout on main 87d5561d, slice 1; phone-empty.js, view-fit.js). Under 768 px the
// editor can't show Desktop View, so the Mobile view's note gave a dead Switch to Desktop, and a window narrowed from Desktop
// View kept the desktop panel (blank-hint.js) under the note. At 390 by 844 and 375 by 667, the page opened at 1440 and the
// window narrowed: the blank section shows one card, which says blocks are added in Desktop view and that it needs a wider
// window, its one button Pick a Layout; no Switch to Desktop, and each button shown is what a press at its centre reaches.
// A real press on Pick a Layout opens Add a Section inside the window (a sheet over it at this width); a layout picked takes the section's place, with blocks
// and no note. By the keyboard, Tab from the section's block above reaches Pick a Layout with a visible ring, and Enter opens
// Add a Section. At 1440 the blank section shows the desktop panel's three buttons and no note, and Mobile View picked there
// still offers Switch to Desktop. Each shown button's words read 4.5:1 or more on its fill (WCAG 1.4.3; scout 6, slice 1).
import { BASE } from '../../lib/base.mjs';
import { placeholderRatio } from '../../lib/placeholder-contrast.mjs';

const PAGE = `(async () => { const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
  const shape = (id) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } });
  fe.load({ version: 1, title: 't', sections: [sec('s', [shape('a')]), sec('e', []), sec('t', [shape('c')])] }); await new Promise((r) => setTimeout(r, 400)); return 1; })()`;
// The blank section in the middle of the canvas: its note and its panel, the buttons shown in it with what a press at their
// centre reaches, in window coordinates; the Add a Section panel and the stage.
const READ = `(async () => { const f = document.getElementById('site-frame'), W = f.contentWindow, d = f.contentDocument, fr = f.getBoundingClientRect();
  const sec = d.querySelector('section[data-section-id="e"]');
  if (sec) { W.scrollTo(0, W.scrollY + sec.getBoundingClientRect().top + sec.getBoundingClientRect().height / 2 - W.innerHeight / 2); await new Promise((r) => setTimeout(r, 250)); }
  const box = (e, dx = 0, dy = 0) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left + dx, q.top + dy, q.right + dx, q.bottom + dy].map((v) => Math.round(v)); };
  const seen = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const buttons = sec ? [...sec.querySelectorAll('.fe-phone-empty button, .blank-hint button')].filter(seen).map((b) => { const q = b.getBoundingClientRect(), hit = d.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2);
    return { label: b.textContent, act: b.dataset.phoneEmptyAct || b.dataset.blankHint, hit: !!hit && (hit === b || b.contains(hit)), box: box(b, fr.left, fr.top) }; }) : [];
  const p = document.getElementById('add-section-panel');
  return JSON.stringify({ bp: fe.bp, sec: !!sec, note: sec ? sec.querySelector('.fe-phone-empty-text')?.textContent || null : null, notes: sec ? [...sec.querySelectorAll('.fe-phone-empty')].filter(seen).length : 0,
    panel: sec ? [...sec.querySelectorAll('.blank-hint')].filter(seen).length : 0, buttons, addSection: p.hidden ? null : box(p), stage: box(document.getElementById('stage')), win: [0, 0, innerWidth, innerHeight],
    ids: fe.model.sections.map((s) => s.id), counts: fe.model.sections.map((s) => s.blocks.length) }); })()`;
// The shown buttons' words against their own fill (WCAG 1.4.3; scout 6 on main 9862696f, slice 1: rgb(2, 122, 255) was 4.01:1).
const COLOURS = `(() => { const sec = document.getElementById('site-frame').contentDocument.querySelector('section[data-section-id="e"]');
  return JSON.stringify(sec ? [...sec.querySelectorAll('.fe-phone-empty button, .blank-hint button')].filter((b) => b.getClientRects().length && getComputedStyle(b).display !== 'none')
    .map((b) => ({ label: b.textContent, color: getComputedStyle(b).color, bg: getComputedStyle(b).backgroundColor })) : []); })()`;
const readable = (list) => list.length > 0 && list.every((b) => placeholderRatio(b.color, b.bg) >= 4.5);
const ratios = (list) => JSON.stringify(list.map((b) => ({ ...b, ratio: placeholderRatio(b.color, b.bg) })));
const inside = (a, b) => !!a && !!b && a[0] >= b[0] - 0.5 && a[2] <= b[2] + 0.5 && a[1] >= b[1] - 0.5 && a[3] <= b[3] + 0.5;
const WORDS = 'Blocks are added in Desktop view, which needs a wider window';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add }) => {
  const fresh = async (w, h) => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
    goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20); await pause(800);
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    evalJs(S, PAGE); await pause(300);
  };
  const press = async (b) => { const x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; mouse(S, 'move', x, y); await pause(60); mouse(S, 'down', x, y, { buttons: 1 }); await pause(40); mouse(S, 'up', x, y); await pause(600); };
  // 1440, Desktop View: the desktop panel, no note (as before).
  await fresh(1440, 900);
  const desk = evalJs(S, READ);
  add('phone empty 1440: Desktop View, the blank section shows the desktop panel with its three buttons and no note',
    desk.bp === 'desktop' && desk.panel === 1 && desk.notes === 0 && JSON.stringify(desk.buttons.map((b) => b.label)) === '["Add Block","Add an Image","Pick a Layout"]' && desk.buttons.every((b) => b.hit), JSON.stringify(desk));
  const deskColours = evalJs(S, COLOURS);
  add('phone empty 1440: the desktop panel\'s three buttons read 4.5:1 or more, words on fill (WCAG 1.4.3)', deskColours.length === 3 && readable(deskColours), ratios(deskColours));
  browser(S, 'click', '#bp-mobile'); await pause(500);
  const picked = evalJs(S, READ);
  add('phone empty 1440: Mobile View picked, the blank section still offers Switch to Desktop, the desktop panel gone',
    picked.bp === 'mobile' && picked.note === 'Blocks are added in Desktop view' && picked.panel === 0 && JSON.stringify(picked.buttons.map((b) => b.act)) === '["desktop"]', JSON.stringify(picked));
  for (const [w, h] of [[390, 844], [375, 667]]) {
    // Opened at 1440, then the window narrowed: the editor shows Mobile View on its own (view-fit.js).
    await fresh(1440, 900);
    viewport(S, w, h); await pause(900);
    const r = evalJs(S, READ);
    add(`phone empty ${w}: a window narrowed to ${w} by ${h} shows Mobile View, the blank section one card that says why, no desktop panel under it`,
      r.bp === 'mobile' && r.notes === 1 && r.panel === 0 && r.note === WORDS, JSON.stringify(r));
    add(`phone empty ${w}: its one button is Pick a Layout, no Switch to Desktop, a press at its centre reaches it`,
      JSON.stringify(r.buttons.map((b) => b.act)) === '["layout"]' && r.buttons[0].label === 'Pick a Layout' && r.buttons.every((b) => b.hit), JSON.stringify(r.buttons));
    const noteColours = evalJs(S, COLOURS);
    add(`phone empty ${w}: Pick a Layout reads 4.5:1 or more, words on fill (WCAG 1.4.3)`, noteColours.length === 1 && readable(noteColours), ratios(noteColours));
    // A real press on Pick a Layout: Add a Section inside the stage; the first layout picked takes the section's place.
    await press(r.buttons[0]?.box || [0, 0, 0, 0]);
    const open = evalJs(S, READ);
    add(`phone empty ${w}: a real press on Pick a Layout opens Add a Section inside the window, the view still Mobile View`,
      open.bp === 'mobile' && !!open.addSection && inside(open.addSection, open.win), JSON.stringify({ bp: open.bp, addSection: open.addSection, win: open.win }));
    evalJs(S, `(() => { const p = document.getElementById('add-section-panel'); p.querySelector('[data-as-template]')?.click(); return 1; })()`); await pause(700);
    const after = evalJs(S, READ);
    const notes = evalJs(S, `(() => [...document.getElementById('site-frame').contentDocument.querySelectorAll('.fe-phone-empty, .blank-hint')].filter((e) => e.getClientRects().length).length)()`);
    add(`phone empty ${w}: a layout picked takes the blank section's place, with blocks, and no note is left`,
      !after.sec && !after.addSection && after.ids.length === 3 && after.ids[0] === 's' && after.ids[2] === 't' && after.counts[1] > 0 && notes === 0, JSON.stringify({ after, notes }));
    // By the keyboard: a fresh blank section; Tab from the block above reaches Pick a Layout, its ring shown; Enter opens Add a Section.
    await fresh(w, h);
    const keyed = evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x)); const f = document.getElementById('site-frame'), d = f.contentDocument;
      d.querySelector('section[data-section-id="e"]').scrollIntoView({ block: 'center' }); await sleep(200);
      f.focus(); d.querySelector('.fe-block[data-block-id="a"]').focus(); await sleep(100); return JSON.stringify(d.activeElement?.dataset.blockId || null); })()`);
    let at = null;
    for (let i = 0; i < 6 && !at?.btn; i++) {
      browser(S, 'press', 'Tab'); await pause(150);
      at = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, a = d.activeElement, cs = a && getComputedStyle(a);
        return JSON.stringify({ btn: document.activeElement?.id === 'site-frame' && !!a?.matches('.fe-phone-empty-btn') ? a.textContent : null, ring: !!a?.matches(':focus-visible') && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2,
          where: document.activeElement === document.getElementById('site-frame') ? a?.className || a?.tagName : document.activeElement?.id || document.activeElement?.tagName }); })()`);
    }
    add(`phone empty ${w}: Tab from the block above reaches Pick a Layout, with a visible ring`, keyed === 'a' && at?.btn === 'Pick a Layout' && at.ring, JSON.stringify({ keyed, at }));
    browser(S, 'press', 'Enter'); await pause(600);
    const entered = evalJs(S, READ);
    add(`phone empty ${w}: Enter on it opens Add a Section inside the window`, !!entered.addSection && inside(entered.addSection, entered.win), JSON.stringify({ addSection: entered.addSection, win: entered.win }));
    browser(S, 'press', 'Escape'); await pause(300);
  }
  viewport(S, 1600, 1000);
  cleanStart(S, BASE);
  evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
};
