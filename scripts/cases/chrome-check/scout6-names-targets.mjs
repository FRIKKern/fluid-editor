// Scout 6 on main 9862696f, slices 5, 6, 10 and the Page Settings note (ours, not read on the oracle), as drawn:
// - the demo's Sections list names each section by its first block's words, never run on into the next block: 'How Fluid
//   Engine works', 'Text pushes rows down', 'Move and resize', 'A separate phone layout' (not '... Each', '... When',
//   '... Drag a', '... Content');
// - the Pages button (the page name) is 24 px tall or more at 1440 and 390 (WCAG 2.5.8), a press 1 px inside its top and
//   bottom edges reaches it, and the name's words stay on the bar's 12.1 px line at 1440;
// - the Video Storage words read 4.5:1 or more on their ground (WCAG 1.4.3);
// - Page Settings with its Title emptied: Save says 'A page needs a name' under it, as Rename Page does, the dialog stays
//   open with the focus in the Title, and the page keeps its name; typing takes the note away. At 1440 by Save, at 390 by
//   Enter.
import { BASE } from '../../lib/base.mjs';
import { placeholderRatio } from '../../lib/placeholder-contrast.mjs';

const NAMES = ['How Fluid Engine works', 'Text pushes rows down', 'Move and resize', 'A separate phone layout'];
const AT = [0, 3, 5, 6];

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = (js) => evalJs(S, js);
  const fresh = async (w, h) => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    read(`(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    await pause(800);
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };

  // The Sections list on the demo, at 1440.
  await fresh(1440, 900);
  const names = read(`(async () => { document.getElementById('sections-toggle').click(); await new Promise((r) => setTimeout(r, 250));
    const rows = [...document.querySelectorAll('#section-outline .so-name')].map((n) => n.textContent);
    document.getElementById('sections-toggle').click(); await new Promise((r) => setTimeout(r, 150)); return JSON.stringify(rows); })()`);
  add('scout 6 names: the demo\'s Sections list names each section by its first block\'s words, not run on into the next',
    names.length === 8 && AT.every((i, k) => names[i] === NAMES[k]), JSON.stringify(names));

  // The Video Storage words, as the cascade draws them (a row like the Video block editor's, read where it is drawn).
  const store = read(`(() => { const host = document.createElement('div'); host.className = 'bp-video-store'; host.innerHTML = '<span>Video Storage</span><span>30 min left</span>';
    (document.querySelector('.block-panel, #block-panel') || document.body).append(host); const cs = getComputedStyle(host);
    const out = { color: cs.color, bg: cs.backgroundColor }; host.remove(); return JSON.stringify(out); })()`);
  const storeQ = placeholderRatio(store.color, store.bg);
  add('scout 6 names: the Video Storage words read 4.5:1 or more on their ground', storeQ >= 4.5, JSON.stringify({ ...store, ratio: storeQ }));

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    if (w !== 1440) await fresh(w, h);
    // The Pages button: its box, the words' line, and what a press just inside its top and bottom edges reaches.
    const btn = read(`(() => { const b = document.querySelector('.page-name'), q = b.getBoundingClientRect(), t = b.querySelector('.page-name-text').getBoundingClientRect();
      const bar = document.getElementById('top-bar') || b.closest('.bar'), B = bar.getBoundingClientRect(), x = (q.left + Math.min(q.right, t.right)) / 2;
      const hit = (y) => { const e = document.elementFromPoint(x, y); return !!e && (e === b || b.contains(e)); };
      return JSON.stringify({ h: Math.round(q.height * 10) / 10, w: Math.round(q.width), textTop: Math.round((t.top - B.top) * 10) / 10, stacked: bar.classList.contains('is-stacked'),
        top: hit(q.top + 1), bottom: hit(q.bottom - 1) }); })()`);
    add(`scout 6 names ${w}: the Pages button is 24 px tall or more, and a press 1 px inside its top and bottom edges reaches it${w === 1440 ? ', its words on the bar\'s 12.1 px line' : ''}`,
      btn.h >= 24 && btn.top && btn.bottom && (w !== 1440 || Math.abs(btn.textTop - 12.1) < 0.6), JSON.stringify(btn));

    // Page Settings: the Title emptied; Save (1440) or Enter (390) keeps the dialog open with the note.
    browser(S, 'click', '.page-name'); await pause(300);
    browser(S, 'click', '#page-list [data-settings]'); await pause(400);
    const was = read(`(() => document.querySelector('.page-name-text')?.textContent ?? null)()`);
    read(`(() => { const t = document.querySelector('.page-settings .ps-title'); t.focus(); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`); await pause(150);
    if (w === 1440) browser(S, 'click', '.page-settings .ps-save'); else browser(S, 'press', 'Enter');
    await pause(300);
    const said = read(`(() => { const d = document.querySelector('.page-settings'), t = d?.querySelector('.ps-title'), n = d?.querySelector('.ps-title-note');
      return JSON.stringify({ open: !!d, note: n?.textContent ?? null, shown: !!n && n.getClientRects().length > 0, invalid: t?.getAttribute('aria-invalid') ?? null,
        focus: !!t && document.activeElement === t, name: document.querySelector('.page-name-text')?.textContent ?? null, dirty: fe.isDirty() }); })()`);
    add(`scout 6 names ${w}: Page Settings with the Title emptied, ${w === 1440 ? 'Save' : 'Enter'} says 'A page needs a name' under it and keeps the dialog open with the focus in the Title, the page keeping its name`,
      said.open && said.note === 'A page needs a name' && said.shown && said.invalid === 'true' && said.focus && said.name === was && !said.dirty, JSON.stringify({ was, said }));
    browser(S, 'fill', '.page-settings .ps-title', 'Our Studio'); await pause(150);
    const typed = read(`(() => { const d = document.querySelector('.page-settings'), n = d?.querySelector('.ps-title-note');
      return JSON.stringify({ note: n?.textContent ?? null, shown: !!n && n.getClientRects().length > 0, invalid: d?.querySelector('.ps-title')?.getAttribute('aria-invalid') ?? null }); })()`);
    add(`scout 6 names ${w}: typing a Title takes the note away`, typed.note === '' && !typed.shown && typed.invalid === null, JSON.stringify(typed));
    browser(S, 'press', 'Escape'); await pause(250);
  }
  viewport(S, 1600, 1000);
  cleanStart(S, BASE);
  read(`(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
};
