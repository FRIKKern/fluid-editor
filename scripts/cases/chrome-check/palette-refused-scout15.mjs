// Scout 15 slice 5: Edit Palette's colour boxes put a refused entry back without a word, where every other Site Styles box
// says why in a role=alert line (scout 9's sayUnder). At 1440, by real keys: "abc" in Hex and Enter, then "x" in Red (RGB)
// and Enter, then "abc" in Forms' Border Thickness and Enter. Each time the value and the swatch stay, no undo step is
// added, the focus stays in the box, and a role=alert line right under the box's row says what the box takes and what it
// stays, tied to the box by aria-describedby.
import { BASE } from '../../lib/base.mjs';

const READ = (q, row) => `(() => { const P = document.getElementById('site-styles'), box = P.querySelector('${q}'), r = box?.closest('${row}'), say = r?.nextElementSibling;
  const sw = P.querySelector('.ss-swatch.is-on');
  return JSON.stringify({ v: box?.value ?? null, swatch: sw ? getComputedStyle(sw).backgroundColor : null, depth: fe.undoDepth, focus: document.activeElement === box,
    say: say?.classList.contains('typed-say') ? say.textContent : null, role: say?.getAttribute('role') || null, tied: !!say?.id && box?.getAttribute('aria-describedby') === say.id }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, cleanStart, browser, add }) => {
  viewport(S, 1440, 900);
  cleanStart(S, BASE);
  goto(S, `${BASE}/index.html`);
  waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
  await pause(600);
  if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  browser(S, 'click', '#site-styles-toggle'); await pause(400);
  browser(S, 'click', '[aria-label="Open Colors style disclosure"]'); await pause(300);
  browser(S, 'click', '[data-ss-view="EditPalette"]'); await pause(300);

  const refuse = async (q, row, text) => {
    const before = evalJs(S, READ(q, row));
    browser(S, 'fill', `#site-styles ${q}`, text); browser(S, 'press', 'Enter'); await pause(400);
    return { before, after: evalJs(S, READ(q, row)) };
  };
  const ok = ({ before, after }, words) => !!before.v && after.v === before.v && after.swatch === before.swatch && after.depth === before.depth && after.focus
    && after.role === 'alert' && after.tied && words.every((w) => after.say?.includes(w)) && /\bstays? /.test(after.say);
  const hex = await refuse('input[data-cformat="Hex"]', '.ss-hex', 'abc');
  evalJs(S, `(() => { document.querySelector('#site-styles [data-cformat-open]').click(); return 1; })()`); await pause(150);
  evalJs(S, `(() => { document.querySelector('#site-styles [data-cformat-pick="RGB"]').click(); return 1; })()`); await pause(250);
  const red = await refuse('input[data-cformat="RGB"][aria-label="Red"]', '.ss-hex', 'x');
  browser(S, 'click', '#site-styles .ss-back'); await pause(300);
  evalJs(S, `(() => { document.querySelector('#site-styles .ss-back, #site-styles [data-ss-back]')?.click(); return 1; })()`); await pause(300);
  browser(S, 'click', '[aria-label="Open Forms style disclosure"]'); await pause(300);
  const thick = await refuse('[data-ss-fthickin]', '.ss-fline', 'abc');
  add('Edit Palette Hex "abc", Red "x" and Forms\' Border Thickness "abc", each + Enter: the value stays and a role=alert line under the box says what it takes',
    ok(hex, ['Hex takes', '#', hex.before.v]) && ok(red, ['0 to 255', red.before.v]) && ok(thick, ['Border Thickness takes', thick.before.v]),
    JSON.stringify({ hex, red, thick }));
};
