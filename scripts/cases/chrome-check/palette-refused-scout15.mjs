// Scout 15 slice 5: Edit Palette's colour boxes put a refused entry back without a word, where every other Site Styles box
// says why in a role=alert line (scout 9's sayUnder). At 1440, by real keys: "abc" in Hex and Enter, then "x" in Red (RGB)
// and Enter, then "abc" in Forms' Border Thickness and Enter. Each time the value and the swatch stay, no undo step is
// added, the focus stays in the box, and a role=alert line right under the box's row says what the box takes and what it
// stays, tied to the box by aria-describedby.
// Then the theme colour pop-up's Alpha box (Site Styles ▸ Colors ▸ Light 1 ▸ the first row ▸ Custom color), which refused
// without a word: at 1440 and at 390, by real keys, "abc" stays 100%, 150 becomes 100% and 40 becomes 40%. The same line
// shows under the format row, the focus stays, the line is whole inside the pop-up and the window, its colour is the same under
// prefers-color-scheme: dark, and the pop-up's other parts keep their places in it (each one's box, measured before and
// after, is logged as "MEASURED").
import { BASE } from '../../lib/base.mjs';
import { cdp } from '../../lib/cmux.mjs';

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

  // The theme colour pop-up's Alpha box, at 1440 and at 390, each in a fresh editor.
  const PARTS = ['.ss-map', '.ss-circles-6', '.ss-hue', '.ss-alpha', '.ss-hex', '.ss-format', 'input[data-calpha-in]'];
  const AREAD = `(() => { const P = document.getElementById('ss-dot-pop'), box = P.querySelector('input[data-calpha-in]'), say = P.querySelector(':scope > .typed-say');
    const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10); };
    const p = R(P), at = (e) => { const r = R(e); return [r[0] - p[0], r[1] - p[1], r[2] - p[0], r[3] - p[1]].map((v) => Math.round(v * 10) / 10); };
    const parts = Object.fromEntries(${JSON.stringify(PARTS)}.map((k) => [k, P.querySelector(k) ? at(P.querySelector(k)) : null]));
    const sr = say ? R(say) : null, hit = sr && document.elementFromPoint(sr[0] + 20, (sr[1] + sr[3]) / 2);
    return JSON.stringify({ open: !P.hidden, v: box?.value ?? null, focus: !!box && document.activeElement === box, say: say?.textContent ?? null, role: say?.getAttribute('role') ?? null,
      tied: !!say?.id && box?.getAttribute('aria-describedby') === say.id, color: say ? getComputedStyle(say).color : null, pop: p, line: sr, lineIn: say ? at(say) : null, parts, view: [innerWidth, innerHeight],
      hit: !!hit && (hit === say || say.contains(hit)), depth: fe.undoDepth }); })()`;
  const ADARK = `(() => { const say = document.querySelector('#ss-dot-pop > .typed-say');
    return JSON.stringify({ dark: matchMedia('(prefers-color-scheme: dark)').matches, color: say ? getComputedStyle(say).color : null, shown: !!say && say.getClientRects().length > 0 }); })()`;
  const RED = 'rgb(196, 48, 43)';
  const alpha = {};
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    viewport(S, w, h);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    await pause(600);
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
    browser(S, 'click', '#site-styles-toggle'); await pause(600);
    for (const q of ['[data-ss-view="Colors"]', '[data-ss-theme="Light 1"]', '[data-ss-row="0"]', '#ss-dot-pop [data-dot-custom]']) {
      evalJs(S, `(() => { document.querySelector(${JSON.stringify(q)})?.click(); return 1; })()`); await pause(300);
    }
    const before = evalJs(S, AREAD);
    const type = async (text) => { browser(S, 'fill', '#ss-dot-pop input[data-calpha-in]', text); browser(S, 'press', 'Enter'); await pause(400); return evalJs(S, AREAD); };
    const abc = await type('abc');
    const dark = JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-color-scheme', value: 'dark' }], js: ADARK }));
    const over = await type('150'), ok = await type('40');
    alpha[w] = { before, abc, dark, over, ok };
    console.log(`MEASURED Alpha pop-up at ${w}x${h} (left, top, right, bottom; parts in the pop-up's own space): ${JSON.stringify({ before: { pop: before.pop, parts: before.parts }, abc: { pop: abc.pop, line: abc.line, lineIn: abc.lineIn, parts: abc.parts }, over: { pop: over.pop, line: over.line } })}`);
  }
  const same = (a, b) => PARTS.every((k) => !!a[k] && !!b[k] && a[k].every((v, i) => Math.abs(v - b[k][i]) <= 0.5));
  const told = (r, b, words) => r.open && r.focus && r.role === 'alert' && r.tied && r.color === RED && r.hit && words.every((w) => r.say?.includes(w))
    && same(r.parts, b.parts) && r.lineIn[1] >= b.parts['.ss-hex'][3] - 0.5 && r.lineIn[1] - b.parts['.ss-hex'][3] <= 8 && r.lineIn[3] <= r.pop[3] - r.pop[1] + 0.5
    && r.line[0] >= 0 && r.line[2] <= r.view[0] && r.line[3] <= r.view[1] && r.pop[3] <= r.view[1];
  const alphaOk = (A) => !!A && A.before.open && A.before.v === '100%' && !A.before.say
    && A.abc.v === '100%' && A.abc.depth === A.before.depth && told(A.abc, A.before, ['Alpha takes a number from 0% to 100%', 'it stays 100%'])
    && A.dark.dark && A.dark.shown && A.dark.color === RED
    && A.over.v === '100%' && told(A.over, A.before, ['Alpha is at most 100%', 'set to 100%'])
    && A.ok.v === '40%' && A.ok.focus && A.ok.say === null && same(A.ok.parts, A.before.parts);
  add('Site Styles theme colour pop-up Alpha "abc" + Enter stays 100%, 150 becomes 100% and 40 becomes 40%, at 1440 and 390: the focus stays in the box and a role=alert line under the format row, tied by aria-describedby, whole in the pop-up and the same red under dark, says it takes 0% to 100%; no other part of the pop-up moves',
    alphaOk(alpha[1440]) && alphaOk(alpha[390]), JSON.stringify(alpha));
};
