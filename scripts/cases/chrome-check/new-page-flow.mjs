// New Page, the whole flow (page-list.js, page-starters.js; ours, not read on the oracle), by keyboard at 1280 and by
// real mouse presses at 375, each ending on a new page named and open in the editor.
// Keys: the chevron and Enter open the pages on the current one; ArrowDown to New Page and Enter show Start from (the
// group named so, a heading, Blank first and focused); Escape goes back to the pages listbox on New Page. Again, Enter on Blank
// opens the name step: the box focused and labelled Page name, a Create button. Escape goes back to Start from on Blank;
// Enter there again, then Enter on the empty box is refused with a note; a name and Enter open ?page=keys-page named
// Keys page, one empty section, its status 'Page · Not Published' where the demo reads the oracle's 'Page · Published'.
// Mouse: the chevron, New Page, Back (to the pages, on New Page), New Page, About; the box holds 'About 2'; Back goes to
// Start from on About; About again, a name and a press on Create open ?page=mouse-page with About's two sections.
// The open list is read too: the site's six settings in one group named Site, Page Settings in one named This page.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add }) => {
  const read = () => evalJs(S, `(() => { const l = document.getElementById('page-list'), a = document.activeElement, box = document.querySelector('.pl-name');
    const groups = [...l.querySelectorAll('[role=group]')].map((g) => [document.getElementById(g.getAttribute('aria-labelledby'))?.textContent, [...g.querySelectorAll('.pl-page')].map((r) => r.textContent.trim())]);
    return JSON.stringify({ open: !l.hidden, role: l.getAttribute('role'), label: l.getAttribute('aria-label'), head: l.querySelector('.pl-start-head .pl-step-title')?.textContent || '', groups,
      starters: [...l.querySelectorAll('[data-starter]')].map((r) => r.getAttribute('aria-label')), focus: a?.dataset?.starter || (a?.hasAttribute?.('data-new') ? 'new' : '') || a?.className || a?.id || '',
      box: box ? { label: box.labels?.[0]?.textContent || '', value: box.value, invalid: box.getAttribute('aria-invalid'), note: document.getElementById('pages-name-note')?.textContent || '' } : null,
      create: document.querySelector('.pl-create')?.textContent || '', search: location.search, name: document.querySelector('.page-name')?.textContent.trim(),
      state: document.getElementById('page-state')?.textContent, sections: window.fe?.model?.sections?.length ?? -1 }); })()`);
  const key = async (k, ms = 200) => { browser(S, 'press', k); await pause(ms); };
  const press = async (sel, ms = 250) => {
    const c = evalJs(S, `(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r ? JSON.stringify([Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]) : 'null'; })()`);
    if (!c) return false;
    mouse(S, 'move', ...c); mouse(S, 'down', ...c, { buttons: 1 }); mouse(S, 'up', ...c); await pause(ms); return true;
  };
  // A step that is not there fails its rows below rather than stopping the check.
  const opened = (search) => { try { waitFor(S, `(() => !!window.fe && !!document.querySelector('.page-name') && location.search === ${JSON.stringify(search)})()`, 20); } catch {} };
  const fill = async (text) => { if (evalJs(S, `(() => String(!!document.querySelector('.pl-name')))()`) === true) browser(S, 'fill', '.pl-name', text); await pause(150); };

  // Keys, at 1280.
  viewport(S, 1280, 800); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  const demo = read();
  evalJs(S, `(() => { document.getElementById('pages-toggle').focus(); return 1; })()`);
  await key('Enter');
  const list = read();
  for (let i = 0; i < 12 && read().focus !== 'new'; i++) await key('ArrowDown', 80);
  await key('Enter');
  const start = read();
  await key('Escape');
  const startBack = read();
  await key('Enter'); await key('Enter');
  const step = read();
  await key('Escape');
  const stepBack = read();
  await key('Enter'); await key('Enter');
  const empty = read();
  await fill('Keys page');
  await key('Enter', 1500); opened('?page=keys-page'); await pause(800);
  const keys = read();

  // Mouse, at 375.
  viewport(S, 375, 812); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(800);
  await press('#pages-toggle');
  await press('#page-list [data-new]');
  const mStart = read();
  await press('#page-list [data-back-pages]');
  const mBackPages = read();
  await press('#page-list [data-new]');
  await press('#page-list [data-starter="about"]');
  const mStep = read();
  await press('.pl-back');
  const mBack = read();
  await press('#page-list [data-starter="about"]');
  await fill('Mouse page');
  await press('.pl-create', 1500); opened('?page=mouse-page'); await pause(800);
  const mice = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);

  const all = { demo, list, start, startBack, step, stepBack, empty, keys, mStart, mBackPages, mStep, mBack, mice };
  const rows = [
    ['the demo page reads the oracle\'s Page · Published', demo.state === 'Page · Published'],
    ['the open list groups the six site settings under Site and Page Settings under This page', JSON.stringify(list.groups) === JSON.stringify([['This page', ['Page Settings', 'Rename Page', 'Duplicate Page', 'Keep as Starter']], ['Site', ['Site Header', 'Announcement Bar', 'Code Injection', 'Cookie Banner', 'Promotional Pop-up', 'Mobile Information Bar']]])],
    ['keys: New Page shows Start from, its heading and Blank first, focused', list.role === 'listbox' && start.role === 'group' && start.label === 'Start from' && start.head === 'Start from' && start.starters.join() === 'Blank,About,Contact,Services,FAQ' && start.focus === 'blank'],
    ['keys: Escape in Start from goes back to the pages on New Page', startBack.open && startBack.role === 'listbox' && startBack.label === 'Pages' && startBack.focus === 'new'],
    ['keys: Blank opens a name step, the box focused and labelled Page name, with Create', step.role === 'group' && step.box?.label === 'Page name' && step.focus.includes('pl-name') && step.create === 'Create' && step.label === 'New page'],
    ['keys: Escape in the name step goes back to Start from on Blank', stepBack.open && stepBack.role === 'group' && stepBack.label === 'Start from' && stepBack.focus === 'blank' && !stepBack.box],
    ['keys: Enter on an empty name is refused with a note and stays', empty.box?.invalid === 'true' && empty.box?.note === 'A page needs a name' && empty.search === ''],
    ['keys: a name and Enter open the new page, named, with one section', keys.search === '?page=keys-page' && keys.name === 'Keys page' && keys.sections === 1],
    ['keys: the new page reads Page · Not Published', keys.state === 'Page · Not Published'],
    ['mouse: New Page shows Start from', mStart.role === 'group' && mStart.label === 'Start from' && mStart.starters[0] === 'Blank'],
    ['mouse: Back in Start from goes back to the pages on New Page', mBackPages.open && mBackPages.role === 'listbox' && mBackPages.label === 'Pages' && mBackPages.focus === 'new'],
    ['mouse: About opens a name step holding About 2', mStep.role === 'group' && mStep.box?.value === 'About 2' && mStep.box?.label === 'Page name' && mStep.label === 'New page from About'],
    ['mouse: Back in the name step goes back to Start from on About', mBack.role === 'group' && mBack.label === 'Start from' && mBack.focus === 'about'],
    ['mouse: a name and Create open the new page, named, with About\'s two sections', mice.search === '?page=mouse-page' && mice.name === 'Mouse page' && mice.sections === 2 && mice.state === 'Page · Not Published'],
  ];
  for (const [name, ok] of rows) add(`new page flow: ${name}`, ok, JSON.stringify(all));
};
