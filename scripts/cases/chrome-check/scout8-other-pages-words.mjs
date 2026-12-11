// Add a Section > Other Pages names a section by its first words (page-sections.js firstWords, section-layouts.js words).
// Scout 8, slice 11: the words on each side of a line break ran together, "Let’s connect. email@example.com(555) 555-5555
// 123" for the Contact page's section. At 1440 and 390, Add a Section opened by keys (Alt+Shift+E, Enter) and Other Pages
// pressed: the Contact section's tile reads "Let’s connect. email@example.com (555) 555-5555", and no tile glues an address
// to the next line's words.
import { BASE } from '../../lib/base.mjs';

const OPENER = '#section-chrome [data-sc="add-section-below"]';
const PANEL = '#add-section-panel';
const WANT = 'Let’s connect. email@example.com (555) 555-5555';

export default async ({ S, evalJs, waitFor, viewport, pause, browser, cleanStart, goto, add }) => {
  const read = (js) => evalJs(S, js);
  for (const w of [1440, 390]) {
    viewport(S, w, w < 768 ? 844 : 900);
    cleanStart(S, BASE);
    goto(S, BASE + '/index.html?replay');
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    read(`(() => { const f = document.querySelector('#site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block').focus(); return 1; })()`);
    browser(S, 'press', 'Alt+Shift+e');
    waitFor(S, `() => !!document.querySelector('${OPENER}')?.offsetWidth`);
    read(`document.querySelector('${OPENER}').focus()`);
    browser(S, 'press', 'Enter');
    waitFor(S, `() => !document.querySelector('${PANEL}').hidden`);
    read(`document.querySelector('${PANEL} [data-as-cat="Other Pages"]').focus()`);
    browser(S, 'press', 'Enter');
    waitFor(S, `() => document.querySelectorAll('${PANEL} .as-page-tile').length > 0`);
    await pause(200);
    const tiles = read(`JSON.stringify([...document.querySelectorAll('${PANEL} .as-page-tile')].map((t) => [t.querySelector('strong')?.textContent, t.getAttribute('aria-label')]))`);
    const glued = tiles.filter(([name]) => /[a-z]\(\d/i.test(name || ''));
    add(`Other Pages words ${w}: the Contact section reads "${WANT}", no address glued to the next line`,
      tiles.some(([name, label]) => name === WANT && label === `Add ${WANT}`) && !glued.length, JSON.stringify({ glued, tiles }));
    read(`(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  }
};
