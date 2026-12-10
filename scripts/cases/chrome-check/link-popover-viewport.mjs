// E7 near the window's bottom (ours: the oracle's reads give the place, "centred under the button and 7px below it", not
// what happens at the edge). Scout 3 opened the toolbar's link editor on Learn more at y 747 in a 900px window: its page
// list ran off the screen (Services /services cut) and the editor lay over the button it edits. Now the oracle's place stays
// where the editor and its list fit, and the editor turns over above the toolbar's button and the block where they do not
// (fitLinkPop in link-suggest.js). Read at 1440 and 390 wide, near the bottom and in the normal place, with real keys:
// the field focused on opening, ArrowDown and ArrowUp walk the list with the active page in the window, a word no page has
// leaves no list, the first Escape takes the list, the next closes the editor; from the toolbar the focus goes back to its
// Link button. Under 768px the shell shows Mobile View, whose toolbar has no Link button, so at 390 the editor opens from
// the block panel's Attach link: there it sits 61px above the row (LINKMENU.json), and near the bottom moves up only as far
// as it must, overlapping the panel as before, since a 390px window has no room beside the panel.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
  const press = (key) => browser(S, 'press', key);
  const open = () => {
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  // Learn more, its top at y in the window, selected; then a press on the toolbar's Link button, or on Edit and the
  // panel's Attach link.
  const openAt = async (y, how) => {
    evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); await sleep(150);
      const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
      const s = fe.model.sections.find((x) => x.blocks.some((b) => b.type === 'button' && b.label === 'Learn more')), b = s.blocks.find((x) => x.type === 'button' && x.label === 'Learn more');
      const el = d.querySelector('.fe-block[data-block-id="' + b.id + '"]');
      W.scrollTo(0, W.scrollY + el.getBoundingClientRect().top + f.getBoundingClientRect().top - ${y}); await sleep(300);
      fe.select(s.id, b.id); await sleep(300); window.__lpvBid = b.id; return 1; })()`);
    if (how === 'panel') { browser(S, 'click', '#block-toolbar [data-tb="edit"]'); await pause(400); browser(S, 'click', '#block-panel [data-link]'); }
    else browser(S, 'click', '#block-toolbar [data-tb="link"]');
    await pause(600); // the other pages' links come in after the first draw
  };
  const read = () => evalJs(S, `(() => {
    const f = document.getElementById('site-frame'), fr = f.getBoundingClientRect(), p = document.getElementById('link-popover');
    const box = (q) => [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v));
    const link = document.querySelector('#block-toolbar [data-tb="link"]'), row = document.querySelector('#block-panel:not([hidden]) [data-link]'), panel = document.getElementById('block-panel'), el = f.contentDocument.querySelector('.fe-block[data-block-id="' + window.__lpvBid + '"]');
    const q = el.getBoundingClientRect(), list = p.querySelector('.lk-pages'), input = p.querySelector('.lk-input'), a = document.activeElement;
    const lq = list && !list.hidden ? list.getBoundingClientRect() : null;
    const act = input && list && input.getAttribute('aria-activedescendant') ? list.querySelector('#' + CSS.escape(input.getAttribute('aria-activedescendant'))) : null;
    const rows = list && !list.hidden ? [...list.querySelectorAll('.lk-page')].filter((o) => o.getClientRects().length).map((o) => o.getAttribute('aria-label')) : [];
    return { W: innerWidth, H: innerHeight, open: !p.hidden, pop: p.hidden ? null : box(p.getBoundingClientRect()), list: lq && box(lq), scrolls: !!list && list.scrollHeight > list.clientHeight + 1,
      rows, link: link && box(link.getBoundingClientRect()), row: row && box(row.getBoundingClientRect()), panelLeft: panel.hidden ? null : Math.round(panel.getBoundingClientRect().left), block: box({ left: fr.left + q.left, top: fr.top + q.top, right: fr.left + q.right, bottom: fr.top + q.bottom }),
      focus: a === input ? 'field' : a === link ? 'link button' : (a?.getAttribute('aria-label') || a?.className || a?.tagName), expanded: input?.getAttribute('aria-expanded'),
      active: act ? { name: act.getAttribute('aria-label'), box: box(act.getBoundingClientRect()) } : null };
  })()`);
  const inside = (b, r) => !!b && b[0] >= 0 && b[1] >= 0 && b[2] <= r.W && b[3] <= r.H;
  const clear = (a, b) => !a || !b || a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];
  const within = (b, outer) => !!b && !!outer && b[1] >= outer[1] - 1 && b[3] <= outer[3] + 1;

  for (const [w, h, low, high, how] of [[1440, 900, 747, 300, 'toolbar'], [390, 844, 400, 200, 'panel']]) {
    const tag = `link editor at ${w}, from the ${how === 'panel' ? 'panel' : 'toolbar'}`;
    viewport(S, w, h);
    cleanStart(S, BASE);
    open();
    // Near the bottom: the editor and its list stay in the window, the list scrolls if it must; from the toolbar neither
    // lies over the button being edited or the toolbar's Link button.
    await openAt(low, how);
    const r = read();
    capture(`${w}-near-bottom`);
    add(`${tag}, button near the bottom: editor and list inside the window`, r.open && inside(r.pop, r) && (!r.list || inside(r.list, r)), JSON.stringify(r));
    if (how === 'toolbar') add(`${tag}, button near the bottom: the editor and its list leave the button and the Link button clear`,
      r.open && clear(r.pop, r.block) && clear(r.list, r.block) && clear(r.pop, r.link) && clear(r.list, r.link), JSON.stringify(r));
    add(`${tag}, button near the bottom: every page in the list, field focused, list open`, r.rows.includes('Services/services') && r.rows.includes('Home/home') && r.focus === 'field' && r.expanded === 'true', JSON.stringify(r));
    // Keys: ArrowDown takes the first page, ArrowUp from it goes round to the last; each is shown inside the list and the window.
    press('ArrowDown'); await pause(120);
    const down = read();
    press('ArrowUp'); await pause(120); press('ArrowUp'); await pause(120);
    const up = read();
    capture(`${w}-near-bottom-last-active`);
    add(`${tag}, button near the bottom: ArrowDown and ArrowUp reach the first and last page in view`,
      !!down.active && !!up.active && down.active.name !== up.active.name && inside(down.active.box, down) && inside(up.active.box, up)
      && within(down.active.box, down.list) && within(up.active.box, up.list) && down.focus === 'field' && up.focus === 'field', JSON.stringify({ down: down.active, up: up.active, list: up.list, H: up.H }));
    // The empty state: a word no page has leaves the editor in the window with no list.
    browser(S, 'fill', '#link-popover .lk-input', 'zzqx'); await pause(150);
    const none = read();
    capture(`${w}-near-bottom-no-match`);
    add(`${tag}, button near the bottom: no page matches, no list, editor in the window`, none.open && !none.list && none.expanded === 'false' && inside(none.pop, none) && (how !== 'toolbar' || clear(none.pop, none.block)), JSON.stringify(none));
    browser(S, 'fill', '#link-popover .lk-input', ''); await pause(150);
    press('Escape'); await pause(150);
    const esc1 = read();
    press('Escape'); await pause(250);
    const esc2 = read();
    if (how === 'toolbar') add(`${tag}: the first Escape takes the list, the next closes the editor and focuses the Link button`, esc1.open && !esc1.list && !esc2.open && esc2.focus === 'link button', JSON.stringify({ esc1, esc2 }));
    else add(`${tag}: the first Escape takes the list, the next closes the editor`, esc1.open && !esc1.list && !esc2.open, JSON.stringify({ esc1, esc2 }));
    // The normal place, the oracle's: from the toolbar centred under the Link button and 7px below it; from the panel 61px
    // above Attach link and 342px left of the panel, or 8px from the window's edge. The list is in the window.
    await openAt(high, how);
    const n = read();
    capture(`${w}-normal`);
    const mid = n.link && n.pop && Math.abs((n.pop[0] + n.pop[2]) / 2 - (n.link[0] + n.link[2]) / 2) <= 1;
    const oracle = how === 'toolbar' ? Math.abs(n.pop?.[1] - n.link?.[3] - 7) <= 1 && (mid || n.pop?.[0] === 8)
      : Math.abs(n.pop?.[1] - (n.row?.[1] - 61)) <= 1 && n.pop?.[0] === Math.max(8, n.panelLeft - 342);
    add(`${tag}, button higher up: the oracle's place, the editor and its list inside the window`, n.open && oracle && inside(n.pop, n) && inside(n.list, n), JSON.stringify(n));
    press('Escape'); await pause(150); press('Escape'); await pause(250);
  }
  viewport(S, 1600, 1000);
};
