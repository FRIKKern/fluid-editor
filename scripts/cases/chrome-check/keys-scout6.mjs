// Scout 6 (2026-12-11, main 9862696f) found five keyboard faults on the canvas. Each row below failed on main before the
// fix; ours, not read on the oracle. Real key presses at 1440 by 900 and at 390 by 844, where the editor opens in
// Mobile View (view-fit.js).
//   slice 2  Escape in the Block Editor, opened by keys (Enter on a Button block, Alt+F10, Edit, Enter), closes it with the
//            focus back on the block, not on <body> (editor.js onKey, Escape).
//   slice 3  the site header's links take no Tab while editing: the first Tab stop in the canvas is a block. Preview gives
//            them their Tab back (editor.js canvasKeys).
//   slice 4  Tab and Shift+Tab on a selected block leave its section at its ends (block-tab.js tabStep): Shift+Tab on the
//            page's first block reaches the top bar, Tab on a section's last block selects the next section's first.
//   slice 8  a Form block's fields take no Tab and canvas forms are noValidate: Tab from the focused Form goes past its
//            fields, Enter in a field raises no 'invalid' (the browser's "Please fill out this field."). In Preview the
//            fields take Tab again; the published page keeps its own lines (form-errors.js), which never run in the editor.
//   slice 9  a page made from New Page opens with the focus on its name and the ring drawn there, also where
//            :focus-visible does not match after the reload, as scout 6 measured after a reopen with a change left unsaved
//            (editor.js, .page-name.is-made-focus).
import { BASE } from '../../lib/base.mjs';

const J = JSON.stringify;
// Where the focus is: the shell's top bar, Block Editor or toolbar, or the canvas (its block, or what is inside it).
const FOCUS = `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, a = document.activeElement, e = d.activeElement, inFrame = a === f;
  return JSON.stringify({ where: !a || a === document.body ? 'body' : inFrame ? 'canvas' : a.closest('#top-bar') ? 'top-bar' : a.closest('#block-panel') ? 'panel' : a.closest('#block-toolbar') ? 'toolbar' : a.id || a.tagName,
    block: inFrame && e?.matches?.('.fe-block') ? e.dataset.blockId : null, inHeader: inFrame && !!e?.closest?.('#header'), inForm: inFrame && !!e?.closest?.('.fe-block form'),
    label: (inFrame ? e : a)?.getAttribute?.('aria-label') || '', sel: fe.sel?.bid ?? null, sid: fe.sel?.sid ?? null, panel: !document.getElementById('block-panel').hidden, view: fe.bp }); })()`;
// The sections shown in the view, each with its blocks in reading order (block-tab.js layoutOrder).
const ORDER = `(() => { const d = document.getElementById('site-frame').contentDocument, view = fe.bp;
  return JSON.stringify(fe.model.sections.filter((s) => d.querySelector('section[data-section-id="' + s.id + '"]')?.getClientRects().length)
    .map((s) => ({ sid: s.id, ids: s.blocks.map((b, k) => ({ id: b.id, type: b.type, l: b.layout?.[view], k })).filter((x) => x.l?.area && !x.l.hidden)
      .sort((p, q) => p.l.area[0] - q.l.area[0] || p.l.area[1] - q.l.area[1] || p.k - q.k).map((x) => ({ id: x.id, type: x.type })) })).filter((s) => s.ids.length)); })()`;
// The block focused (and selected, unless pick is false), as a press or Tab and Enter would leave it.
const focusBlock = (sid, bid, pick = true) => `(async () => { const f = document.getElementById('site-frame'), el = f.contentDocument.querySelector('.fe-block[data-block-id="' + ${J(bid)} + '"]');
  if (!el) return 0; fe.select(${pick ? `${J(sid)}, ${J(bid)}` : 'null'}); await new Promise((r) => setTimeout(r, 200)); f.focus(); el.focus(); await new Promise((r) => setTimeout(r, 120)); return 1; })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = () => evalJs(S, FOCUS);
  const act = (...a) => { try { browser(S, ...a); } catch {} }; // a missing control is a red row, not a stopped check
  const key = async (k, ms = 150) => { act('press', k); await pause(ms); };
  const open = async (w, h, q = '') => { viewport(S, w, h); goto(S, `${BASE}/index.html${q}`); waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame")?.contentDocument?.querySelector(".fe-block"))()', 20); await pause(800); };
  // Preview by its button; where the bar keeps it out of sight (topbar-fit.js), by the button's own click.
  const isPreview = () => evalJs(S, `(() => document.body.classList.contains('is-preview'))()`);
  const preview = async (on) => { if (isPreview() !== on) act('click', '#preview'); await pause(500); if (isPreview() !== on) { evalJs(S, `(() => { document.getElementById('preview').click(); return 1; })()`); await pause(500); } };

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `keys scout 6 ${w}`;
    cleanStart(S, BASE); await open(w, h);
    const order = evalJs(S, ORDER);

    // Slice 3: from the start of the page, Tab until the focus enters the canvas; the first stop there is a block.
    evalJs(S, `(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); return 1; })()`);
    let first = read();
    for (let i = 0; i < 40 && first.where !== 'canvas'; i++) { await key('Tab', 60); first = read(); }
    await preview(true);
    const header = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, l = [...d.querySelectorAll('#header a[href], #header button')];
      return JSON.stringify({ preview: document.body.classList.contains('is-preview'), n: l.length, tabbable: l.filter((e) => e.tabIndex === 0).length }); })()`);
    await preview(false);
    add(`${N}: slice 3, Tab from the top of the page enters the canvas on a block, not on the site header's links; in Preview the header's links are Tab stops again`,
      first.where === 'canvas' && !!first.block && !first.inHeader && header.preview && header.n > 0 && header.tabbable === header.n, J({ first, header }));

    // Slice 4: Shift+Tab on the page's first block reaches the top bar; Tab on the first section's last block selects the next section's first.
    const [s1, s2] = order;
    evalJs(S, focusBlock(s1.sid, s1.ids[0].id)); await key('Shift+Tab');
    const back = read();
    evalJs(S, focusBlock(s1.sid, s1.ids.at(-1).id)); await key('Tab');
    const fwd = read();
    evalJs(S, `(() => { fe.select(null); return 1; })()`);
    add(`${N}: slice 4, Shift+Tab on the page's first selected block leaves the canvas for the top bar`, back.where === 'top-bar', J({ from: s1.ids[0].id, back }));
    add(`${N}: slice 4, Tab on a section's last selected block selects and focuses the next section's first block`,
      !!s2 && fwd.where === 'canvas' && fwd.sid === s2.sid && fwd.sel === s2.ids[0].id && fwd.block === s2.ids[0].id, J({ from: s1.ids.at(-1).id, to: s2?.ids[0], fwd }));

    // Slice 2: the Block Editor opened by keys on a Button block; Escape gives the focus back to the block.
    const btn = order.flatMap((s) => s.ids.map((b) => ({ sid: s.sid, ...b }))).find((b) => b.type === 'button');
    let esc = null, edit = null;
    if (btn) {
      evalJs(S, focusBlock(btn.sid, btn.id, false)); await key('Enter', 250); await key('Alt+F10', 250);
      edit = read();
      for (let i = 0; i < 16 && !(edit.where === 'toolbar' && edit.label === 'Edit'); i++) { await key('ArrowRight', 80); edit = read(); }
      await key('Enter', 600);
      edit = { ...edit, opened: read().panel };
      await key('Escape', 400);
      esc = read();
    }
    add(`${N}: slice 2, Escape in the Block Editor opened by keys closes it with the focus back on its block, not on <body>`,
      !!btn && edit.opened && !esc.panel && esc.where === 'canvas' && esc.block === btn.id, J({ btn, edit, esc }));

    // Slice 8: a Form added to the first section. Tab from the focused Form goes past its fields; Enter in a field raises no 'invalid'.
    evalJs(S, `(() => { fe.addBlock(${J(s1.sid)}, 'Form'); return 1; })()`); await pause(600);
    const form = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, b = [...d.querySelectorAll('.fe-block')].find((e) => e.querySelector('form'));
      return JSON.stringify(b ? { id: b.dataset.blockId, fields: b.querySelectorAll('input, select, textarea').length } : null); })()`);
    let tabbed = null, enter = null, kept = null;
    if (form) {
      evalJs(S, focusBlock(s1.sid, form.id, false)); await key('Tab');
      tabbed = read();
      evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, f = d.querySelector('.fe-block[data-block-id="' + ${J(form.id)} + '"] form');
        d.__invalid = 0; if (!d.__countsInvalid) { d.__countsInvalid = true; d.addEventListener('invalid', () => { d.__invalid++; }, true); }
        f.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio])')?.focus(); return 1; })()`);
      await key('Enter', 300);
      enter = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, f = d.querySelector('.fe-block[data-block-id="' + ${J(form.id)} + '"] form');
        return JSON.stringify({ invalid: d.__invalid, noValidate: !!f?.noValidate, field: d.activeElement?.tagName, search: location.search }); })()`);
      // Preview gives the fields their Tab back and drops the editor's noValidate (Preview runs the published page's own
      // form lines, form-errors.js, which may set it again for itself).
      await preview(true);
      kept = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, f = d.querySelector('.fe-block[data-block-id="' + ${J(form.id)} + '"] form') || d.querySelector('form.fe-form'), l = f ? [...f.querySelectorAll('input:not([type=hidden]), select, textarea')] : [];
        return JSON.stringify({ preview: document.body.classList.contains('is-preview'), marked: d.querySelectorAll('[data-fe-keyless]').length, n: l.length, tabbable: l.filter((e) => e.tabIndex === 0).length }); })()`);
      await preview(false);
    }
    add(`${N}: slice 8, Tab from a focused Form block goes past its fields, not into them`, !!form && form.fields > 0 && !tabbed.inForm, J({ form, tabbed }));
    add(`${N}: slice 8, Enter in a canvas form's field raises no 'invalid' (no browser bubble); in Preview its fields take Tab again`,
      !!enter && enter.invalid === 0 && enter.noValidate && enter.field === 'INPUT' && kept.preview && kept.marked === 0 && kept.n > 0 && kept.tabbable === kept.n, J({ enter, kept }));

    // Slice 9, as scout 6 walked it: a block removed and left unsaved, the editor opened again (the browser's leave-page
    // question accepted), then New Page by keys: the Pages button, Enter, ArrowDown to New Page, Enter, Blank, a name, Enter.
    const name = `Ring ${w}`, slug = `ring-${w}`;
    cleanStart(S, BASE); await open(w, h);
    { const o = evalJs(S, ORDER); evalJs(S, focusBlock(o[0].sid, o[0].ids[0].id, false)); }
    await key('Enter', 300); await key('Delete', 600);
    goto(S, `${BASE}/index.html`); try { waitFor(S, '(() => !!window.fe)()', 20); } catch {} await pause(1000);
    evalJs(S, `(() => { document.getElementById('pages-toggle').focus(); return 1; })()`); await key('Enter', 300);
    for (let i = 0; i < 14 && evalJs(S, `(() => String(document.activeElement?.hasAttribute?.('data-new')))()`) !== true; i++) await key('ArrowDown', 80);
    await key('Enter', 300);
    for (let i = 0; i < 8 && evalJs(S, `(() => document.activeElement?.dataset?.starter || '')()`) !== 'blank'; i++) await key('ArrowDown', 80);
    await key('Enter', 300);
    act('fill', '#page-list .pl-name', name); await pause(150);
    await key('Enter', 1500);
    try { waitFor(S, `(() => !!window.fe && location.search === '?page=${slug}')()`, 20); } catch {}
    await pause(3000);
    const made = evalJs(S, `(() => { const t = document.getElementById('pages-toggle'), a = t && getComputedStyle(t, '::after');
      return JSON.stringify({ search: location.search, focused: document.activeElement === t, focusVisible: !!t?.matches(':focus-visible'), ring: !!a && a.content !== 'none' && a.borderTopStyle === 'solid' && parseFloat(a.borderTopWidth) >= 2 }); })()`);
    add(`${N}: slice 9, a page made from New Page by keys, after a reopen with a change left unsaved, opens with the focus on its name and the ring drawn`,
      made.search === `?page=${slug}` && made.focused && made.ring, J(made));
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  }
  viewport(S, 1600, 1000);
};
