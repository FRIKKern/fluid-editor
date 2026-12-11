// Scout 8's Site Styles keys (ours, none read on the oracle), at 1440 and 390 wide, by real key presses (site-styles-check):
// - The focus stays where it was when the panel draws again (ss-list-keys.js): Base Size typed and Enter, or Tab (the focus
//   moves on to −, where Tab was going), + by Enter and − by Space, a letter typed in Base Size, Headings' Line Height box,
//   and Dark preview on and off. Before, each dropped the focus to <body>.
// - Escape in a level below the top is Back, the focus on the row that opened the level left; only at the top does it close
//   Site Styles (ss-sheet.js). Before, Escape in Fonts > Headings closed the whole panel.
// - Search styles: Escape with words in the box (or on a hit) empties it and shows the cards, the focus in the box; the next
//   Escape closes, and Site Styles reopens with an empty box (ss-search.js). Before, it closed and reopened on the old hits.
// - Miscellaneous > Back to Top opens Back to Top's rows (site-styles.js); before, a "BacktoTop" view listed Miscellaneous.
// - Search styles finds Fonts > Base Size, and its hit focuses the box (ss-search.js); before, "size" found only Buttons' Size.
// Every focus row also asks that the focused control shows its keyboard focus (:focus-visible), is inside the window and is
// not covered by anything (the element at its centre is the control). Base Size's box, whose outline is off, also has its
// ring drawn (editor-shell.css), between the box and −.
import { BASE } from '../../lib/base.mjs';

const READ = (sel) => `(() => {
  const a = document.activeElement, ss = document.getElementById('site-styles'), q = a?.getBoundingClientRect?.();
  const x = q && q.left + q.width / 2, y = q && q.top + q.height / 2, hit = q && q.width > 0 ? document.elementFromPoint(x, y) : null;
  return JSON.stringify({ open: !ss.hidden, title: ss.hidden ? null : ss.querySelector('.ss-title')?.textContent || 'Site Styles',
    focus: a?.id || a?.getAttribute?.('aria-label') || a?.className || a?.tagName, is: !!a?.matches?.(${JSON.stringify(sel || ':not(*)')}),
    keyed: !!a?.matches?.(':focus-visible'), seen: !!q && q.width > 0 && x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight, top: !!hit && (hit === a || a.contains(hit)),
    base: ss.querySelector('.ss-base-in')?.value ?? null, stored: fe.model.siteStyles?.base ?? null, lh: ss.querySelector('input[type="text"][data-ss-set="type.h.lh"]')?.value ?? null,
    dark: ss.querySelector('[data-ss-dark-preview]')?.getAttribute('aria-pressed') ?? null, follow: ss.querySelector('[data-ss-select="darkMode.follow"]')?.textContent.trim() ?? null,
    canvas: (() => { const d = document.getElementById('site-frame').contentDocument; return { dark: d.documentElement.hasAttribute('data-fe-dark'), theme: d.querySelector('[data-section-theme]')?.getAttribute('data-section-theme') ?? null }; })(), words: ss.querySelector('.ss-find-q')?.value ?? null,
    hits: [...ss.querySelectorAll('.ss-find-hit')].map((h) => h.textContent), none: !!ss.querySelector('.ss-find-hits .ss-rf-none'), cards: !!ss.querySelector('.ss-more[data-ss-view="Fonts"]'),
    rows: [...ss.querySelectorAll('.ss-sel-row > span:first-child')].map((s) => s.textContent),
    baseRing: (() => { const b = ss.querySelector('.ss-base'); if (!b) return null; const cs = getComputedStyle(b, '::before'), r = b.querySelector('.ss-base-in').getBoundingClientRect(), m = b.querySelector('.ss-dec').getBoundingClientRect(), q = b.getBoundingClientRect();
      return cs.content !== 'none' && cs.borderTopStyle === 'solid' && parseFloat(cs.borderTopWidth) >= 2 && q.left + parseFloat(cs.left) + parseFloat(cs.width) <= m.left && q.left + parseFloat(cs.left) + 2 <= r.left; })() });
})()`;
// The focused control is the one asked for, shows its focus, and is in view with nothing over it.
const on = (r) => r.is && r.keyed && r.seen && r.top;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
  const read = (sel) => evalJs(S, READ(sel));
  const press = async (...keys) => { for (const k of keys) browser(S, 'press', k); await pause(250); };
  const focus = (sel, select = false) => evalJs(S, `(() => { const e = document.querySelector('#site-styles ${sel}'); e?.focus(); ${select ? 'e?.select?.();' : ''} return !!e; })()`);
  // Opened by Enter on the top bar's button, as a keyboard author does; closed by Done (390) or Close (1440). Each only when
  // needed, so a row that failed before (on main: an Escape that closed the panel) leaves the next row its own start.
  const shown = () => evalJs(S, `!document.getElementById('site-styles').hidden`);
  const openSs = async () => { if (shown()) return; evalJs(S, `document.getElementById('site-styles-toggle').focus()`); await press('Enter'); };
  const shut = async () => { if (!shown()) return; evalJs(S, `[...document.querySelectorAll('#site-styles .ss-done, #site-styles [data-ss="close"]')].find((b) => b.getClientRects().length)?.focus()`); await press('Enter'); };
  const into = async (...views) => { for (const v of views) { focus(`[data-ss-view="${v}"]`); await press('Enter'); } };
  const again = async (...views) => { await shut(); await openSs(); await into(...views); };

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `site styles keys scout 8 ${w}`, shot = (name) => capture(`${name}-${w}`);
    viewport(S, w, h);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    await openSs();

    // Fonts > Base Size: typed and Enter, typed and Tab, + by Enter, − by Space, a letter typed.
    await into('Fonts');
    focus('.ss-base-in', true); await press('1', '8', 'Enter');
    const typed = read('.ss-base-in');
    add(`${N}: Base Size typed and Enter stores it, the focus stays on its box, its ring drawn short of −`, on(typed) && typed.base === '18' && typed.stored === 18 && typed.baseRing, JSON.stringify(typed));
    shot('base-enter');
    focus('.ss-base-in', true); await press('1', '9', 'Tab');
    const tabbed = read('[data-ss-base="-1"]');
    add(`${N}: Base Size typed and Tab stores it, the focus moves on to its −`, on(tabbed) && tabbed.base === '19' && tabbed.stored === 19, JSON.stringify(tabbed));
    focus('[data-ss-base="1"]'); await press('Enter');
    const plus = read('[data-ss-base="1"]');
    focus('[data-ss-base="-1"]'); await press('Space'); await press('Space');
    const minus = read('[data-ss-base="-1"]');
    add(`${N}: + by Enter and − by Space take one step each, the focus stays on the button pressed`,
      on(plus) && plus.stored === 20 && on(minus) && minus.stored === 18, JSON.stringify({ plus, minus }));
    shot('base-steps');
    focus('.ss-base-in', true); await press('x', 'Enter');
    const wrong = read('.ss-base-in');
    add(`${N}: a letter typed in Base Size and Enter: its value stays 18, the focus stays on its box`, on(wrong) && wrong.base === '18' && wrong.stored === 18, JSON.stringify(wrong));

    // A slider's value box: Fonts > Headings' Line Height.
    await into('Headings');
    focus('input[type="text"][data-ss-set="type.h.lh"]', true); await press('1', '.', '5', 'Enter');
    const lh = read('input[type="text"][data-ss-set="type.h.lh"]');
    add(`${N}: Headings' Line Height typed and Enter stores it, the focus stays on its box`, on(lh) && parseFloat(lh.lh) === 1.5, JSON.stringify(lh));
    shot('line-height');

    // Escape walks back: Fonts > Headings to Fonts (focus on Headings), Fonts to the top (focus on Fonts), the top closes.
    await press('Escape');
    const up1 = read('[data-ss-view="Headings"]');
    await press('Escape');
    const up2 = read('.ss-more[data-ss-view="Fonts"]');
    await press('Escape');
    const gone = read('#site-styles-toggle');
    add(`${N}: Escape in Fonts > Headings goes back to Fonts, the focus on Headings`, up1.open && up1.title === 'Fonts' && on(up1), JSON.stringify(up1));
    add(`${N}: Escape in Fonts goes back to the top with the focus on Fonts; Escape at the top closes, the focus on Site Styles`,
      up2.open && up2.title === 'Site Styles' && on(up2) && !gone.open && gone.is, JSON.stringify({ up2, gone }));

    // Colors > Dark Mode set to follow the visitor by keys (its list, ArrowDown, Enter; Escape back to Colors), then Dark preview
    // on and off by Enter: the canvas turns dark and back, the focus on Dark preview each time.
    await shut(); await openSs(); await into('Colors', 'DarkMode');
    focus('[data-ss-select="darkMode.follow"]'); await press('Enter', 'ArrowDown', 'Enter');
    const follow = read('[data-ss-select="darkMode.follow"]');
    await press('Escape');
    const before = read();
    focus('[data-ss-dark-preview]'); await press('Enter'); await pause(300);
    const dark = read('[data-ss-dark-preview]');
    shot('dark-preview');
    await press('Enter'); await pause(300);
    const light = read('[data-ss-dark-preview]');
    add(`${N}: Dark Mode on, Dark preview by Enter on and then off: the canvas turns dark and back, the focus stays on it`,
      follow.follow !== 'Off' && before.title === 'Colors' && !before.canvas.dark && on(dark) && dark.dark === 'true' && dark.canvas.dark && dark.canvas.theme !== before.canvas.theme
        && on(light) && light.dark === 'false' && !light.canvas.dark && light.canvas.theme === before.canvas.theme,
      JSON.stringify({ follow, before, dark, light }));

    // Miscellaneous > Back to Top: its own rows, Back focused; Escape back to Miscellaneous with Back to Top's row focused.
    await again('Miscellaneous', 'BackToTop');
    const btt = read('[data-ss-back]');
    // Its rows and words, top to bottom: none starts above the one before it ends.
    const stack = evalJs(S, `JSON.stringify([...document.querySelectorAll('#site-styles :is(.ss-lead, .ss-sel-row, .ss-slide)')].map((e) => { const q = e.getBoundingClientRect(); return [e.className, Math.round(q.top), Math.round(q.bottom)]; }))`);
    const over = stack.filter((r, i) => i && r[1] < stack[i - 1][2] - 1);
    add(`${N}: Miscellaneous > Back to Top shows Back to Top's rows, none over another, the focus on Back`,
      btt.title === 'Back to Top' && ['Back to Top', 'Position', 'Look', 'Reading progress'].every((r) => btt.rows.includes(r)) && !over.length && on(btt), JSON.stringify({ btt, over }));
    shot('back-to-top');
    await press('Escape');
    const bttUp = read('[data-ss-view="BackToTop"]');
    add(`${N}: Escape in Back to Top goes back to Miscellaneous, the focus on Back to Top`, bttUp.open && bttUp.title === 'Miscellaneous' && on(bttUp), JSON.stringify(bttUp));

    // Search styles: Escape empties the box first (words with hits, words with none, a hit focused), then closes.
    await shut(); await openSs(); evalJs(S, `(() => { const q = document.querySelector('#site-styles .ss-find-q'); if (q?.value) { q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); } return 1; })()`);
    focus('.ss-find-q'); await press('s', 'i', 'z', 'e');
    const found = read('.ss-find-q');
    add(`${N}: Search styles "size" lists Fonts > Base Size first`, found.hits.length >= 2 && /^Base Size/.test(found.hits[0]) && found.hits[0].includes('Fonts'), JSON.stringify(found));
    shot('search-size');
    await press('Escape');
    const cleared = read('.ss-find-q');
    add(`${N}: Escape in Search styles with words empties the box and shows the cards, the focus in the box, the panel open`,
      cleared.open && cleared.words === '' && !cleared.hits.length && cleared.cards && on(cleared), JSON.stringify(cleared));
    shot('search-escape');
    await press('z', 'z', 'z', 'z');
    const nothing = read('.ss-find-q');
    await press('Escape');
    const nothingGone = read('.ss-find-q');
    await press('s', 'i', 'z', 'e', 'ArrowDown');
    const onHit = read('.ss-find-hit');
    await press('Escape');
    const hitGone = read('.ss-find-q');
    add(`${N}: Escape on "No matching styles" or on a focused hit empties the box, the focus in the box`,
      nothing.none && nothingGone.open && nothingGone.words === '' && nothingGone.cards && on(nothingGone) && onHit.is && hitGone.open && hitGone.words === '' && on(hitGone),
      JSON.stringify({ nothing, nothingGone, onHit, hitGone }));
    await shut(); await openSs();
    focus('.ss-find-q'); await press('s', 'i', 'z', 'e', 'Escape', 'Escape');
    const closed = read('#site-styles-toggle');
    await openSs();
    const back = read();
    add(`${N}: the next Escape closes Site Styles, which reopens with the box empty and the cards`,
      !closed.open && closed.is && back.open && back.words === '' && !back.hits.length && back.cards, JSON.stringify({ closed, back }));

    // The Base Size hit: Enter in the box opens Fonts with Base Size's box focused.
    await openSs(); focus('.ss-find-q', true); await press('b', 'a', 's', 'e', 'Enter'); await pause(300);
    const hit = read('.ss-base-in');
    add(`${N}: Search styles "base" and Enter opens Fonts with Base Size's box focused`, hit.title === 'Fonts' && on(hit), JSON.stringify(hit));
    shot('search-base-hit');
    await shut();
  }
};
