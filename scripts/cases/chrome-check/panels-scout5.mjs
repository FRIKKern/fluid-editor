// Scout 5 on main 83a2765e (slices 6, 7, 8) and #2094's shots at 390 (ours, not read on the oracle):
// - every placeholder the editor's own panels draw reads at 4.5:1 or more against the first painted ground behind its field
//   (WCAG 1.4.3): read at load, with Site Styles open (Search styles), with Add Section open (its search) and with the Undo
//   history open (Filter), at 1440 and 390. The oracle's greys (#888 in the Code panel, rgb(148, 148, 148) in the Newsletter
//   panel, #c4c4c4 in a dialog field) are under it; ours is --muted, an intended difference;
// - at 390 the phone width chip names the width the canvas is drawn at, not the kept 428;
// - at 1440 the Desktop width chip reads 'Fit to window', 24 px tall (WCAG 2.5.8), not a bare 'Fit' 20 px tall;
// - the Undo history, opened with a block selected (its This block switch beside the Filter box), keeps its right edge
//   16 px or more inside the window at 390, and at 1440 stays under the Undo button's left, as before.
import { BASE } from '../../lib/base.mjs';
import { placeholderRatio, PLACEHOLDER_MIN } from '../../lib/placeholder-contrast.mjs';

// Each placeholder in the editor (not the canvas): its name, its colour, and the first painted ground going up from its field.
const PLACEHOLDERS = `(() => {
  const clear = (c) => !c || c === 'transparent' || /^rgba\\(.*,\\s*0\\)$/.test(c);
  const ground = (e) => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; if (!clear(c)) return c; } return 'rgb(255, 255, 255)'; };
  return JSON.stringify([...document.querySelectorAll('input[placeholder], textarea[placeholder]')].filter((e) => e.placeholder.trim())
    .map((e) => ({ name: e.getAttribute('aria-label') || e.placeholder, cls: e.className, ph: getComputedStyle(e, '::placeholder').color, ground: ground(e) })));
})()`;
const contrast = (r) => placeholderRatio(r.ph, r.ground);

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = (js) => evalJs(S, js);
  const fresh = async (w, h) => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    read(`(() => { sessionStorage.removeItem('fluid-editor:phone-width:v1'); sessionStorage.removeItem('fluid-editor:desk-width:v1'); return 1; })()`);
    await pause(600);
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  const seen = new Map(); // by width: every placeholder read, keyed by class and name
  const take = (w) => { for (const r of read(PLACEHOLDERS)) seen.get(w).set(`${r.cls}|${r.name}`, r); };

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    seen.set(w, new Map());
    await fresh(w, h);
    take(w);
    // Site Styles: Search styles.
    browser(S, 'click', '#site-styles-toggle'); await pause(600);
    take(w);
    await fresh(w, h);
    // Add Section: its search. Opened from the section's controls by keys (chrome-keys.js), as addsec-narrow.mjs does.
    read(`(() => { const f = document.querySelector('#site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block').focus(); return 1; })()`);
    browser(S, 'press', 'Alt+Shift+e');
    waitFor(S, `(() => !!document.querySelector('#section-chrome [data-sc="add-section-below"]')?.offsetWidth)()`, 10);
    read(`document.querySelector('#section-chrome [data-sc="add-section-below"]').focus()`);
    browser(S, 'press', 'Enter');
    waitFor(S, `(() => !document.querySelector('#add-section-panel').hidden)()`, 10);
    take(w);
    await fresh(w, h);

    // Steps to undo, with a text block selected (so the history has its This block switch), then the history by a right press.
    read(`(async () => { const s = fe.model.sections.find((x) => x.blocks.some((b) => b.type === 'text')), b = s.blocks.find((x) => x.type === 'text');
      fe.normalize(s.id); fe.select(s.id, b.id); await new Promise((r) => setTimeout(r, 200));
      const key = (o) => { document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...o })); return new Promise((r) => setTimeout(r, 200)); };
      await key({ key: 'ArrowDown', code: 'ArrowDown' }); await key({ key: 'ArrowDown', code: 'ArrowDown' }); fe.select(s.id, b.id); await new Promise((r) => setTimeout(r, 200)); return 1; })()`);
    read(`(() => { document.getElementById('undo').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return 1; })()`); await pause(300);
    const menu = read(`(() => { const m = document.getElementById('undo-history'), u = document.getElementById('undo').getBoundingClientRect();
      if (!m || m.hidden) return JSON.stringify({ open: false, depth: fe.undoDepth });
      const q = m.getBoundingClientRect(), sw = m.querySelector('[data-this-block]'), s = sw && sw.getBoundingClientRect();
      return JSON.stringify({ open: true, view: document.documentElement.clientWidth, left: Math.round(q.left), right: Math.round(q.right), undoLeft: Math.round(u.left),
        sw: s ? Math.round(s.right) : null, swHit: !!s && sw.contains(document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2)) }); })()`);
    take(w);
    read(`(() => { document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); return 1; })()`); await pause(200);
    if (w < 768) {
      add('undo history at 390: its right edge and its This block switch are 16 px or more inside the window',
        menu.open && menu.sw != null && menu.right <= menu.view - 16 && menu.sw <= menu.view - 16 && menu.left >= 16 && menu.swHit, JSON.stringify(menu));
    } else {
      add('undo history at 1440: under the Undo button\'s left, as before', menu.open && menu.left === menu.undoLeft && menu.right <= menu.view - 16, JSON.stringify(menu));
    }

    const all = [...seen.get(w).values()], low = all.filter((r) => contrast(r) < PLACEHOLDER_MIN);
    const need = ['ss-find-q', 'as-find', 'Filter steps'], missing = need.filter((n) => !all.some((r) => r.cls.split(' ').includes(n) || r.name === n));
    add(`panel placeholders, ${w} wide: each reads 4.5:1 or more against its field (WCAG 1.4.3), Search styles, Add Section and the Undo Filter among them`,
      all.length >= 3 && !missing.length && !low.length,
      `${all.length} read, lowest ${all.length ? Math.min(...all.map(contrast)).toFixed(2) : '-'}; missing: ${missing.join(', ') || 'none'}; under 4.5: ${low.slice(0, 8).map((r) => `${r.cls || r.name} ${contrast(r).toFixed(2)} (${r.ph} on ${r.ground})`).join(' | ')}`);
  }

  // The width chips. At 390 the view is Mobile on its own (view-fit.js), the canvas as wide as the stage.
  await fresh(390, 844);
  read(`(() => { fe.setBp('mobile'); return 1; })()`); await pause(500);
  const phone = read(`(() => { const c = document.querySelector('.phone-width .pw-chip'), f = document.getElementById('site-frame');
    return JSON.stringify({ chip: c?.textContent, label: c?.getAttribute('aria-label'), frame: Math.round(f.getBoundingClientRect().width), h: c ? Math.round(c.getBoundingClientRect().height) : null }); })()`);
  add('phone width chip at 390: names the width the canvas is drawn at', phone.chip === `${phone.frame} px` && phone.label === `Phone width, ${phone.frame} px` && phone.frame === 390 && phone.h === 24, JSON.stringify(phone));
  await fresh(1440, 900);
  read(`(() => { fe.setBp('desktop'); return 1; })()`); await pause(500);
  const desk = read(`(() => { const c = document.querySelector('.desk-width .pw-chip'), q = c?.getBoundingClientRect();
    return JSON.stringify({ chip: c?.textContent, label: c?.getAttribute('aria-label'), h: q ? Math.round(q.height) : null }); })()`);
  add("desktop width chip at 1440: reads 'Fit to window', 24 px tall", desk.chip === 'Fit to window' && desk.label === 'Desktop width, Fit to window' && desk.h === 24, JSON.stringify(desk));
};
