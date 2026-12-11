// Scout 6 (2026-12-11, main 9862696f) found keyboard faults on the canvas. Each row below failed on main before the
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
//            And Enter in a field never sends the form while editing (train 4): read after the send time a send would take
//            (FORM_SENDING_MS), the fields are still there, with no Thank you!, no sending mark and the page unchanged.
// Slice 9 (no ring on a made page's name) has no row: with the page focused, as these checks drive it (cdp-run.mjs brings
// the page to the front), main already draws the ring, by keys, by pointer and on scout 6's own path; new-page-focus.mjs
// keeps it. Scout 6's harness does not bring the page to the front, the likely reason it read :focus-visible as false.
import { BASE } from '../../lib/base.mjs';
import { FORM_SENDING_MS } from '../../../app/src/form-fields.js';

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
    let tabbed = null, enter = null, kept = null, unsent = null;
    if (form) {
      evalJs(S, focusBlock(s1.sid, form.id, false)); await key('Tab');
      tabbed = read();
      evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, f = d.querySelector('.fe-block[data-block-id="' + ${J(form.id)} + '"] form');
        d.__invalid = 0; if (!d.__countsInvalid) { d.__countsInvalid = true; d.addEventListener('invalid', () => { d.__invalid++; }, true); }
        f.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio])')?.focus(); return 1; })()`);
      const SHOWN = `const shown = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', seen = (f) => f ? [...f.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(shown).length : 0;`;
      const before = evalJs(S, `(() => { ${SHOWN} const d = document.getElementById('site-frame').contentDocument; window.__keysModel = JSON.stringify(fe.model);
        return seen(d.querySelector('.fe-block[data-block-id="' + ${J(form.id)} + '"] form')); })()`);
      await key('Enter', 300);
      enter = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, f = d.querySelector('.fe-block[data-block-id="' + ${J(form.id)} + '"] form');
        return JSON.stringify({ invalid: d.__invalid, noValidate: !!f?.noValidate, field: d.activeElement?.tagName, search: location.search }); })()`);
      // A send shows its Thank you! FORM_SENDING_MS after the submit (form-fields.js formSubmitJs); read well after that.
      await pause(FORM_SENDING_MS + 600);
      unsent = evalJs(S, `(() => { ${SHOWN} const d = document.getElementById('site-frame').contentDocument, f = d.querySelector('.fe-block[data-block-id="' + ${J(form.id)} + '"] form'), w = f?.parentNode;
        return JSON.stringify({ form: !!f, fields: seen(f), submitted: !!w?.classList.contains('is-submitted'), thanks: shown(w?.querySelector('.form-submission-text')),
          sending: !!f?.querySelector('.form-submit.is-sending'), field: d.activeElement?.tagName, same: JSON.stringify(fe.model) === window.__keysModel }); })()`);
      unsent = { ...unsent, before };
      // Preview gives the fields their Tab back and drops the editor's noValidate (Preview runs the published page's own
      // form lines, form-errors.js, which may set it again for itself).
      await preview(true);
      kept = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, f = d.querySelector('.fe-block[data-block-id="' + ${J(form.id)} + '"] form') || d.querySelector('form.fe-form'), l = f ? [...f.querySelectorAll('input:not([type=hidden]), select, textarea')] : [];
        return JSON.stringify({ preview: document.body.classList.contains('is-preview'), marked: d.querySelectorAll('[data-fe-keyless]').length, n: l.length, tabbable: l.filter((e) => e.tabIndex === 0).length }); })()`);
      // Preview still sends as the published page does: an empty required field holds the send (the browser's checks, or
      // the page's own lines, form-errors.js); with every field filled, Enter in a field sends it and the Thank you! shows.
      const PV = `const d = document.getElementById('site-frame').contentDocument, f = d.querySelector('.fe-block[data-block-id="' + ${J(form.id)} + '"] form') || d.querySelector('form.fe-form'), w = f?.parentNode, first = () => f?.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio])');`;
      const sentNow = `JSON.stringify({ preview: document.body.classList.contains('is-preview'), sent: !!w?.classList.contains('is-submitted'), invalid: d.__invalid, lines: f ? f.querySelectorAll('.form-error').length : 0 })`;
      evalJs(S, `(() => { ${PV} d.__invalid = 0; first()?.focus(); return 1; })()`);
      await key('Enter', FORM_SENDING_MS + 600);
      const held = evalJs(S, `(() => { ${PV} return ${sentNow}; })()`);
      evalJs(S, `(() => { ${PV} for (const c of f ? f.querySelectorAll('input:not([type=hidden]), textarea, select') : []) {
          if (c.type === 'checkbox' || c.type === 'radio') { if (c.required) c.checked = true; continue; }
          if (c.tagName === 'SELECT') { if (!c.value && c.options.length > 1) c.selectedIndex = 1; } else c.value = c.type === 'email' ? 'ada@example.com' : 'Ada';
          c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true })); }
        first()?.focus(); return 1; })()`);
      await key('Enter', FORM_SENDING_MS + 600);
      const sent = evalJs(S, `(() => { ${PV} return ${sentNow}; })()`);
      kept = { ...kept, held, sent };
      await preview(false);
    }
    add(`${N}: slice 8, in Preview a canvas form still sends as published: an empty required field holds it, filled, Enter in a field sends it`,
      !!kept && kept.held?.preview && !kept.held.sent && (kept.held.invalid > 0 || kept.held.lines > 0) && kept.sent?.preview && kept.sent.sent, J({ held: kept?.held, sent: kept?.sent }));
    add(`${N}: slice 8, Tab from a focused Form block goes past its fields, not into them`, !!form && form.fields > 0 && !tabbed.inForm, J({ form, tabbed }));
    add(`${N}: slice 8, Enter in a canvas form's field never sends it while editing: after the send time the fields are still there, no Thank you!, no sending mark, the page unchanged`,
      !!unsent && unsent.form && unsent.before > 0 && unsent.fields === unsent.before && !unsent.submitted && !unsent.thanks && !unsent.sending && unsent.field === 'INPUT' && unsent.same, J({ unsent }));
    add(`${N}: slice 8, Enter in a canvas form's field raises no 'invalid' (no browser bubble); in Preview its fields take Tab again`,
      !!enter && enter.invalid === 0 && enter.noValidate && enter.field === 'INPUT' && kept.preview && kept.marked === 0 && kept.n > 0 && kept.tabbable === kept.n, J({ enter, kept }));

    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  }
  viewport(S, 1600, 1000);
};
