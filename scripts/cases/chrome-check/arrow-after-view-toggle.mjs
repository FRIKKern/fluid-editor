// J07, J14: a press on a canvas block takes the keys from the Device toggle. The press is prevented (it selects on let go),
// so the browser left the focus on Desktop View or Mobile View, and the next arrow switched views through the toggle's own
// arrows (choiceArrows) in place of moving the block (scout shots 36 and 38). With the focus on the toggle and no press
// after it, the arrows still move between the two views.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add, capture = () => {} }) => {
  const open = () => {
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    // A reload may give back the view the tab was left in: start each scenario in Desktop View, nothing focused.
    evalJs(S, `(() => { if (fe.bp !== 'desktop') fe.setBp('desktop'); document.activeElement?.blur(); return 1; })()`);
  };
  // From the n-th block of the first section on, one that a press at its middle reaches and that the arrow can move (for
  // ArrowRight, its end column short of the last line), scrolled into view: its place, id and the press point in the window.
  const target = (right, n) => evalJs(S, `(async () => {
    const f = document.getElementById('site-frame'), d = f.contentDocument;
    const s = fe.model.sections[0], last = ${right} ? (fe.bp === 'desktop' ? 26 : 10) : Infinity;
    for (const [i, b] of s.blocks.entries()) {
      const a = b.layout?.[fe.bp]?.area, el = d.querySelector('.fe-block[data-block-id="' + b.id + '"]');
      if (i < ${n} || !a || a[3] >= last || !el || b.layout[fe.bp].hidden) continue;
      el.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 150));
      const fr = f.getBoundingClientRect(), k = fr.width / f.offsetWidth || 1;
      const q = el.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
      if (d.elementFromPoint(x, y)?.closest('.fe-block') !== el) continue;
      return JSON.stringify({ i, sid: s.id, bid: b.id, x: Math.round(fr.left + x * k), y: Math.round(fr.top + y * k) });
    }
    return 'null';
  })()`);
  const read = (sid, bid) => evalJs(S, `(() => {
    const b = fe.model.sections.find((s) => s.id === ${JSON.stringify(sid)})?.blocks.find((x) => x.id === ${JSON.stringify(bid)});
    const f = document.activeElement;
    return JSON.stringify({ view: fe.bp, area: b?.layout?.[fe.bp]?.area || null, picked: fe.sel?.bid || null, undo: fe.undoDepth,
      focus: f === document.body ? 'body' : f?.id || f?.tagName || null });
  })()`);
  // The pointer over the block first: the hover's section chrome may cover its middle (at a phone width it does), so a
  // block whose middle is under the chrome is passed over for the next.
  const pressBlock = async (right) => {
    for (let n = 0, p; (p = target(right, n)); n = p.i + 1) {
      mouse(S, 'move', p.x, p.y);
      await pause(300);
      if (!evalJs(S, `document.elementFromPoint(${p.x}, ${p.y}) === document.getElementById('site-frame')`)) continue;
      mouse(S, 'down', p.x, p.y); mouse(S, 'up', p.x, p.y);
      return p;
    }
    return null;
  };
  // A fresh page, the toggles pressed in turn, a block pressed, then the arrow: the view and the block's area before and after.
  const run = async (toggles, key, shot) => {
    open();
    for (const t of toggles) { browser(S, 'click', t); await pause(400); }
    const p = await pressBlock(key === 'ArrowRight');
    if (!p) return { p };
    await pause(250);
    const before = read(p.sid, p.bid);
    browser(S, 'press', key);
    await pause(250);
    capture(shot);
    return { p, before, after: read(p.sid, p.bid) };
  };
  const moved = (r, view, dr, dc) => !!r.p && r.before.picked === r.p.bid && r.before.view === view && r.after.view === view
    && r.after.area?.[0] === r.before.area[0] + dr && r.after.area?.[1] === r.before.area[1] + dc && r.after.undo === r.before.undo + 1
    && r.before.focus !== 'bp-desktop' && r.before.focus !== 'bp-mobile';

  viewport(S, 1440, 900);
  cleanStart(S, BASE);
  const phone = await run(['#bp-mobile'], 'ArrowDown', 'arrow-after-mobile-toggle');
  add('view toggle: Mobile View pressed, then a block, ArrowDown moves the block one row and stays in Mobile View',
    moved(phone, 'mobile', 1, 0), JSON.stringify(phone));
  // Mobile View and back: the focus is left on Desktop View.
  const desk = await run(['#bp-mobile', '#bp-desktop'], 'ArrowRight', 'arrow-after-desktop-toggle');
  add('view toggle: Desktop View pressed, then a block, ArrowRight moves the block one column and stays in Desktop View',
    moved(desk, 'desktop', 0, 1), JSON.stringify(desk));

  // The same press and arrow on a fresh page, the toggle untouched, as before.
  const fresh = await run([], 'ArrowDown', 'arrow-on-fresh-page');
  add('view toggle: on a fresh page, a block pressed, ArrowDown moves the block one row in Desktop View', moved(fresh, 'desktop', 1, 0), JSON.stringify(fresh));

  // The toggle keeps its own arrows while it has the focus: no press on the canvas after it.
  open();
  browser(S, 'click', '#bp-desktop');
  await pause(200);
  const u0 = evalJs(S, 'fe.undoDepth');
  browser(S, 'press', 'ArrowRight');
  await pause(300);
  const own = evalJs(S, `JSON.stringify({ view: fe.bp, focus: document.activeElement?.id, undo: fe.undoDepth })`);
  add('view toggle: with the focus on Desktop View, ArrowRight still switches to Mobile View and moves the focus there',
    own.view === 'mobile' && own.focus === 'bp-mobile' && own.undo === u0, JSON.stringify(own));
};
