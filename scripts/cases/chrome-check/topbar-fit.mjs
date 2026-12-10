// The top bar fits at every width (view-menu.js; the 2026-12-10 scout found six of our switches over the page name below
// about 1700 px, and the bar widening a 375 px page to 955 px). At 375, 1024, 1280, 1366, 1440, 1600 and 1920: no
// control of the bar crosses the page name, its Pages chevron or its state line; the page never scrolls sideways; our six
// switches all show in the View menu, opened by a real click, and none of them crosses the name either. At 1600, the width
// TOPBAR.json was read at, the oracle's controls are where the oracle has them, within 1 px. Then the View menu by the
// keyboard alone: Tab from Exit reaches View, Enter opens it, ArrowDown and End move in it, Enter presses a switch and
// leaves it open, Escape closes it and gives the focus back to View, Tab past its last item closes it, and a press on the
// canvas closes it. With Site Styles open at 1024 the bar stacks rather than squeeze the name; a long name stops short of
// both groups (bar-fit.js).
import { readFileSync } from 'node:fs';
import { BASE } from '../../lib/base.mjs';

const WIDTHS = [375, 1024, 1280, 1366, 1440, 1600, 1920];
const OURS = ['autosave', 'hidden-toggle', 'anim-marks-toggle', 'changes-toggle', 'reading-toggle', 'notes-toggle'];
const T = JSON.parse(readFileSync(new URL('../../../parity/findings/TOPBAR.json', import.meta.url)));
const ORACLE_IDS = { Save: 'save', Exit: 'exit', Undo: 'undo', Redo: 'redo', 'Desktop View': 'bp-desktop', 'Mobile View': 'bp-mobile', 'Toggle Site Styles editing': 'site-styles-toggle', 'Toggle preview mode': 'preview' };

// Every box shown in the bar: the name's (the page name, its chevron and its state line, as one box), each control
// outside it, and our six switches wherever they are.
const READ = `(() => {
  const box = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10); };
  const bar = document.getElementById('top-bar'), parts = ['.page-name', '.page-list-toggle', '#page-state'].map((s) => box(bar.querySelector(s))).filter(Boolean);
  const name = parts.length ? [Math.min(...parts.map((b) => b[0])), Math.min(...parts.map((b) => b[1])), Math.max(...parts.map((b) => b[2])), Math.max(...parts.map((b) => b[3]))] : null;
  const controls = [...bar.querySelectorAll('button')].filter((b) => !b.closest('.bar-center, .view-pop') && box(b)).map((b) => ({ id: b.id || b.className, box: box(b) }));
  const ours = ${JSON.stringify(OURS)}.map((id) => ({ id, box: box(document.getElementById(id)) }));
  const pop = document.getElementById('view-pop'), a = document.activeElement;
  return JSON.stringify({ w: innerWidth, sw: document.documentElement.scrollWidth, bodySw: document.body.scrollWidth, name, controls, ours,
    open: !pop.hidden, expanded: document.getElementById('view-toggle').getAttribute('aria-expanded'), label: document.getElementById('view-toggle').getAttribute('aria-label'),
    focus: a?.id || a?.className || a?.tagName, oracle: ${JSON.stringify(Object.values(ORACLE_IDS))}.map((id) => [id, box(document.getElementById(id))]) });
})()`;
const crosses = (a, b) => !!a && !!b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add }) => {
  cleanStart(S, BASE);
  const read = () => evalJs(S, READ);
  for (const w of WIDTHS) {
    viewport(S, w, 900);
    goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(600);
    const shut = read();
    const over = shut.controls.filter((c) => crosses(c.box, shut.name));
    add(`top bar ${w}: no control crosses the page name`, !!shut.name && shut.controls.length >= 9 && !over.length && shut.ours.every((o) => !o.box),
      JSON.stringify({ name: shut.name, over, n: shut.controls.length, oursShown: shut.ours.filter((o) => o.box).map((o) => o.id) }));
    add(`top bar ${w}: the page does not scroll sideways`, shut.w === w && shut.sw <= w && shut.bodySw <= w, JSON.stringify({ w: shut.w, sw: shut.sw, bodySw: shut.bodySw }));
    browser(S, 'click', '#view-toggle'); await pause(200);
    const open = read();
    const hidden = open.ours.filter((o) => !o.box), onName = open.ours.filter((o) => crosses(o.box, open.name));
    add(`top bar ${w}: View shows all six switches, none over the page name`, open.open && open.expanded === 'true' && !hidden.length && !onName.length && open.sw <= w,
      JSON.stringify({ open: open.open, expanded: open.expanded, hidden: hidden.map((o) => o.id), onName, name: open.name, sw: open.sw }));
    browser(S, 'click', '#view-toggle'); await pause(150);
    add(`top bar ${w}: a second press on View closes it`, !read().open);
    if (w === 1600) {
      const want = T.edit.buttons.filter((b) => ORACLE_IDS[b.label]);
      const off = want.filter((b) => { const ours = shut.oracle.find(([id]) => id === ORACLE_IDS[b.label])?.[1]; return !ours || Math.abs(ours[0] - b.box[0]) > 1 || Math.abs(ours[2] - ours[0] - b.box[2]) > 1; });
      add('top bar 1600: the oracle\'s controls keep their places (TOPBAR.json, left and width within 1 px)', want.length === 8 && !off.length,
        JSON.stringify(off.map((b) => [b.label, b.box, shut.oracle.find(([id]) => id === ORACLE_IDS[b.label])?.[1]])));
    }
  }

  // Site Styles open in a 1024 window: the bar is the editor's box, 688 wide; it stacks rather than squeeze the name.
  viewport(S, 1024, 900);
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(600);
  browser(S, 'click', '#site-styles-toggle'); await pause(500);
  const styles = read();
  const stylesOver = styles.controls.filter((c) => crosses(c.box, styles.name));
  add('top bar 1024, Site Styles open: no control crosses the page name, and the name is whole', !!styles.name && !stylesOver.length && styles.name[2] - styles.name[0] >= 130 && styles.sw <= 1024,
    JSON.stringify({ name: styles.name, over: stylesOver, sw: styles.sw }));
  // A long page name at 1280: it ends in an ellipsis before the groups, never under them.
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(600);
  viewport(S, 1280, 900); await pause(300);
  evalJs(S, `(() => { document.querySelector('.page-name-text').textContent = 'Our summer campaign landing page for the new collection, second draft'; return 1; })()`); await pause(150);
  const long = read();
  const longOver = long.controls.filter((c) => crosses(c.box, long.name));
  add('top bar 1280, a long page name: it stops short of both groups', !!long.name && !longOver.length && long.sw <= 1280,
    JSON.stringify({ name: long.name, over: longOver, sw: long.sw }));

  // The keyboard alone, at 1280.
  viewport(S, 1280, 900);
  goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(600);
  evalJs(S, `(() => { document.getElementById('exit').focus(); return 1; })()`);
  browser(S, 'press', 'Tab'); await pause(100);
  const tabbed = read();
  browser(S, 'press', 'Enter'); await pause(150);
  const entered = read();
  browser(S, 'press', 'ArrowDown'); await pause(100);
  const down = read();
  browser(S, 'press', 'End'); await pause(100);
  const end = read();
  browser(S, 'press', 'ArrowUp'); await pause(100); browser(S, 'press', 'ArrowUp'); await pause(100);
  const up = read();
  browser(S, 'press', 'Enter'); await pause(200);
  const pressed = read();
  browser(S, 'press', 'Enter'); await pause(200);
  browser(S, 'press', 'Escape'); await pause(150);
  const escaped = read();
  browser(S, 'press', 'ArrowUp'); await pause(150);
  const last = read();
  browser(S, 'press', 'Tab'); await pause(150);
  const out = read();
  browser(S, 'press', 'Shift+Tab'); await pause(100); browser(S, 'press', 'Space'); await pause(150);
  const spaced = read();
  mouse(S, 'move', 640, 600); mouse(S, 'down', 640, 600); mouse(S, 'up', 640, 600); await pause(200);
  const away = read();
  const steps = [
    ['Tab from Exit reaches View (Undo and Redo are off)', tabbed.focus === 'view-toggle' && !tabbed.open],
    ['Enter opens it, the focus stays on View', entered.open && entered.expanded === 'true' && entered.focus === 'view-toggle'],
    ['ArrowDown goes to Autosave', down.focus === 'autosave'],
    ['End goes to Notes', end.focus === 'notes-toggle'],
    ['ArrowUp twice goes to Changes', up.focus === 'changes-toggle'],
    ['Enter presses Changes, the menu stays open and View says so', pressed.open && pressed.focus === 'changes-toggle' && /Changes on/.test(pressed.label)],
    ['Escape closes it and gives the focus back to View', !escaped.open && escaped.expanded === 'false' && escaped.focus === 'view-toggle' && escaped.label === 'View options'],
    ['ArrowUp on View opens it on its last item', last.open && last.focus === 'notes-toggle'],
    ['Tab past the last item goes to the page name and closes it', !out.open && out.focus === 'pages-toggle'],
    ['Space on View opens it', spaced.open && spaced.focus === 'view-toggle'],
    ['a press on the canvas closes it', !away.open && away.expanded === 'false'],
  ];
  for (const [what, ok] of steps) add(`top bar View by keys: ${what}`, ok, JSON.stringify({ tabbed, entered, down, end, up, pressed, escaped, last, out, spaced, away }, (k, v) => (['controls', 'ours', 'oracle', 'name'].includes(k) ? undefined : v)));
  viewport(S, 1600, 1000);
};
