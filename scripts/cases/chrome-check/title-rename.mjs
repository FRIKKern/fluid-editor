// The page name in the top bar is the Pages menu's button, and This page's Rename Page renames the page (page-list.js,
// page-rename.js; ours, not read on the oracle, which names a page in its Pages panel). Scout 2 on 2026-12-10 found the
// old in-bar name box drawn under the name, so the name showed twice, Page · Published was clipped at 1440 and the whole
// canvas dropped 16 px at 375. At 375 and 1440: the press on the name opens the menu, Rename Page opens its step, and
// neither moves the bar, the name, its state line or the canvas by more than 1 px; one name is shown and the state line
// stays inside the bar. Enter renames (one undo step for a site page), Escape leaves the name and gives the focus back to
// it, an empty name and another page's name are refused with a note and the step stays. By the keyboard alone: Enter
// on the name, ArrowDown to Rename Page, Enter, the box focused with the name in it. A made page renamed from the top
// moves to its new address, the stored links to the old one named first with Update links, as its row's Rename does.
import { BASE } from '../../lib/base.mjs';

const KEY = 'fluid-editor:model:v2';
const READ = `(() => {
  const box = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10); };
  const bar = document.getElementById('top-bar'), list = document.getElementById('page-list'), input = list.querySelector('.pl-name'), a = document.activeElement;
  const title = fe.model.title, names = [...bar.querySelectorAll('.bar-center *')].filter((e) => e.getClientRects().length && !e.closest('#page-list') && ((e.value ?? '') === title || [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === title)));
  return JSON.stringify({ bar: box(bar), canvas: box(document.getElementById('site-frame')), name: box(document.querySelector('.page-name')), state: box(document.getElementById('page-state')),
    text: document.querySelector('.page-name-text')?.textContent.trim() ?? document.querySelector('.page-name')?.textContent.trim(), title, shownNames: names.length,
    open: !list.hidden, step: list.getAttribute('aria-label'), box: input ? { value: input.value, invalid: input.getAttribute('aria-invalid'), focused: a === input, selected: input.selectionEnd - input.selectionStart } : null,
    note: list.querySelector('.pl-rename-note')?.textContent || '', focus: a?.id || a?.dataset?.page || (a?.hasAttribute?.('data-rename-page') ? 'rename-page' : a?.className) || a?.tagName,
    search: location.search, undo: fe.undoDepth });
})()`;
const still = (a, b) => !!a && !!b && a.every((v, i) => Math.abs(v - b[i]) <= 1);
const stays = (a, b) => ['bar', 'canvas', 'name', 'state'].every((k) => still(a[k], b[k]));
// After a rename the name and its state line are as wide as their new words: only their tops and bottoms are kept.
const staysY = (a, b) => still(a.bar, b.bar) && still(a.canvas, b.canvas) && ['name', 'state'].every((k) => !!a[k] && !!b[k] && still([a[k][1], a[k][3]], [b[k][1], b[k][3]]));

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = () => evalJs(S, READ);
  const act = (...a) => { try { browser(S, ...a); } catch {} }; // a missing control is a red row, not a stopped check
  const load = (w, q = '') => { viewport(S, w, 900); goto(S, `${BASE}/index.html${q}`); waitFor(S, `(() => !!window.fe && !!document.querySelector('.page-name'))()`, 20); };
  const step = async () => { act('click', '.page-name'); await pause(250); const menu = read(); act('click', '#page-list [data-rename-page]'); await pause(250); return menu; };
  const fill = async (text) => { act('fill', '#page-list .pl-name', text); await pause(100); };

  for (const w of [375, 1440]) {
    cleanStart(S, BASE); load(w); await pause(700);
    const shut = read();
    const menu = await step();
    const opened = read();
    add(`title rename ${w}: the name opens the Pages menu, and Rename Page its step, with nothing in the bar or the canvas moving`,
      menu.open && menu.step === 'Pages' && opened.open && opened.step === 'Rename page' && opened.box?.value === shut.title && stays(shut, menu) && stays(shut, opened),
      JSON.stringify({ shut, menu, opened }));
    add(`title rename ${w}: one page name shown, and Page · Published inside the bar`,
      shut.shownNames === 1 && opened.shownNames === 1 && !!opened.state && opened.state[3] <= opened.bar[3] && opened.state[1] >= opened.bar[1] && shut.state[3] <= shut.bar[3],
      JSON.stringify({ shut: [shut.shownNames, shut.state, shut.bar], opened: [opened.shownNames, opened.state, opened.bar] }));
    await fill('   '); act('press', 'Enter'); await pause(200);
    const empty = read();
    await fill('about'); act('press', 'Enter'); await pause(200);
    const twice = read();
    add(`title rename ${w}: an empty name and another page's name are each refused with a plain note, the step kept and nothing moved`,
      empty.open && empty.box?.invalid === 'true' && empty.note === 'A page needs a name' && empty.title === shut.title
      && twice.open && twice.box?.invalid === 'true' && twice.note === 'There is already a page called About' && twice.title === shut.title && stays(shut, empty) && stays(shut, twice),
      JSON.stringify({ empty, twice }));
    await fill('Studio'); act('press', 'Enter'); await pause(300);
    const renamed = read();
    add(`title rename ${w}: Enter renames the page, closes the menu and gives the focus back to the name`,
      renamed.title === 'Studio' && renamed.text === 'Studio' && !renamed.open && renamed.focus === 'pages-toggle' && renamed.undo === shut.undo + 1 && staysY(shut, renamed),
      JSON.stringify({ shut, renamed }));
    await step(); await fill('Draft'); act('press', 'Escape'); await pause(200);
    const escaped = read();
    add(`title rename ${w}: Escape leaves the name, closes the menu and gives the focus back to the name`,
      escaped.title === 'Studio' && escaped.text === 'Studio' && !escaped.open && escaped.focus === 'pages-toggle' && staysY(shut, escaped),
      JSON.stringify(escaped));
    if (w === 1440) {
      act('press', 'Meta+z'); await pause(400);
      const undone = read();
      add('title rename 1440: Cmd+Z gives the old name back', undone.title === shut.title && undone.text === shut.title, JSON.stringify(undone));
    }
  }

  // The keyboard alone, at 1440.
  cleanStart(S, BASE); load(1440); await pause(700);
  evalJs(S, `(() => { document.getElementById('pages-toggle').focus(); return 1; })()`);
  act('press', 'Enter'); await pause(250);
  const keyMenu = read();
  let at = keyMenu;
  for (let i = 0; i < 12 && at.focus !== 'rename-page'; i++) { act('press', 'ArrowDown'); await pause(60); at = read(); }
  act('press', 'Enter'); await pause(250);
  const keyStep = read();
  add('title rename, keys: Enter on the name opens Pages, ArrowDown reaches Rename Page, Enter opens its box with the name in it, selected',
    keyMenu.open && at.focus === 'rename-page' && keyStep.box?.focused && keyStep.box.value === keyMenu.title && keyStep.box.selected === keyMenu.title.length,
    JSON.stringify({ keyMenu: [keyMenu.open, keyMenu.focus], at: at.focus, box: keyStep.box }));
  act('press', 'Escape'); await pause(200);
  const keyOut = read();
  add('title rename, keys: Escape in the box gives the focus back to the name', !keyOut.open && keyOut.focus === 'pages-toggle' && keyOut.title === keyMenu.title, JSON.stringify(keyOut));

  // A made page, linked to from the demo: renamed from the top it moves, and the link to its old address is offered first.
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)), t = m.sections.flatMap((s) => s.blocks).find((b) => b.type === 'text');
    localStorage.setItem('${KEY}:our-team', JSON.stringify({ ...m, title: 'Our team' }));
    t.html += '<p><a href="/our-team">Our team</a></p>'; localStorage.setItem('${KEY}', JSON.stringify(m));
    localStorage.setItem('fluid-editor:pages:v1', JSON.stringify([{ name: 'our-team', title: 'Our team' }])); return 1; })()`);
  load(1440, '?page=our-team'); await pause(700);
  const made = read();
  await step(); await fill('Contact'); act('press', 'Enter'); await pause(200);
  const clash = read();
  await fill('Our people'); act('press', 'Enter'); await pause(300);
  const links = evalJs(S, `(() => JSON.stringify({ row: document.querySelector('#page-list .pl-links')?.textContent || '', focused: document.activeElement?.classList.contains('pl-links') || false }))()`);
  act('press', 'Enter');
  try { waitFor(S, `(() => location.search === '?page=our-people' && !!window.fe && !!document.querySelector('.page-name'))()`, 20); } catch {}
  await pause(500);
  const moved = read(), demo = evalJs(S, `(() => JSON.stringify(localStorage.getItem('${KEY}') || ''))()`);
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  add('title rename, a made page: a site page\'s name is refused; a free one moves it, Update links offered for the old address and taking the demo\'s link along',
    made.text === 'Our team' && clash.note === 'There is already a page called Contact' && clash.open
    && links.row === '1 link still goes to /our-teamUpdate links' && links.focused
    && moved.search === '?page=our-people' && moved.text === 'Our people' && demo.includes('/our-people') && !demo.includes('/our-team'),
    JSON.stringify({ made: made.text, clash: clash.note, links, moved: [moved.search, moved.text], demoLinks: (demo.match(/\/our-[a-z]+/g) || []) }));
};
