// The keys to a block's toolbar and its section's buttons on its pill (J14; ours, the oracle shows no key hint; scout 3
// found Tab reaching every block but never a toolbar or a section button, the keys only in the "?" sheet). A block reached
// by Tab shows '⌥F10 tools · ⌥⇧E section' (Alt+F10 tools · Alt+Shift+E section off a Mac) after its name; a press or a
// pointer hover never does. The block's aria-describedby names that hint, so a screen reader reads it with the block.
// Alt+F10 on that block selects it and focuses its toolbar; Alt+Shift+E opens its own section's buttons. Real key presses
// and real pointer moves, 1440 and 390 wide.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add }) => {
  const at = async (w, h) => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe)()', 20);
    evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
      const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 16 }, blocks });
      const shape = (id, c, r) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [3, c, 8, c + 5], z: 1, justify: 'center', align: 'center' }, mobile: { area: [r, 2, r + 5, 8], z: 1, justify: 'center', align: 'center' } } });
      fe.setBp(${w < 768 ? "'mobile'" : "'desktop'"});
      fe.load({ version: 1, title: 'Keys', sections: [sec('s', [shape('a', 4, 2), shape('b', 12, 9)]), sec('t', [shape('c', 4, 2)])] }); await sleep(300);
      fe.select(null); document.getElementById('site-frame').contentWindow.scrollTo(0, 0); await sleep(200); return 1; })()`);
    await pause(200);
  };
  const want = evalJs(S, `(() => /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '') ? '⌥F10 tools · ⌥⇧E section' : 'Alt+F10 tools · Alt+Shift+E section')()`);
  const away = () => evalJs(S, `(() => { const q = document.querySelector('.bar').getBoundingClientRect(); return JSON.stringify([Math.round(q.left + 8), Math.round(q.top + q.height / 2)]); })()`);
  const centre = (id) => evalJs(S, `(() => { const f = document.getElementById('site-frame'), fr = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]').getBoundingClientRect();
    return JSON.stringify([Math.round(fr.left + q.left + q.width / 2), Math.round(fr.top + q.top + q.height / 2)]); })()`);
  const focus = (id) => evalJs(S, `(async () => { const f = document.getElementById('site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]').focus(); await new Promise((r) => setTimeout(r, 100)); return 1; })()`);
  // What shows: each hint on screen, its text and box; the focused block, its describedby and what that names; the
  // selection, the focused toolbar or section button; and whether a shown hint touches its block or the toolbar.
  const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, fr = f.getBoundingClientRect();
    const box = (e) => { const q = e.getBoundingClientRect(); return [q.left + fr.left, q.top + fr.top, q.right + fr.left, q.bottom + fr.top].map((v) => Math.round(v)); };
    const meet = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
    const shown = [...d.querySelectorAll('.fe-label-keys')].filter((e) => e.getClientRects().length && getComputedStyle(e.closest('.fe-label')).opacity === '1');
    const a = d.activeElement?.matches?.('.fe-block') ? d.activeElement : null, ref = a?.getAttribute('aria-describedby');
    const tb = document.getElementById('block-toolbar'), tbBox = tb.hidden ? null : (() => { const q = tb.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); })();
    const hints = shown.map((e) => { const blk = d.querySelector('.fe-block[data-block-id="' + e.closest('.fe-label').dataset.for + '"]'), h = box(e);
      return { for: e.closest('.fe-label').dataset.for, text: e.textContent, box: h, onBlock: !!blk && meet(h, box(blk)), onBar: !!tbBox && meet(h, tbBox), inView: h[0] >= fr.left && h[2] <= fr.right }; });
    const out = document.activeElement;
    return JSON.stringify({ hints, focus: a?.dataset.blockId || null, ref, said: ref ? d.getElementById(ref)?.textContent || null : null,
      sel: fe.sel?.bid ?? null, bar: out?.closest?.('#block-toolbar') ? out.dataset.tb || out.getAttribute('aria-label') : null,
      chrome: out?.matches?.('button[data-sc]') ? out.dataset.sc : null, chromeSid: out?.matches?.('button[data-sc]') ? (() => { const q = out.getBoundingClientRect(), y = q.top + q.height / 2;
        return [...d.querySelectorAll('section[data-section-id]')].find((x) => { const r = x.getBoundingClientRect(); return r.top + fr.top <= y && r.bottom + fr.top > y; })?.dataset.sectionId || null; })() : null }); })()`);

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    await at(w, h);
    const tag = `keyboard route hint ${w}`;
    mouse(S, 'move', ...away()); await pause(100);
    const none = read();
    add(`${tag}: no hint before a focus`, none.hints.length === 0, JSON.stringify(none));
    focus('a'); browser(S, 'press', 'Tab'); await pause(200);
    const tab = read();
    add(`${tag}: Tab onto a block shows its keys after its name, and only on it`, tab.focus === 'b' && tab.hints.length === 1 && tab.hints[0].for === 'b' && tab.hints[0].text === want, JSON.stringify({ want, tab }));
    add(`${tag}: the hint is in the canvas, off the block and off the toolbar`, tab.hints.length === 1 && tab.hints[0].inView && !tab.hints[0].onBlock && !tab.hints[0].onBar, JSON.stringify(tab.hints));
    add(`${tag}: aria-describedby on the block names the hint, so it is read with the block`, tab.ref === 'fe-keys-b' && tab.said === want, JSON.stringify({ ref: tab.ref, said: tab.said }));
    // Alt+F10 from the block reached by Tab: selected, its toolbar's first button focused; no hint over the toolbar.
    browser(S, 'press', 'Alt+F10'); await pause(250);
    const bar = read();
    add(`${tag}: Alt+F10 on it selects it and focuses its toolbar; the hint goes`, bar.sel === 'b' && !!bar.bar && bar.hints.length === 0, JSON.stringify(bar));
    browser(S, 'press', 'Escape'); await pause(100); browser(S, 'press', 'Escape'); await pause(150);
    evalJs(S, `(() => { fe.select(null); return 1; })()`); await pause(100);
    // Alt+Shift+E from a block reached by Tab in the second section: that section's Edit Section, not the one in the middle.
    focus('b'); browser(S, 'press', 'Tab'); await pause(200);
    const tabC = read();
    browser(S, 'press', 'Alt+Shift+E'); await pause(250);
    const sec = read();
    add(`${tag}: Alt+Shift+E on it focuses its own section's Edit Section`, tabC.focus === 'c' && sec.chrome === 'edit' && sec.chromeSid === 't', JSON.stringify({ tabC, sec }));
    browser(S, 'press', 'Escape'); await pause(200);
    const back = read();
    add(`${tag}: Escape gives the focus back to that block`, back.focus === 'c', JSON.stringify(back));
    // The pointer: a hover shows the pill without the keys; a press selects with no hint either.
    evalJs(S, `(() => { const f = document.getElementById('site-frame'); f.contentDocument.activeElement?.blur?.(); fe.select(null); f.contentWindow.scrollTo(0, 0); return 1; })()`);
    await pause(200);
    mouse(S, 'move', ...away()); await pause(100);
    mouse(S, 'move', ...centre('a')); await pause(150);
    const hov = read();
    const pill = evalJs(S, `(() => !!document.getElementById('site-frame').contentDocument.querySelector('.fe-label.is-on[data-for="a"]'))()`);
    add(`${tag}: a pointer hover shows the name pill, not the keys`, pill === true && hov.hints.length === 0, JSON.stringify({ pill, hov }));
    const [x, y] = centre('a');
    mouse(S, 'down', x, y, { button: 'left' }); mouse(S, 'up', x, y, { button: 'left' }); await pause(250);
    const click = read();
    add(`${tag}: a click selects with no hint`, click.sel === 'a' && click.hints.length === 0, JSON.stringify(click));
    evalJs(S, `(() => { fe.select(null); return 1; })()`);
  }
  viewport(S, 1600, 1000);
};
