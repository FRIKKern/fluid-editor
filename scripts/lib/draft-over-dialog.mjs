// Scout 8's slice 16 (section-check; ours, not read on the oracle): a page reopened with an unsaved draft shows the offer
// (Restore / Discard). At 390 the offer sits in the page's flow above the canvas, and it lay over Add a Section, opened by
// keys, hiding its search and the top of its list. At 1440 by 900 and 390 by 844: with the offer up, Add a Section opened by
// keys has its search, its Close, the focused control and every other control on top, nothing of the offer over them; the offer stays, under the
// dialog; Escape closes the dialog, and the offer's buttons are on top again.
// Usage: rows = await draftOverDialog({ S, evalJs, goto, viewport, pause, browser, waitFor, BASE }), each { name, ok, detail }.

const page = 'draft-over-dialog';
const key = `fluid-editor:model:v2:${page}`;
const OPENER = '#section-chrome [data-sc="add-section-below"]';

// For each control: whether its middle and four points 3 px in from its corners hit it, and the first thing over it.
const READ = `(() => {
  const P = document.getElementById('add-section-panel'), bar = document.querySelector('.draft-bar'), a = document.activeElement;
  const top = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return 'not drawn';
    const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 3, r.top + 3], [r.right - 3, r.top + 3], [r.left + 3, r.bottom - 3], [r.right - 3, r.bottom - 3]];
    const over = pts.map(([x, y]) => document.elementFromPoint(x, y)).find((h) => !e.contains(h));
    return over ? (over.closest('.draft-bar') ? 'the offer' : (over.className && String(over.className)) || over.tagName) : 'on top'; };
  const b = bar?.getBoundingClientRect();
  return JSON.stringify({ open: !P.hidden, width: innerWidth, bar: b ? [b.left, b.top, b.width, b.height].map(Math.round) : null,
    search: top(P.querySelector('.as-find')), close: top(P.querySelector('[data-as="close"], .as-close')),
    // Every control of the dialog inside the window: the list's first rows (Add Blank, Saved) lay under the offer too.
    controls: [...P.querySelectorAll('button, input, a[href], [tabindex="0"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; }).length,
    covered: [...P.querySelectorAll('button, input, a[href], [tabindex="0"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.top >= 0 && r.bottom <= innerHeight && top(e) === 'the offer'; }).map((e) => e.getAttribute('aria-label') || e.textContent.trim().slice(0, 30) || e.className),
    focus: P.contains(a) ? { el: a.className || a.tagName, top: top(a) } : null,
    restore: P.hidden ? top(bar?.querySelector('button')) : null, discard: P.hidden ? top(bar?.querySelector('button:last-of-type')) : null });
})()`;

export default async function draftOverDialog({ S, evalJs, goto, viewport, pause, browser, waitFor, BASE }) {
  const rows = [];
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `draft over Add a Section ${w}`;
    viewport(S, w, h);
    goto(S, `${BASE}/index.html?replay`); await pause(800);
    // A saved page and a newer draft of it, as a reopen after a crash finds them.
    evalJs(S, `(() => { localStorage.clear();
      const layout = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
      const shape = { id: 'b1', type: 'shape', fill: '#ddd', layout: { desktop: layout([1, 8, 3, 20]), mobile: layout([1, 2, 3, 10]) } };
      const model = { version: 1, title: 'Draft over dialog', header: null, sections: [{ id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks: [shape] }] };
      localStorage.setItem('${key}', JSON.stringify(model)); shape.fill = '#acf'; localStorage.setItem('${key}:draft', JSON.stringify({ model })); return 1; })()`);
    goto(S, `${BASE}/index.html?replay&page=${page}`);
    waitFor(S, '() => !!window.fe && !!document.querySelector(".draft-bar") && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    // Add Section from the keyboard: the section's controls by Alt+Shift+E (chrome-keys.js), its Add Section by Enter.
    evalJs(S, `(() => { const f = document.querySelector('#site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block').focus(); return 1; })()`);
    browser(S, 'press', 'Alt+Shift+e');
    waitFor(S, `() => !!document.querySelector('${OPENER}')?.offsetWidth`);
    evalJs(S, `(() => { document.querySelector('${OPENER}').focus(); return 1; })()`);
    browser(S, 'press', 'Enter');
    waitFor(S, `() => !document.getElementById('add-section-panel').hidden`); await pause(400);
    const open = evalJs(S, READ);
    rows.push({ name: `${N}: the offer is still up, and nothing of it lies over the dialog's search, its Close, the focused control or any other control`,
      ok: open.open && !!open.bar && open.search === 'on top' && open.close === 'on top' && open.focus?.top === 'on top' && open.controls > 3 && !open.covered.length, detail: open });
    browser(S, 'press', 'Escape'); await pause(400);
    const closed = evalJs(S, READ);
    rows.push({ name: `${N}: Escape closes the dialog, and the offer's Restore and Discard are on top again`,
      ok: !closed.open && !!closed.bar && closed.restore === 'on top' && closed.discard === 'on top', detail: closed });
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  }
  viewport(S, 1600, 1000);
  return rows;
}
