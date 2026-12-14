// The block toolbar and the section's buttons under an unsaved-draft notice (draft-keep.js, z-index 70; scout 18 slices 2
// and 3). A visitor comes back to a page with unsaved changes and, before pressing Restore or Discard, picks a heading near
// the top: on main its toolbar opened 60 px above it, under the notice, and Write, Edit, Pin, Duplicate and Remove could
// not be pressed at 768, 1024 and 1280. At 768 the notice also lay over the first section's Add Block, Drag and Lock, and
// Add Block's Search took the focus under it; at 1024 it lay over Search's right end. Here, with the notice up at each size,
// a pointer presses every button of the left, middle and right heading's toolbar where it stands, and Restore and Discard;
// at 768 and 1024 it presses each of the section's buttons, and Add Block opened by keys puts the focus in a Search box
// clear of the notice. At 768 Edit Section opens below the shifted controls. At 1280 Discard puts the bar back without
// another selection. Each size starts clean (cleanStart) and the case clears its page and draft after.
import { BASE } from '../../lib/base.mjs';

const page = 'draft-notice-clearance';
const key = `fluid-editor:model:v2:${page}`;
const lay = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
const BLOCKS = [['left', [2, 2, 4, 9], [2, 2, 4, 5]], ['middle', [2, 10, 4, 18], [6, 4, 8, 8]], ['right', [2, 19, 4, 26], [10, 7, 12, 10]]];
const SIZES = [[768, 1024], [1024, 768], [1280, 800]];
// Leave room for the 476 px section panel below the card, without moving the top headings.
const model = (title) => ({ version: 1, title, header: null, sections: [{ id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 28, mobile: 24 },
  blocks: BLOCKS.map(([id, d, m]) => ({ id, type: 'text', html: '<h2>About us</h2>', layout: { desktop: lay(d), mobile: lay(m) } })) }] });

// A box, and whether a pointer at b's centre, inside the window, reaches b.
const HELP = `const box = (e) => { const q = e?.getBoundingClientRect(); return q ? [q.left, q.top, q.right, q.bottom].map(Math.round) : null; };
  const name = (b) => b.getAttribute('aria-label') || b.dataset.tb || b.dataset.sc || b.textContent.trim();
  const at = (b) => { const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
    return q.width > 0 && q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight && document.elementFromPoint(x, y)?.closest('button, [role=button]') === b; };
  const notice = document.querySelector('.draft-bar');
  const whole = (n) => { const q = n?.getBoundingClientRect(); return !!q && q.width > 0 && q.left >= 0 && q.right <= innerWidth && q.top >= 0; };
  const restore = () => [...(notice?.querySelectorAll('button') || [])].map((b) => [b.textContent, at(b)]);`;
// The heading picked, then what a pointer reaches where it stands: each toolbar button (the size chip too), and Restore and Discard.
const BAR = (id) => `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x));
  fe.select('s', '${id}'); await sleep(500); ${HELP}
  const t = document.getElementById('block-toolbar');
  const bs = [...t.querySelectorAll('button, [role=button]')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
  return JSON.stringify({ id: '${id}', shown: !t.hidden, notice: box(notice), whole: whole(notice), bar: box(t), buttons: bs.map(name),
    missed: bs.filter((b) => !at(b)).map(name), restore: restore() }); })()`;
// The first section's buttons with the pointer over it (Layers, Add Block, and the card's with Drag and Lock), each pressed where it stands.
const CHROME = `(() => { ${HELP}
  const c = document.getElementById('section-chrome');
  const bs = c.hidden ? [] : [...c.querySelectorAll('[data-sc-part="layers"] button, [data-sc-part="add-block"] button, [data-sc-part="card"] :is(button, [role=button])')].filter((b) => b.getClientRects().length);
  return JSON.stringify({ notice: box(notice), whole: whole(notice), buttons: bs.map(name), missed: bs.filter((b) => !at(b)).map((b) => name(b) + ' ' + box(b)), restore: restore() }); })()`;
// Add Block opened by keys: the focus, and whether it lies under the notice or a pointer at its centre reaches the menu.
const SEARCH = `(() => { ${HELP}
  const m = document.getElementById('add-block-menu'), a = document.activeElement, q = a.getBoundingClientRect(), n = notice?.getBoundingClientRect();
  const under = !!n && q.left < n.right && q.right > n.left && q.top < n.bottom && q.bottom > n.top;
  const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
  return JSON.stringify({ open: !m.hidden, search: a.matches('input') && m.contains(a), focus: box(a), notice: box(notice), under, reached: !!hit && m.contains(hit) && !notice?.contains(hit) }); })()`;

// Compare the panel with the three controls as drawn, including the grip and lock outside the card.
const PANEL = `(() => { ${HELP}
  const panel = document.getElementById('section-panel'), card = document.querySelector('#section-chrome [data-sc-part="card"]');
  const controls = ['[data-sc="edit"]', '[data-sc-grip]', '[data-sc="lock"]'].map((sel) => card?.querySelector(sel));
  const frame = document.getElementById('site-frame');
  return JSON.stringify({ open: !panel.hidden && whole(panel), panel: box(panel), controls: controls.map(box),
    shifted: !!notice && card?.getBoundingClientRect().top > frame.getBoundingClientRect().top + 22,
    clear: controls.every((b) => b && at(b) && b.getBoundingClientRect().bottom <= panel.getBoundingClientRect().top) }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add, capture }) => {
  for (const [w, h] of SIZES) {
    viewport(S, w, h);
    cleanStart(S, BASE); await pause(300);
    evalJs(S, `(() => { localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(model('Saved')))});
      localStorage.setItem(${JSON.stringify(`${key}:draft`)}, ${JSON.stringify(JSON.stringify({ model: model('Unsaved') }))}); return 1; })()`);
    goto(S, `${BASE}/index.html?replay&page=${page}`);
    waitFor(S, '!!window.fe && !!document.querySelector(".draft-bar button")'); await pause(400);
    evalJs(S, `(() => { fe.setBp('desktop'); return 1; })()`); await pause(400);
    const bars = BLOCKS.map(([id]) => { const r = evalJs(S, BAR(id)); if (id === 'middle') capture?.(`${w}-toolbar-middle`); return r; });
    let snap = null;
    if (w === 1280) {
      const before = evalJs(S, BAR('middle'));
      browser(S, 'click', '.draft-bar button:nth-of-type(2)'); await pause(300);
      // Read before selecting again. A fresh selection supplies the normal position without the notice.
      const after = evalJs(S, `(() => { ${HELP}
        const t = document.getElementById('block-toolbar');
        return JSON.stringify({ gone: !notice, shown: !t.hidden, bar: box(t) }); })()`);
      const normal = evalJs(S, BAR('middle'));
      snap = { before: before.bar, after, normal: normal.bar, ok: before.shown && !!before.notice && after.gone && after.shown && normal.shown
        && after.bar[1] < before.bar[1] && Math.abs(after.bar[1] - normal.bar[1]) <= 1 };
    }
    add(`block toolbar under a draft notice ${w}: a pointer reaches every button of the left, middle and right heading's toolbar, and Restore and Discard`,
      bars.every((r) => r.shown && !!r.notice && r.whole && r.buttons.length >= 6 && !r.missed.length && r.restore.length === 2 && r.restore.every(([, ok]) => ok))
        && (w !== 1280 || snap.ok), JSON.stringify({ bars, snap }));
    evalJs(S, `(() => { fe.select(null); return 1; })()`); await pause(300);
    if (w <= 1024) {
      // The pointer over the first section, 120 px under its top.
      const p = evalJs(S, `(() => { const f = document.getElementById('site-frame'), fr = f.getBoundingClientRect(), r = f.contentDocument.querySelector('section[data-section-id]').getBoundingClientRect();
        return JSON.stringify({ x: Math.round(fr.left + r.left + r.width / 2), y: Math.round(fr.top + Math.max(r.top, 0) + 120) }); })()`);
      mouse(S, 'move', p.x, p.y); await pause(600);
      const c = evalJs(S, CHROME);
      capture?.(`${w}-section-buttons`);
      evalJs(S, `(() => { document.querySelector('#section-chrome [data-sc="add-block"]')?.focus(); return 1; })()`);
      browser(S, 'press', 'Enter'); await pause(600);
      const s = evalJs(S, SEARCH);
      browser(S, 'press', 'Escape'); await pause(300);
      let panel = null;
      if (w === 768) {
        browser(S, 'click', '#section-chrome [data-sc="edit"]'); await pause(500);
        panel = evalJs(S, PANEL);
        browser(S, 'press', 'Escape'); await pause(300);
      }
      add(`section buttons under a draft notice ${w}: a pointer reaches Add Block, Drag, Lock and the section's other buttons, and Add Block's Search takes the focus clear of the notice`,
        !!c.notice && c.whole && ['Add Block', 'Lock Section'].every((n) => c.buttons.includes(n)) && c.buttons.some((n) => /^Drag/.test(n)) && !c.missed.length
          && c.restore.length === 2 && c.restore.every(([, ok]) => ok) && s.open && s.search && !s.under && s.reached
          && (w !== 768 || (panel.open && panel.shifted && panel.clear)), JSON.stringify({ chrome: c, search: s, panel }));
    }
  }
  cleanStart(S, BASE);
  evalJs(S, `(() => { sessionStorage.removeItem('fluid-editor:place:v1:${page}'); return 1; })()`);
  viewport(S, 1600, 1000);
};
