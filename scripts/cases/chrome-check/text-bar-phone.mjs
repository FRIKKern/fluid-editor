// The text bar on a phone (text-bar-fit.js; on main at 390 the bar was 918 px of tools in a 390 px window, Link and the
// tools after it off screen). A Text written in a 390 by 844 and a 375 by 667 window, its first word selected: the bar is
// one row inside the window with Link on it, the page never scrolls sideways, and a real press on Link opens the link editor
// inside the window. A real press on More shows every other tool inside the window, each the topmost thing where it is
// pressed, and a second press hides them. Text Alignment's menu from those rows is inside the window, and a press
// outside the bar shuts it and More. By keys alone: Alt+F10, End reaches More, Enter opens it, ArrowRight goes round
// every tool, Escape shuts it with the focus and its ring on More, and a second Escape gives the focus back to the text.
// With no text written the bar is hidden, and the next text opens with More shut. At 1440 by 900 the bar is as on main
// (#2074): no More, its place from textBarPosition, every tool at main's place within 1 px (Text Style and the word count
// keep their own widths, which follow the font). Each row is added whatever came before it, so a failure never stops the check.
import { BASE } from '../../lib/base.mjs';
import { cdp } from '../../lib/cmux.mjs';

// Main's 1440 row, read on 66aa676f: [what, left, top, width, height] from the bar's own box. After Text Style every
// left moves by Text Style's own width less 124.2; the word count's width is its text's.
const MAIN = [['ai', 6, 4, 40, 36], ['sep', 50, 12, 1, 20], ['style-menu', 55, 4, 124.2, 36], ['sep', 183.2, 12, 1, 20], ['bold', 188.2, 4, 40, 36], ['italic', 228.2, 4, 40, 36],
  ['color-menu', 268.2, 4, 40, 36], ['scaled', 308.2, 4, 40, 36], ['highlight', 348.2, 4, 40, 36], ['link', 388.2, 4, 40, 36], ['sep', 432.2, 12, 1, 20], ['align-menu', 437.2, 4, 40, 36],
  ['sep', 481.2, 12, 1, 20], ['quote', 486.2, 4, 40, 36], ['bullet', 526.2, 4, 40, 36], ['numbered', 566.2, 4, 40, 36], ['sep', 610.2, 12, 1, 20], ['symbols', 615.2, 4, 40, 36],
  ['strike', 655.2, 4, 40, 36], ['sep', 699.2, 12, 1, 20], ['outdent', 704.2, 4, 40, 36], ['indent', 744.2, 4, 40, 36], ['sep', 788.2, 12, 1, 20], ['clear', 793.2, 4, 40, 36],
  ['count', 839.2, 16, null, 12]];
const TOOLS = ['style-menu', 'bold', 'italic', 'color-menu', 'scaled', 'highlight', 'link', 'align-menu', 'quote', 'bullet', 'numbered', 'symbols', 'strike', 'outdent', 'indent', 'clear'];

const READ = `(async () => { const bar = document.getElementById('text-bar'), row = bar.querySelector(':scope > .tx-row');
  const B = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); };
  const shown = (e) => e.getClientRects().length > 0;
  const top = (e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e === t || e.contains(t); };
  const q = bar.getBoundingClientRect(), rel = (e) => { const r = e.getBoundingClientRect(); return [r.left - q.left, r.top - q.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); };
  const name = (e) => e.matches('.tx-sep') ? 'sep' : e.matches('.tx-count') ? 'count' : e.dataset.fmt || (e.hasAttribute('data-unbuilt') ? 'ai' : e.className);
  const more = bar.querySelector('.tx-more'), lp = document.getElementById('link-popover'), a = document.activeElement;
  const ed = window.fe?.sel && document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + fe.sel.bid + '"]');
  let place = null;
  if (ed && !bar.hidden) { const { textBarPosition } = await import('./src/text-bar.js'); const st = bar.offsetParent.getBoundingClientRect(); const p = textBarPosition(ed.getBoundingClientRect(), document.getElementById('site-frame').getBoundingClientRect(), st);
    place = { want: [p.left, p.top].map((v) => Math.round(v * 10) / 10), got: [q.left - st.left, q.top - st.top].map((v) => Math.round(v * 10) / 10) }; }
  return JSON.stringify({ iw: innerWidth, ih: innerHeight, docW: document.documentElement.scrollWidth, hidden: bar.hidden, tight: bar.classList.contains('is-tight'), bar: B(bar), place,
    more: more ? { box: B(more), open: more.getAttribute('aria-expanded'), ring: getComputedStyle(more).outlineStyle + ' ' + getComputedStyle(more).outlineWidth, fv: more.matches(':focus-visible') } : null,
    tools: row ? [...row.querySelectorAll(':scope > button[data-fmt]')].map((e) => ({ f: e.dataset.fmt, box: B(e), shown: shown(e), top: shown(e) && top(e) })) : [],
    kids: row ? [...row.children].filter(shown).map((e) => [name(e), ...rel(e)]) : [],
    link: lp && !lp.hidden && shown(lp) ? B(lp) : null, focus: a?.dataset?.fmt || a?.id || a?.tagName, inBar: bar.contains(a) });
})()`;
const inside = (b, iw, ih) => !!b && b[0] >= -0.5 && b[1] >= -0.5 && b[0] + b[2] <= iw + 0.5 && (ih == null || b[1] + b[3] <= ih + 0.5);

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add }) => {
  const read = () => evalJs(S, READ);
  // A real press in the middle of sel, or false when something else is on top there.
  const press = async (sel, wait = 400) => {
    const c = evalJs(S, `(() => { const e = ${sel}; if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return JSON.stringify({ x, y, top: e === t || e.contains(t) }); })()`);
    if (!c?.top) return false;
    mouse(S, 'move', c.x, c.y); await pause(30); mouse(S, 'down', c.x, c.y, { buttons: 1 }); await pause(30); mouse(S, 'up', c.x, c.y); await pause(wait);
    return true;
  };
  // The demo's Text "On desktop the smallest…" written, its first word selected.
  const write = async () => {
    evalJs(S, `(async () => { const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest'));
      fe.edit(s.id, b.id); const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
      const ce = d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content'); ce.scrollIntoView({ block: 'center' }); const t = ce.querySelector('p').firstChild;
      const r = d.createRange(); r.setStart(t, 0); r.setEnd(t, t.textContent.indexOf(' ')); const sel = W.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      await new Promise((k) => setTimeout(k, 500)); return 1; })()`);
    await pause(300);
  };
  const open = async (w, h) => {
    viewport(S, w, h); cleanStart(S, BASE);
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20); await pause(900);
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    await pause(200);
    await write();
  };
  const P = '#text-bar > .tx-row';

  for (const [w, h] of [[390, 844], [375, 667]]) {
    const N = `text bar ${w}`;
    await open(w, h);
    const r0 = read();
    const link0 = r0.tools.find((t) => t.f === 'link');
    add(`${N}: one row inside the window, and the page does not scroll sideways`, !r0.hidden && r0.bar[3] === 44 && inside(r0.bar, r0.iw) && r0.docW <= r0.iw, JSON.stringify({ bar: r0.bar, iw: r0.iw, docW: r0.docW }));
    const pressed = await press(`document.querySelector('${P} > button[data-fmt="link"]')`, 600);
    const r1 = read();
    add(`${N}: Link is on the first row inside the window, and a real press opens the link editor inside the window`,
      !!link0?.shown && link0.top && inside(link0.box, r0.iw) && link0.box[1] === r0.tools[0].box[1] && pressed && inside(r1.link, r1.iw) && r1.docW <= r1.iw, JSON.stringify({ link: link0, pressed, editor: r1.link, docW: r1.docW }));
    browser(S, 'press', 'Escape'); await pause(300);

    await open(w, h);
    const m0 = read();
    const opened = await press(`document.querySelector('${P} > .tx-more')`);
    const m1 = read();
    const missing = TOOLS.filter((f) => { const t = m1.tools.find((x) => x.f === f); return !t || !t.shown || !t.top || !inside(t.box, m1.iw, m1.ih); });
    add(`${N}: a real press on More shows every other tool inside the window, each on top where it is pressed, More where it was`,
      opened && m1.more?.open === 'true' && !missing.length && JSON.stringify(m1.more.box) === JSON.stringify(m0.more?.box) && inside(m1.bar, m1.iw) && m1.docW <= m1.iw,
      JSON.stringify({ opened, missing, more: [m0.more?.box, m1.more?.box], bar: m1.bar, docW: m1.docW }));
    const shut = await press(`document.querySelector('${P} > .tx-more')`);
    const m2 = read();
    add(`${N}: a second press on More hides them again`, shut && m2.more?.open === 'false' && m2.bar[3] === 44 && m2.tools.filter((t) => t.shown).length === m0.tools.filter((t) => t.shown).length,
      JSON.stringify({ shut, more: m2.more, bar: m2.bar }));

    // Text Alignment's menu, from More's rows: inside the window; a press outside the bar shuts the menu and More.
    await open(w, h);
    const a0 = (await press(`document.querySelector('${P} > .tx-more')`)) && (await press(`document.querySelector('${P} > button[data-fmt="align-menu"]')`));
    const menu = evalJs(S, `(() => { const m = document.querySelector('#text-bar > .tx-aligns'); if (!m || !m.getClientRects().length) return null; const r = m.getBoundingClientRect(); return JSON.stringify([r.left, r.top, r.width, r.height].map(Math.round)); })()`);
    const out = evalJs(S, `(() => { const r = document.getElementById('text-bar').getBoundingClientRect(); return JSON.stringify([Math.round(innerWidth / 2), Math.min(innerHeight - 20, Math.round(r.bottom + 220))]); })()`);
    mouse(S, 'move', out[0], out[1]); await pause(30); mouse(S, 'down', out[0], out[1], { buttons: 1 }); await pause(30); mouse(S, 'up', out[0], out[1]); await pause(400);
    const a1 = read(), left = evalJs(S, `!!document.querySelector('#text-bar > .tx-aligns')`);
    add(`${N}: Text Alignment's menu from More's rows is inside the window, and a press outside the bar shuts it and More`,
      a0 && inside(menu, a1.iw, a1.ih) && !left && (a1.hidden || a1.more?.open === 'false'), JSON.stringify({ a0, menu, left, more: a1.more?.open, hidden: a1.hidden }));

    // By keys alone, from the text being written.
    await open(w, h);
    browser(S, 'press', 'Alt+F10'); await pause(200);
    const k0 = read();
    browser(S, 'press', 'End'); await pause(150);
    const k1 = read();
    browser(S, 'press', 'Enter'); await pause(250);
    const k2 = read();
    evalJs(S, `(() => { window.__txSeen = []; document.getElementById('text-bar').addEventListener('focusin', (e) => window.__txSeen.push(e.target.dataset?.fmt)); return 1; })()`);
    const n = k2.tools.filter((t) => t.shown).length;
    cdp(S, { op: 'presses', keys: Array(n).fill('ArrowRight'), gapMs: 60 }); await pause(200);
    const seen = evalJs(S, 'JSON.stringify(window.__txSeen)') || [];
    browser(S, 'press', 'ArrowRight'); await pause(150); // on Text Style's neighbour in More's rows, past the first row
    const deep = read();
    browser(S, 'press', 'Escape'); await pause(250);
    const k3 = read();
    browser(S, 'press', 'Escape'); await pause(250);
    const k4 = read();
    add(`${N}: by keys, Alt+F10 then End reaches More and Enter opens it`, k0.focus === 'style-menu' && k1.focus === 'more' && k2.more?.open === 'true' && k2.focus === 'more',
      JSON.stringify({ alt: k0.focus, end: k1.focus, enter: [k2.focus, k2.more?.open] }));
    add(`${N}: by keys, ArrowRight from More goes round every tool and back to More`, TOOLS.every((f) => seen.includes(f)) && seen.at(-1) === 'more' && seen.length === n,
      JSON.stringify({ n, seen }));
    add(`${N}: by keys, Escape in More's rows shuts it with the focus on More and its ring showing, a second Escape gives the text the focus`,
      deep.focus !== 'more' && deep.inBar && k3.more?.open === 'false' && k3.focus === 'more' && k3.more.fv && /^solid 2px$/.test(k3.more.ring) && !k4.inBar && !k4.hidden,
      JSON.stringify({ deep: deep.focus, shut: [k3.focus, k3.more], back: [k4.focus, k4.inBar, k4.hidden] }));

    // No text written: the bar is hidden; the next text opens with More shut.
    await press(`document.querySelector('${P} > .tx-more')`);
    evalJs(S, `(() => { fe.finishEdit(); fe.select(null); return 1; })()`); await pause(300);
    const e0 = read();
    await write();
    const e1 = read();
    add(`${N}: with no text written the bar is hidden, and the next text opens with More shut`,
      e0.hidden && e0.docW <= e0.iw && !e1.hidden && e1.more?.open === 'false' && e1.bar[3] === 44, JSON.stringify({ empty: [e0.hidden, e0.docW], next: [e1.hidden, e1.more?.open, e1.bar] }));
    evalJs(S, `(() => { fe.finishEdit(); fe.select(null); return 1; })()`);
  }

  // 1440: as on main.
  await open(1440, 900);
  const d = read();
  const sw = d.kids.find((k) => k[0] === 'style-menu')?.[3];
  const cw = d.kids.find((k) => k[0] === 'count')?.[3];
  const want = sw == null || cw == null ? [] : MAIN.map(([f, x, y, ww, hh], i) => [f, i > 2 ? Math.round((x + sw - 124.2) * 10) / 10 : x, y, f === 'style-menu' ? sw : f === 'count' ? cw : ww, hh]);
  const off = want.length !== d.kids.length ? ['count', want.length, d.kids.length] : want.map((v, i) => [v, d.kids[i]]).filter(([a, b]) => a[0] !== b[0] || a.slice(1).some((x, k) => Math.abs(x - b[k + 1]) > 1));
  const wantW = cw == null ? null : Math.round((MAIN.at(-1)[1] + sw - 124.2 + cw + 6) * 10) / 10;
  add('text bar 1440: as on main, no More, every tool at main\'s place, the bar where textBarPosition puts it',
    !d.hidden && !d.tight && !d.more && !off.length && Math.abs(d.bar[2] - wantW) <= 1 && d.bar[3] === 44 && !!d.place && d.place.want.every((v, k) => Math.abs(v - d.place.got[k]) <= 1),
    JSON.stringify({ off, bar: d.bar, wantW, place: d.place, tight: d.tight }));
  const lp = await press(`document.querySelector('${P} > button[data-fmt="link"]')`, 600);
  const l1 = read();
  add('text bar 1440: a real press on Link opens the link editor', lp && inside(l1.link, l1.iw, l1.ih), JSON.stringify({ lp, link: l1.link }));
  browser(S, 'press', 'Escape'); await pause(200);
  evalJs(S, `(() => { fe.finishEdit(); fe.select(null); localStorage.clear(); return 1; })()`);
  viewport(S, 1600, 1000); await pause(300);
};
