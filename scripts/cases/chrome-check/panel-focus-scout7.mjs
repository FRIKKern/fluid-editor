// Scout 7 slices 2, 3, 6 and 11 (ours, none read on the oracle), at 1440 and 390 wide, by real key presses:
// - 2: Add a Video and Replace (a picture) in the Block Editor, pressed by Enter: the clip or picture lands, the panel is
//   drawn again, and the focus stays on the button that was pressed (Add a Video is Replace by then), not on <body>.
//   The browser's file chooser is stood in for by a synthetic file (a clip the page records itself, a 64 by 36 PNG).
// - 3: a video whose clip this tab never had (a blob: address from before a reload) says so in words on the block, 4.5:1
//   or more, in the Block Editor with Add a Video, and in the failure line (fail-line.js). video-check walks the reload.
// - 6: Open Layers Panel by Enter puts the focus on Filter blocks; Escape gives it back to the button.
// - 6, scout 12: under 768 px a real tap or click on it puts the focus on Filter blocks too (its card hides while Layers is open).
// - 11: Hide on mobile from the block menu, by keys (Shift+F10, H, H, Enter) and by pointer (a right press, then a press on
//   the row), says "Hidden on mobile", as Cmd+Alt+H does, and the focus goes to a block, not the canvas body.
import { BASE } from '../../lib/base.mjs';
import { cdp } from '../../lib/cmux.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add, capture = () => {} }) => {
  const read = (js) => evalJs(S, js);
  const press = (key) => browser(S, 'press', key);
  const LOST = 'This video was not kept after the page was reloaded. Add it again.';
  const open = () => {
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  // One block alone in the first section, selected, its Block Editor open on Content.
  const lone = async (block) => {
    read(`(() => { const layout = { area: [1, 2, 9, 10], z: 1, align: 'center', justify: 'center' }, m = structuredClone(fe.model);
      m.sections[0].blocks = [{ ...${JSON.stringify(block)}, layout: { desktop: layout, mobile: structuredClone(layout) } }]; fe.load(m); return 1; })()`);
    waitFor(S, `() => !!document.querySelector('#site-frame').contentDocument.querySelector('[data-block-id="${block.id}"]')`);
    read(`(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); fe.select(fe.model.sections[0].id, '${block.id}'); await sleep(200);
      document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300); document.querySelector('#block-panel [data-btab="Content"]')?.click(); await sleep(200); return 1; })()`);
    await pause(200);
  };
  // Where the focus is: the editor's own element, or the block inside the canvas frame.
  const FOCUS = `(() => { const a = document.activeElement, f = document.getElementById('site-frame');
    if (a === f) { const d = f.contentDocument.activeElement; return { in: 'frame', block: d?.closest?.('.fe-block')?.dataset.blockId || null, tag: d?.tagName || null }; }
    return { in: 'editor', tag: a?.tagName || null, act: a?.dataset?.videoAct || a?.dataset?.imageAct || null, label: a?.getAttribute?.('aria-label') || a?.textContent?.trim().slice(0, 30) || null,
      cls: a?.className || null, inPanel: !!a?.closest?.('#block-panel'), inLayers: !!a?.closest?.('#layers-panel'), ring: !!a?.matches?.(':focus-visible') }; })()`;
  const focus = () => read(FOCUS);
  // The browser's file chooser: the next click() on a file input of the kind takes the file the page made.
  const chooser = (sel, make) => read(`(async () => { const file = await (${make})(); const orig = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () { if (!this.matches('${sel}')) return orig.call(this); HTMLInputElement.prototype.click = orig;
      const dt = new DataTransfer(); dt.items.add(file); this.files = dt.files; setTimeout(() => this.dispatchEvent(new Event('change', { bubbles: true })), 50); };
    return file.size; })()`);
  const CLIP = `async () => { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'), rec = new MediaRecorder(c.captureStream(20)), parts = [];
    rec.ondataavailable = (e) => parts.push(e.data); rec.start(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#a33' : '#3a3'; g.fillRect(0, 0, 320, 180); await new Promise((r) => setTimeout(r, 60)); }
    await new Promise((r) => { rec.onstop = r; rec.stop(); }); return new File(parts, 'synthetic clip.webm', { type: 'video/webm' }); }`;
  const PNG = `async () => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.fillStyle = '#1d4791'; g.fillRect(0, 0, 64, 36);
    return new File([await new Promise((r) => c.toBlob(r, 'image/png'))], 'synthetic.png', { type: 'image/png' }); }`;
  const RATIO = `const lum = (c) => { const [r, g, b] = c.match(/[\\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100; };
    const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\\(.*, 0\\)$|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };`;

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `panel focus scout 7 ${w}`, shot = (name) => capture(`${name}-${w}`);
    viewport(S, w, h);
    cleanStart(S, BASE);
    open();

    // Slice 2, video: Add a Video by Enter, a clip picked; then Replace by Enter, another clip.
    await lone({ id: 'pfvid', type: 'video' });
    chooser('[data-video-file]', CLIP);
    read(`document.querySelector('#block-panel [data-video-act="add"]')?.focus()`);
    const vWas = focus();
    press('Enter');
    try { waitFor(S, `() => !!fe.model.sections[0].blocks[0].video?.src`, 15); } catch {}
    await pause(400);
    const vNow = focus();
    add(`${N}: Add a Video by Enter: the clip lands and the focus stays on its button (Replace now)`,
      vWas.act === 'add' && read(`!!fe.model.sections[0].blocks[0].video?.src`) === true && vNow.in === 'editor' && vNow.inPanel && vNow.act === 'add' && vNow.label === 'Replace' && vNow.ring, JSON.stringify({ was: vWas, now: vNow }));
    shot('video-added-focus');
    chooser('[data-video-file]', CLIP);
    const src1 = read(`fe.model.sections[0].blocks[0].video?.src || null`);
    press('Enter');
    try { waitFor(S, `() => fe.model.sections[0].blocks[0].video?.src !== ${JSON.stringify(src1)}`, 15); } catch {}
    await pause(400);
    const vAgain = focus();
    add(`${N}: Replace (a video) by Enter: the new clip lands and the focus stays on Replace`,
      read(`fe.model.sections[0].blocks[0].video?.src !== ${JSON.stringify(src1)}`) === true && vAgain.inPanel && vAgain.act === 'add' && vAgain.label === 'Replace', JSON.stringify(vAgain));
    // The next Tab goes on from there, inside the Block Editor, not from the top bar.
    press('Tab');
    await pause(150);
    const vTab = focus();
    add(`${N}: after Replace the next Tab stays in the Block Editor`, vAgain.act === 'add' && vTab.inPanel, JSON.stringify(vTab));

    // Slice 2, picture: Replace by Enter on an Image with a picture.
    await lone({ id: 'pfpic', type: 'image', alt: 'Synthetic blue', src: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="36"%3E%3Crect width="64" height="36" fill="%23c04030"/%3E%3C/svg%3E', aspect: 64 / 36 });
    chooser('[data-image-file]', PNG);
    read(`document.querySelector('#block-panel [data-image-act="replace"]')?.focus()`);
    const pWas = focus();
    press('Enter');
    try { waitFor(S, `() => /^data:image\\/webp/.test(fe.model.sections[0].blocks[0].src || '')`, 15); } catch {}
    await pause(400);
    const pNow = focus();
    add(`${N}: Replace (a picture) by Enter: the picture lands and the focus stays on Replace`,
      pWas.act === 'replace' && read(`/^data:image\\/webp/.test(fe.model.sections[0].blocks[0].src || '')`) === true && pNow.inPanel && pNow.act === 'replace' && pNow.ring, JSON.stringify({ was: pWas, now: pNow }));
    shot('picture-replaced-focus');
    press('Escape');

    // Slice 3: a clip this tab never had, as after a reload.
    open();
    const dead = `blob:${BASE}/00000000-0000-4000-8000-00000000dead`;
    await lone({ id: 'pflost', type: 'video', video: { src: dead, name: 'synthetic clip.webm', length: '0:02', size: 120000 } });
    // The address is read once (video-lost.js probeClip); the block and the open Block Editor are drawn again when it fails.
    try { waitFor(S, `() => !!document.querySelector('#site-frame').contentDocument.querySelector('[data-block-id="pflost"] .fe-video-lost') && !!document.querySelector('#block-panel .bp-vid-lost')`, 5); } catch {}
    const onBlock = read(`(() => { ${RATIO} const el = document.querySelector('#site-frame').contentDocument.querySelector('[data-block-id="pflost"] .fe-video-lost');
      if (!el) return { shown: false, player: !!document.querySelector('#site-frame').contentDocument.querySelector('[data-block-id="pflost"] video') };
      const r = el.getBoundingClientRect(), box = el.closest('.fe-block').getBoundingClientRect();
      return { shown: !!el.getClientRects().length, words: el.textContent, ratio: ratio(getComputedStyle(el).color, bgOf(el)), inside: r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5,
        player: !!el.closest('.fe-block').querySelector('video') }; })()`);
    add(`${N}: a clip not kept after a reload: the block says so in words, 4.5:1, no black player`,
      onBlock.shown && onBlock.words === LOST && onBlock.ratio >= 4.5 && onBlock.inside && !onBlock.player, JSON.stringify(onBlock));
    const inPanel = read(`(() => { ${RATIO} const p = document.getElementById('block-panel'), el = p.querySelector('.bp-vid-lost'), add = p.querySelector('[data-video-act="add"]');
      return { words: el?.textContent || null, ratio: el ? ratio(getComputedStyle(el).color, bgOf(el)) : null, add: add?.getAttribute('aria-label') || null, preview: !!p.querySelector('.bp-vid video') }; })()`);
    add(`${N}: the Block Editor says the same words, 4.5:1, with Add a Video in place of the black preview`,
      inPanel.words === LOST && inPanel.ratio >= 4.5 && inPanel.add === 'Add a Video' && !inPanel.preview, JSON.stringify(inPanel));
    // Under prefers-color-scheme: dark the words keep their colours (the shell is light only, the canvas grey is the video's).
    const DARK = `(() => { ${RATIO} const a = document.querySelector('#site-frame').contentDocument.querySelector('[data-block-id="pflost"] .fe-video-lost'), p = document.querySelector('#block-panel .bp-vid-lost');
      return { block: a ? ratio(getComputedStyle(a).color, bgOf(a)) : null, panel: p ? ratio(getComputedStyle(p).color, bgOf(p)) : null }; })()`;
    const dark = JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-color-scheme', value: 'dark' }], js: DARK }));
    add(`${N}: under prefers-color-scheme: dark the words read at 4.5:1 on the block and in the Block Editor`,
      dark.block >= 4.5 && dark.panel >= 4.5 && dark.block === onBlock.ratio && dark.panel === inPanel.ratio, JSON.stringify({ dark, light: [onBlock.ratio, inPanel.ratio] }));
    const line = read(`(() => { const el = document.querySelector('.fail-line'); return el && !el.hidden && el.getClientRects().length ? { role: el.getAttribute('role'), words: el.querySelector('.fail-line-text').textContent } : null; })()`);
    add(`${N}: the failure line says it once, role=alert`, line?.role === 'alert' && line.words === LOST, JSON.stringify(line));
    shot('video-not-kept');
    press('Escape');

    // Slice 6: Open Layers Panel by Enter, then Escape.
    open();
    // The block selected and focused, Alt+Shift+E shows its section's buttons (chrome-keys.js), Tab goes round to Layers.
    read(`(async () => { const s = fe.model.sections[0], b = s.blocks.find((x) => !x.layout.mobile.hidden && !x.layout.desktop.hidden); fe.select(s.id, b.id); await new Promise((r) => setTimeout(r, 300));
      document.querySelector('#site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + b.id + '"]').focus(); return 1; })()`);
    press('Alt+Shift+e');
    await pause(250);
    let btn = null;
    for (let i = 0; i < 14 && !btn; i++) {
      btn = read(`document.activeElement?.dataset?.sc === 'layers' ? document.activeElement.getAttribute('aria-label') : null`);
      if (!btn) { press('Tab'); await pause(60); }
    }
    press('Enter');
    await pause(300);
    const lp = focus(), lpOpen = read(`!document.getElementById('layers-panel').hidden`);
    shot('layers-by-enter');
    press('Escape');
    await pause(200);
    const lpBack = focus(), lpShut = read(`document.getElementById('layers-panel').hidden`);
    add(`${N}: Open Layers Panel by Enter puts the focus on Filter blocks; Escape gives it back to the button`,
      btn === 'Open Layers Panel' && lpOpen && lp.inLayers && lp.label === 'Filter blocks' && lp.ring && lpShut && lpBack.label === 'Open Layers Panel', JSON.stringify({ btn, lp, lpOpen, lpBack, lpShut }));

    // Slice 11, by keys: the block focused in the canvas, Shift+F10, H, H, Enter.
    open();
    const bid = read(`(async () => { const s = fe.model.sections[0], b = s.blocks.find((x) => !x.layout.mobile.hidden && !x.layout.desktop.hidden); fe.select(s.id, b.id); await new Promise((r) => setTimeout(r, 300));
      const el = document.querySelector('#site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + b.id + '"]'); el.focus(); return b.id; })()`);
    press('Shift+F10');
    await pause(250);
    press('h');
    press('h');
    await pause(100);
    const row = read(`document.activeElement?.dataset?.cm || null`);
    press('Enter');
    await pause(400);
    const kSaid = read(`(() => { const n = document.querySelector('.props-note'); return n && n.getClientRects().length ? n.textContent : null; })()`), kFocus = focus();
    const kHid = read(`!!fe.model.sections[0].blocks.find((b) => b.id === '${bid}')?.layout.mobile.hidden`);
    add(`${N}: Hide on mobile from the block menu by keys says "Hidden on mobile" and the focus goes to a block`,
      row === 'hide-mobile' && kHid && kSaid === 'Hidden on mobile' && kFocus.in === 'frame' && !!kFocus.block && (w < 768 || kFocus.block === bid), JSON.stringify({ row, kHid, kSaid, kFocus }));
    shot('hide-mobile-keys');

    // Slice 11, by pointer: a right press on the block, then a press on Hide on mobile.
    open();
    const at = read(`(async () => { const s = fe.model.sections[0], b = s.blocks.find((x) => !x.layout.mobile.hidden && !x.layout.desktop.hidden); fe.select(s.id, b.id); await new Promise((r) => setTimeout(r, 300));
      const f = document.getElementById('site-frame'), el = f.contentDocument.querySelector('.fe-block[data-block-id="' + b.id + '"]'); el.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 200));
      const q = el.getBoundingClientRect(), o = f.getBoundingClientRect(); // a point of the block that the frame itself gets (the section's buttons sit over its top corner)
      for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.75], [0.75, 0.5], [0.25, 0.75]]) { const x = Math.round(o.left + q.left + q.width * fx), y = Math.round(o.top + q.top + q.height * fy);
        if (document.elementFromPoint(x, y) === f && f.contentDocument.elementFromPoint(x - o.left, y - o.top)?.closest('.fe-block') === el) return { bid: b.id, x, y }; }
      return { bid: b.id, x: Math.round(o.left + q.left + q.width / 2), y: Math.round(o.top + q.top + q.height / 2) }; })()`);
    mouse(S, 'move', at.x, at.y); mouse(S, 'down', at.x, at.y, { button: 'right' }); mouse(S, 'up', at.x, at.y, { button: 'right' });
    await pause(300);
    const menuOpen = read(`(() => { const m = document.getElementById('context-menu'); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), hit = f.contentDocument.elementFromPoint(${at.x} - o.left, ${at.y} - o.top);
      return { open: !m.hidden, hit: hit?.closest?.('.fe-block')?.dataset.blockId || hit?.className || null, top: document.elementFromPoint(${at.x}, ${at.y})?.id || document.elementFromPoint(${at.x}, ${at.y})?.className || null }; })()`);
    const item = read(`(() => { const b = document.querySelector('#context-menu [data-cm="hide-mobile"], [data-cm="hide-mobile"]'); if (!b || !b.getClientRects().length) return null; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    if (item) { mouse(S, 'move', item.x, item.y); mouse(S, 'down', item.x, item.y); mouse(S, 'up', item.x, item.y); }
    await pause(400);
    const pSaid = read(`(() => { const n = document.querySelector('.props-note'); return n && n.getClientRects().length ? n.textContent : null; })()`), pFocus = focus();
    const pHid = read(`!!fe.model.sections[0].blocks.find((b) => b.id === '${at.bid}')?.layout.mobile.hidden`);
    add(`${N}: Hide on mobile from the block menu by pointer says "Hidden on mobile" and the focus goes to a block`,
      !!item && pHid && pSaid === 'Hidden on mobile' && pFocus.in === 'frame' && !!pFocus.block && (w < 768 || pFocus.block === at.bid), JSON.stringify({ at, menuOpen, item, pHid, pSaid, pFocus }));
    shot('hide-mobile-pointer');
  }
  // Scout 12 (main f5c043e9, slice 5; ours): under 768 px the section's card, and Open Layers Panel with it, hides while
  // Layers is open, so Layers opened by a tap or a click left the focus on <body>. A real tap at 390 and 320, and a real
  // click at 720 by 450 (1440 at 200 % zoom), open Layers with the focus in Filter blocks, as Enter does.
  for (const [w, h, how] of [[390, 844, 'tap'], [320, 640, 'tap'], [720, 450, 'click']]) {
    viewport(S, w, h);
    cleanStart(S, BASE);
    open();
    const at = read(`(async () => { const f = document.getElementById('site-frame'), W = f.contentWindow, sec = f.contentDocument.querySelectorAll('section.page-section')[1];
      W.scrollTo(0, W.scrollY + sec.getBoundingClientRect().top - 40); await new Promise((r) => setTimeout(r, 250));
      const fr = f.getBoundingClientRect(), q = sec.getBoundingClientRect(); return [fr.left + q.left + q.width * 0.3, fr.top + q.top + Math.min(q.height - 20, 160)]; })()`);
    mouse(S, 'move', at[0] - 6, at[1] - 6); mouse(S, 'move', at[0], at[1]); await pause(400);
    const btn = read(`(() => { const b = document.querySelector('#section-chrome [data-sc="layers"]'); if (!b || !b.getClientRects().length) return null;
      const q = b.getBoundingClientRect(), x = Math.round(q.left + q.width / 2), y = Math.round(q.top + q.height / 2), hit = document.elementFromPoint(x, y);
      return { x, y, hit: !!hit && b.contains(hit) }; })()`);
    if (btn && how === 'tap') cdp(S, { op: 'touch', from: [btn.x, btn.y], to: [btn.x, btn.y], steps: 0, holdMs: 40 });
    if (btn && how === 'click') { mouse(S, 'move', btn.x, btn.y); mouse(S, 'down', btn.x, btn.y, { buttons: 1, button: 'left' }); mouse(S, 'up', btn.x, btn.y, { button: 'left' }); }
    await pause(400);
    const lp = focus(), lpOpen = read(`!document.getElementById('layers-panel').hidden`);
    capture(`layers-by-${how}-${w}x${h}`);
    add(`scout12 Layers ${w} by ${h}: Open Layers Panel by a real ${how} opens Layers with the focus in Filter blocks`,
      !!btn && btn.hit && lpOpen && lp.in === 'editor' && lp.inLayers && lp.label === 'Filter blocks', JSON.stringify({ btn, lpOpen, lp }));
    press('Escape');
    await pause(200);
  }
  // Scout 10: walking the rows of a long section can scroll the selected block out of view while Layers stays open.
  for (const [w, h] of [[1440, 900], [390, 844], [320, 640]]) {
    viewport(S, w, h);
    cleanStart(S, BASE);
    open();
    const sid = read(`(() => {
      const sid = fe.addSection();
      for (let i = 0; i < 40; i++) fe.addBlock(sid, i % 3 ? 'Text' : 'Image', true);
      fe.select(sid, fe.model.sections.find((s) => s.id === sid).blocks[0].id);
      return sid;
    })()`);
    await pause(500);
    read(`document.querySelector('#section-chrome [data-sc="layers"]')?.focus({ preventScroll: true })`);
    press('Enter');
    await pause(250);
    const filter = focus();
    browser(S, 'fill', '.lp-filter', 'no-such-layer-2048');
    const empty = read(`!!document.querySelector('#layers-panel .lp-none:not([hidden])')?.getClientRects().length`);
    capture(`layers-no-matches-${w}`);
    press('Escape');
    const cleared = read(`(() => {
      const p = document.getElementById('layers-panel'), a = document.activeElement;
      return !p.hidden && a.matches('.lp-filter') && a.value === '';
    })()`);
    press('Tab');
    press('End');
    await pause(180);
    const row = read(`document.activeElement.matches('#layers-panel li[data-layer]') ? document.activeElement.dataset.layer : null`);
    capture(`layers-row-before-escape-${w}`);
    press('Escape');
    await pause(180);
    const back = read(`(() => {
      const a = document.activeElement, c = a.closest('#section-chrome');
      return { focus: a.dataset.sc || a.tagName, sid: c?.dataset.key.split('|')[0], expanded: a.getAttribute('aria-expanded'),
        visible: a.matches(':focus-visible'), shut: document.getElementById('layers-panel').hidden };
    })()`);
    add(`scout10 Layers ${w}: Escape clears the filter first and Escape on a row returns focus to the Layers opener`,
      filter.label === 'Filter blocks' && empty && cleared && !!row && back.focus === 'layers' && back.sid === sid && back.expanded === 'false' && back.visible && back.shut,
      JSON.stringify({ sid, filter, empty, cleared, row, back }));
    capture(`layers-row-after-escape-${w}`);
  }

};
