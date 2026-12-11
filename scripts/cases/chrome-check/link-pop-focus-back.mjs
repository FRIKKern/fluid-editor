// E7: where the focus goes when the link editor closes by a key (ours; the oracle's CAP-E7REOPEN2.json reads only the
// toolbar's Link button getting it back). Under 768px Mobile View has no Link button in the toolbar, so the editor opens from
// the block panel's Attach link; there Escape left the focus on the page's body, and a keyboard user lost their place. Now
// it goes back to the control that opened it, ring showing (linkOpener in link-suggest.js): Attach link after Escape, the
// link's row after an address entered (the panel is drawn again with the link), Edit after Escape from Edit. The toolbar's
// Link button gets it back as before. Keys only: Alt+F10 to the toolbar, the arrows to Edit or Link, Enter, Tab in the panel.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const press = (key) => browser(S, 'press', key);
  const open = () => {
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  const pick = () => evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x));
    fe.select(null); await sleep(150);
    const s = fe.model.sections.find((x) => x.blocks.some((b) => b.type === 'button' && b.label === 'Learn more')), b = s.blocks.find((x) => x.type === 'button' && x.label === 'Learn more');
    fe.select(s.id, b.id); await sleep(300); return 1; })()`);
  // What has the focus, and whether its ring shows (:focus-visible and an outline or a shadow drawn).
  const focus = () => evalJs(S, `(() => {
    const a = document.activeElement, p = document.getElementById('link-popover');
    if (!a || a === document.body) return { at: 'body', open: !p.hidden };
    const cs = getComputedStyle(a), ring = a.matches(':focus-visible') && ((cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none');
    const at = a.matches('#block-toolbar [data-tb="link"]') ? 'toolbar Link' : a.matches('#block-panel .bp-attach') ? 'Attach link'
      : a.matches('#block-panel .bp-link-url') ? 'link row' : a.matches('#block-panel .bp-link-actions [data-link="edit"]') ? 'Edit' : a.matches('#link-popover .lk-input') ? 'field' : a.tagName + '.' + a.className;
    return { at, ring, open: !p.hidden };
  })()`);
  const toBar = async (tb) => {
    press('Alt+F10'); await pause(150);
    for (let i = 0; i < 12 && evalJs(S, 'document.activeElement?.dataset?.tb || ""') !== tb; i++) { press('ArrowRight'); await pause(80); }
  };
  // Tab through the panel to the control `sel` (the panel opened by the toolbar's Edit).
  const tabTo = async (sel) => {
    for (let i = 0; i < 40 && !evalJs(S, `!!document.activeElement?.matches?.(${JSON.stringify(sel)})`); i++) { press('Tab'); await pause(60); }
  };
  const fromPanel = async (sel) => { await toBar('edit'); press('Enter'); await pause(400); await tabTo(sel); };
  const opened = async () => { press('Enter'); await pause(600); return focus(); };
  // Escape takes the list first when it shows, then closes the editor (LINKMENU.json); never one more, which is the panel's.
  const escape = async () => {
    for (let i = 0; i < 3 && evalJs(S, '!document.getElementById("link-popover").hidden'); i++) { press('Escape'); await pause(200); }
    return focus();
  };
  const enter = async () => { browser(S, 'fill', '#link-popover .lk-input', 'https://example.org/focus'); press('Enter'); await pause(300); return focus(); };
  const row = (what, f, at, back) => add(what, f.open === false && f.at === at && f.ring === true && back.at === 'field', JSON.stringify({ opened: back, closed: f }));

  for (const [w, h, how] of [[390, 844, 'panel'], [1440, 900, 'panel'], [1440, 900, 'toolbar']]) {
    const tag = `link editor at ${w}, from the ${how === 'panel' ? "panel's Attach link" : "toolbar's Link button"}`;
    viewport(S, w, h);
    cleanStart(S, BASE);
    open();
    await pick();
    if (how === 'toolbar') await toBar('link'); else await fromPanel('#block-panel .bp-attach');
    let o = await opened();
    row(`${tag}: Escape gives the focus back to it, ring showing`, await escape(), how === 'toolbar' ? 'toolbar Link' : 'Attach link', o);
    if (w === 1440 && how === 'panel') continue;
    await pick();
    if (how === 'toolbar') await toBar('link'); else await fromPanel('#block-panel .bp-attach');
    o = await opened();
    row(`${tag}: an address and Enter close it, the focus on ${how === 'toolbar' ? 'the Link button' : "the link's new row"}, ring showing`, await enter(), how === 'toolbar' ? 'toolbar Link' : 'link row', o);
    if (how !== 'panel') continue;
    // The link is there now: its row's Edit opens the editor again, and Escape gives the focus back to Edit.
    await pick();
    await fromPanel('#block-panel .bp-link-actions [data-link="edit"]');
    o = await opened();
    row(`${tag}: from the link row's Edit, Escape gives the focus back to Edit, ring showing`, await escape(), 'Edit', o);
  }
  viewport(S, 1600, 1000);
};
