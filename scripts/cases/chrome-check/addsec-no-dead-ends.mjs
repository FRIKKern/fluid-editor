// Add a Section without dead ends (scout 4, slice 6; ours). Five categories hold no templates of ours (the oracle's are
// Squarespace content, 0005): Products, Content & Memberships, Scheduling, Calendar and Audio. They keep their rows where
// the oracle lists them (parity/findings/ADDSECTION.json), but as plain words marked none yet, not links, so neither Tab
// nor a press stops on them; one line under the list says Add Blank gives an empty section instead. Made with Classic
// Editor is plain words too. At 1440 and 390: 19 category rows shown, 14 links and 5 words; Tab from Other Pages walks
// the 14 in order, each with a visible ring; a press on Products or on the Classic Editor line changes nothing; and no
// category's pane says "not built" or shows empty tiles.
import { BASE } from '../../lib/base.mjs';

const OPENER = '#section-chrome [data-sc="add-section-below"]';
const PANEL = '#add-section-panel';
const NONE = ['Products', 'Content & Memberships', 'Scheduling', 'Calendar', 'Audio'];
const LINKS = ['Intro', 'About', 'Contact', 'Team', 'FAQs', 'Services', 'Group Events', 'Donations', 'Images', 'Portfolio', 'Testimonials', 'Videos', 'Menus', 'Charts'];

// The list as shown: each category row's name, whether it is a link, can take the focus, is faded, and its text colour.
const LIST = `(() => {
  const nav = document.querySelector('${PANEL} .as-nav'), seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const rows = [...nav.querySelectorAll('[data-as-cat], [data-as-none]')].filter((e) => !['Saved', 'Other Pages', 'Removed'].includes(e.dataset.asCat));
  const classic = nav.querySelector('.as-classic'), note = nav.querySelector('.as-none-note');
  return JSON.stringify({
    rows: rows.filter(seen).map((e) => ({ name: e.dataset.asCat || e.dataset.asNone, link: e.matches('a[href]'), tab: e.tabIndex, unbuilt: e.hasAttribute('data-unbuilt'),
      opacity: getComputedStyle(e).opacity, color: getComputedStyle(e).color, tag: e.querySelector('small')?.textContent || '' })),
    classic: classic && { tag: classic.tagName, href: classic.hasAttribute('href'), role: classic.getAttribute('role'), tab: classic.tabIndex, text: classic.textContent, opacity: getComputedStyle(classic).opacity, cursor: getComputedStyle(classic).cursor },
    note: note && seen(note) ? note.textContent : null,
  });
})()`;
const FOCUS = `(() => { const a = document.activeElement, s = getComputedStyle(a);
  return JSON.stringify({ cat: a.dataset.asCat || null, ring: a.matches(':focus-visible') && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = (js) => evalJs(S, js);
  const press = (key) => browser(S, 'press', key);
  const open = (w) => {
    viewport(S, w, w < 768 ? 844 : 900);
    cleanStart(S, BASE);
    goto(S, BASE + '/index.html?replay');
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    // Add Section from the keyboard: the section's controls shown by Alt+Shift+E (chrome-keys.js), its Add Section pressed by Enter.
    read(`(() => { const f = document.querySelector('#site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block').focus(); return 1; })()`);
    press('Alt+Shift+e');
    waitFor(S, `() => !!document.querySelector('${OPENER}')?.offsetWidth`);
    read(`document.querySelector('${OPENER}').focus()`);
    press('Enter');
    waitFor(S, `() => !document.querySelector('${PANEL}').hidden`);
  };
  for (const w of [1440, 390]) {
    const row = (name, ok, detail) => add(`Add a Section no dead ends ${w}: ${name}`, ok, JSON.stringify(detail));
    open(w);
    const list = read(LIST), names = list.rows.map((r) => r.name);
    const words = list.rows.filter((r) => !r.link), links = list.rows.filter((r) => r.link);
    row('19 categories shown: 14 links and 5 plain words marked none yet, readable, with the Add Blank line',
      names.length === 19 && JSON.stringify(links.map((r) => r.name)) === JSON.stringify(LINKS) && JSON.stringify(words.map((r) => r.name)) === JSON.stringify(NONE)
      && words.every((r) => r.tab < 0 && r.unbuilt && r.opacity === '1' && r.color === 'rgb(118, 118, 118)' && r.tag === 'none yet')
      && list.note === 'None yet means no ready-made sections there. Add Blank gives you an empty section to build in.', list);
    row('Made with Classic Editor is plain words, not a link',
      list.classic?.tag === 'P' && !list.classic.href && !list.classic.role && list.classic.tab < 0 && list.classic.opacity === '1' && list.classic.cursor !== 'pointer'
      && list.classic.text === "Sections made with Classic Editor can't be added here.", list.classic);

    // Tab from Other Pages: the 14 links in order, each with a visible ring, none of the 5 words.
    read(`document.querySelector('${PANEL} [data-as-cat="Other Pages"]').focus()`);
    const walk = [];
    for (let n = 0; n < LINKS.length; n++) { press('Tab'); walk.push(read(FOCUS)); }
    row('Tab walks the 14 categories with templates, each with a visible ring, and skips the 5 marked none yet',
      JSON.stringify(walk.map((f) => f.cat)) === JSON.stringify(LINKS) && walk.every((f) => f.ring), walk);

    // A press on Products or on the Classic Editor line: the shown category, the sections and the open dialog stay.
    browser(S, 'click', `${PANEL} [data-as-cat="Services"]`); await pause(200);
    const before = read(`JSON.stringify({ on: document.querySelector('${PANEL} .as-item.is-on')?.dataset.asCat, sections: fe.model.sections.length })`);
    read(`document.querySelector('${PANEL} [data-as-none="Products"]').scrollIntoView({ block: 'center' })`);
    browser(S, 'click', `${PANEL} [data-as-none="Products"]`); await pause(200);
    read(`document.querySelector('${PANEL} .as-classic').scrollIntoView({ block: 'center' })`);
    browser(S, 'click', `${PANEL} .as-classic`); await pause(200);
    const after = read(`JSON.stringify({ on: document.querySelector('${PANEL} .as-item.is-on')?.dataset.asCat, sections: fe.model.sections.length, open: !document.querySelector('${PANEL}').hidden })`);
    row('a press on Products or on the Classic Editor line changes nothing', before.on === 'Services' && after.on === 'Services' && after.sections === before.sections && after.open, { before, after });

    // Every category with templates shows its tiles, and no pane says not built or shows an empty tile.
    const panes = await read(`(async () => {
      const out = {};
      for (const c of ${JSON.stringify(LINKS)}) {
        document.querySelector('${PANEL} [data-as-cat="' + CSS.escape(c) + '"]').click(); await new Promise((r) => setTimeout(r, 60));
        const P = document.querySelector('${PANEL}');
        out[c] = { tiles: P.querySelectorAll('.as-templates [data-as-template]').length, empty: P.querySelectorAll('.as-tile[data-unbuilt]').length, notBuilt: /not built/i.test(P.textContent) };
      }
      return JSON.stringify(out);
    })()`);
    row('each of the 14 shows its templates; no pane says not built or shows empty tiles',
      Object.values(panes).every((p) => p.tiles > 0 && !p.empty && !p.notBuilt), panes);
    press('Escape'); await pause(200);
  }
  viewport(S, 1600, 1000);
};
