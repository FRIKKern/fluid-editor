// Scout 2's leftover nits (ours, none read on the oracle).
// Add Block's Recent row: with Recent drawn after Essentials, a first add leaves Essentials where it was, so a press
// remembered from the first open still lands on the same tile, 1440 wide (a phone-sized window draws the Mobile view, whose
// sections have no Add Block, as on the oracle); the menu's keys reach both groups.
// At 390 and 1440 wide:
// The Pages menu lists Home first, and its keys walk up to it from the page being edited.
// The saved published page's Edit page button: scrolled to the end, no words lie under it, at 390 and 1440 wide.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add }) => {
  const open = () => {
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  // Add Block opened as a person does: nothing selected, the pointer over the demo's second section, its Add Block pressed.
  // The section is scrolled to the same place each time, so the menu opens at the same place.
  const openAdd = () => evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x));
    const menu = document.getElementById('add-block-menu'); menu.hidden = true; fe.select(null); await sleep(80);
    const f = document.getElementById('site-frame'), W = f.contentWindow, sec = f.contentDocument.querySelectorAll('section.page-section')[1];
    W.scrollTo({ top: W.scrollY + sec.getBoundingClientRect().top - 40, behavior: 'instant' }); await sleep(250);
    const q = sec.getBoundingClientRect();
    sec.dispatchEvent(new W.PointerEvent('pointermove', { bubbles: true, clientX: q.left + q.width / 2, clientY: q.top + 60 })); await sleep(250);
    const b = document.querySelector('button[data-sc="add-block"]'); if (!b || !b.offsetWidth) return { opened: false };
    b.click(); await sleep(250);
    const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); };
    const heads = [...menu.querySelectorAll('.am-head')], ess = heads.find((h) => h.textContent === 'Essentials');
    const essTiles = [...(ess?.nextElementSibling?.querySelectorAll('button[data-add]') || [])];
    return { opened: !menu.hidden, heads: heads.map((h) => h.textContent), ess: ess && box(ess), tiles: essTiles.map((t) => [t.dataset.add, ...box(t)]),
      focus: document.activeElement?.dataset?.am || document.activeElement?.dataset?.add || document.activeElement?.tagName };
  })()`);
  const hitAt = (x, y) => evalJs(S, `(() => { const e = document.elementFromPoint(${x}, ${y}), t = e && e.closest('button[data-add]'); if (!t) return null;
    const h = t.closest('.am-grid')?.previousElementSibling; return [t.dataset.add, h?.textContent || null]; })()`);

  for (const [w, h] of [[390, 844], [1440, 900]]) {
    viewport(S, w, h);
    cleanStart(S, BASE);
    open();
    await pause(400);
    if (w >= 1024) {
    evalJs(S, `(() => { localStorage.removeItem('fe-recent-blocks'); localStorage.removeItem('fe-fav-blocks'); return 1; })()`);
    const first = openAdd();
    // A Button added from the menu, as a press on its tile; then the menu opened again the same way.
    evalJs(S, `(async () => { document.querySelector('#add-block-menu button[data-add="Button"]')?.click(); await new Promise((r) => setTimeout(r, 400)); return 1; })()`);
    const again = openAdd();
    const same = !!first.ess && !!again.ess && Math.abs(first.ess[1] - again.ess[1]) <= 1 && first.tiles.length === again.tiles.length
      && first.tiles.every((t, k) => t[0] === again.tiles[k][0] && Math.abs(t[1] - again.tiles[k][1]) <= 1 && Math.abs(t[2] - again.tiles[k][2]) <= 1);
    add(`scout2 Add Block ${w}: after a first add, Recent shows and Essentials keeps its place`, first.opened && again.opened && again.heads.includes('Recent') && same,
      JSON.stringify({ first: { heads: first.heads, ess: first.ess, tiles: first.tiles.slice(0, 3) }, again: { heads: again.heads, ess: again.ess, tiles: again.tiles.slice(0, 3) } }));
    // The press remembered from the first open: Image's middle, which a Recent row on top would leave on empty space.
    const img = first.tiles.find((t) => t[0] === 'Image'), hit = img && hitAt(img[1] + img[3] / 2, img[2] + img[4] / 2);
    add(`scout2 Add Block ${w}: a press where Image was still lands on Essentials' Image`, JSON.stringify(hit) === '["Image","Essentials"]', JSON.stringify({ img, hit }));
    // Keys: Search has the focus; ArrowDown goes to Essentials' first tile; End to the last tile, Recent's when it is last
    // of the shown groups' order, else the menu's last; Escape closes the menu.
    browser(S, 'press', 'ArrowDown');
    await pause(150);
    const down = evalJs(S, `(() => { const a = document.activeElement; return [a?.dataset?.add || null, a?.closest('.am-grid')?.previousElementSibling?.textContent || null]; })()`);
    add(`scout2 Add Block ${w}: Search has the focus, ArrowDown goes to Essentials' Text`, again.focus === 'search' && JSON.stringify(down) === '["Text","Essentials"]', JSON.stringify({ focus: again.focus, down }));
    // From Essentials' last tile, ArrowRight goes on into Recent's first.
    const lastEss = again.tiles.at(-1)?.[0];
    evalJs(S, `(() => { const t = [...document.querySelectorAll('#add-block-menu .am-head')].find((h) => h.textContent === 'Essentials')?.nextElementSibling?.querySelector('button[data-add="${lastEss}"]'); t?.focus(); return !!t; })()`);
    browser(S, 'press', 'ArrowRight');
    await pause(150);
    const into = evalJs(S, `(() => { const a = document.activeElement; return [a?.dataset?.add || null, a?.closest('.am-grid')?.previousElementSibling?.textContent || null]; })()`);
    add(`scout2 Add Block ${w}: ArrowRight from Essentials' last tile goes to Recent's Button`, JSON.stringify(into) === '["Button","Recent"]', JSON.stringify({ lastEss, into }));
    browser(S, 'press', 'Escape');
    await pause(150);
    add(`scout2 Add Block ${w}: Escape closes the menu`, evalJs(S, `document.getElementById('add-block-menu').hidden`));
    evalJs(S, `(() => { localStorage.removeItem('fe-recent-blocks'); return 1; })()`);
    }

    // The Pages menu: Home first; the focus opens on the page being edited (the demo), ArrowUp goes to Home, Escape gives
    // the focus back to the page name.
    const pages = evalJs(S, `(async () => { fe.select(null); const t = document.getElementById('pages-toggle'); t.click(); await new Promise((r) => setTimeout(r, 300));
      return { rows: [...document.querySelectorAll('#page-list [role="option"]')].map((o) => o.dataset.page), focus: document.activeElement?.dataset?.page ?? null }; })()`);
    browser(S, 'press', 'ArrowUp');
    await pause(150);
    const up = evalJs(S, `document.activeElement?.dataset?.page ?? null`);
    browser(S, 'press', 'Escape');
    await pause(150);
    const back = evalJs(S, `({ closed: document.getElementById('page-list').hidden, focus: document.activeElement?.id || null })`);
    add(`scout2 Pages ${w}: Home is the first row, ArrowUp from the demo reaches it, Escape goes back to the page name`,
      pages.rows[0] === 'home' && pages.rows.includes('') && pages.focus === '' && up === 'home' && back.closed && back.focus === 'pages-toggle',
      JSON.stringify({ pages, up, back }));

    // The saved published page (Exit's), scrolled to its end: no words of the page lie under the Edit page button.
    for (const page of ['', 'about']) {
      goto(S, `${BASE}/page.html?${page ? `page=${page}&` : ''}saved`);
      waitFor(S, '() => document.documentElement.dataset.rendered === "true" && !!document.querySelector(".fe-edit-page")');
      const r = evalJs(S, `(async () => {
        for (let i = 0, last = -1; i < 20; i++) { const H = document.documentElement.scrollHeight; window.scrollTo({ top: H, behavior: 'instant' }); await new Promise((res) => setTimeout(res, 200)); if (H === last && Math.abs(scrollY + innerHeight - H) < 2) break; last = H; }
        const a = document.querySelector('.fe-edit-page'), p = a.getBoundingClientRect();
        const meet = (q) => q.width && q.height && q.left < p.right && q.right > p.left && q.top < p.bottom && q.bottom > p.top;
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), under = [];
        for (let n; (n = walk.nextNode());) { if (!n.textContent.trim() || a.contains(n)) continue; const g = document.createRange(); g.selectNodeContents(n); if ([...g.getClientRects()].some(meet)) under.push(n.textContent.trim().slice(0, 40)); }
        return { pill: [p.left, p.top, p.width, p.height].map(Math.round), under, last: document.body.lastElementChild === a, end: Math.round(document.documentElement.scrollHeight - scrollY - innerHeight) };
      })()`);
      add(`scout2 Edit page ${w} ${page || 'demo'}: scrolled to the end, no words under the button, the button last in the page`,
        r.pill[2] > 0 && r.end <= 1 && r.last && !r.under.length, JSON.stringify(r));
    }
  }
  viewport(S, 1600, 1000);
};
