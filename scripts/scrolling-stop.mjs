// scrolling-check's rows for stopping the moving text on a published page (WCAG 2.2.2; scout 8, slice 9; ours, the oracle's
// block has no stop). The saved page of the pages part, Pause on hover off, at 1440 and 390: real Tab presses reach the
// block, named "Pause scrolling text" with a visible ring that stays inside its box; Space holds the words (named "Play
// scrolling text", the page does not scroll) and Space again moves them on; a real mouse press holds them and the next
// one moves them on. Under reduced motion (emulated as the page opens) the block starts held, named "Play scrolling
// text", and a press plays it.
import { cdp } from './lib/cmux.mjs';

// The words' start offset over 0.8 s by animation frame: px a second, as the pages part's pageWave reads it.
const RATE = `(async () => { const m = document.querySelector('.marquee'), tp = m && m.querySelector('textPath'); if (!tp) return JSON.stringify(null);
  const mm = [], t0 = performance.now(); await new Promise((res) => { const tick = () => { mm.push([performance.now() - t0, Number(tp.getAttribute('startOffset'))]); if (performance.now() - t0 < 800) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
  let T = 0, D = 0; for (let i = 1; i < mm.length; i++) { const dv = mm[i][1] - mm[i - 1][1]; if (Math.abs(dv) < 50) { T += mm[i][0] - mm[i - 1][0]; D += dv; } }
  return JSON.stringify(T ? Math.abs(D / T * 1000) : 0); })()`;
// The block as a button: its name, role, whether it has the focus, its ring (inside its box), the page's scroll and a
// point on it for a press.
const READ = `(() => { const m = document.querySelector('.marquee'), a = document.activeElement, s = m && getComputedStyle(m), r = m?.getBoundingClientRect();
  return JSON.stringify(m && { name: m.getAttribute('aria-label'), role: m.getAttribute('role'), tab: m.tabIndex, focused: a === m,
    ring: a === m && m.matches(':focus-visible') && s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2 && parseFloat(s.outlineOffset) <= -parseFloat(s.outlineWidth),
    scrollY: Math.round(scrollY), at: [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)], inView: r.top >= 0 && r.bottom <= innerHeight }); })()`;

export async function stopRows({ qs, add, pause, mouse, browser, goto, viewport, evalJs, S, BASE, KEY }) {
  // The saved model with Pause on hover off: a hover or the focus would hold the words anyway.
  qs(`const m = JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})); for (const s of m.sections) for (const b of s.blocks) if (b.type === 'scrolling') b.pauseHover = false; localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(m)); return 'true';`);
  const rate = () => evalJs(S, RATE); // evalJs gives the parsed value
  const read = () => evalJs(S, READ);
  for (const w of [1440, 390]) {
    const h = w < 768 ? 844 : 900;
    viewport(S, w, h);
    goto(S, `${BASE}/page.html?saved`); await pause(1500);
    mouse(S, 'move', 2, 2); await pause(100);
    // Tab from the top of the page until the focus is on the block (at most 40 presses).
    let tabs = 0;
    for (; tabs < 40 && !read()?.focused; tabs++) { browser(S, 'press', 'Tab'); await pause(60); }
    const f = read(), moving = rate();
    add(`Stop ${w}: Tab reaches the scrolling text, a button named Pause scrolling text, with a ring inside it`,
      !!f?.focused && f.role === 'button' && f.name === 'Pause scrolling text' && f.ring && moving > 50, JSON.stringify({ tabs, f, moving }));
    browser(S, 'press', 'Space'); await pause(300);
    const held = read(), heldRate = rate();
    add(`Stop ${w}: Space holds the words, named Play scrolling text, the page stays`,
      held?.name === 'Play scrolling text' && held.focused && heldRate < 1 && held.scrollY === f?.scrollY, JSON.stringify({ held, heldRate }));
    browser(S, 'press', 'Space'); await pause(300);
    const on = read(), onRate = rate();
    add(`Stop ${w}: Space again moves them on, named Pause scrolling text`, on?.name === 'Pause scrolling text' && onRate > 50, JSON.stringify({ on, onRate }));
    // A real mouse press on the block, then another.
    const at = on?.at || [0, 0], click = async () => { mouse(S, 'move', at[0], at[1]); await pause(60); mouse(S, 'down', at[0], at[1], { buttons: 1 }); await pause(40); mouse(S, 'up', at[0], at[1]); await pause(300); };
    await click();
    const pressed = read(), pressedRate = rate();
    await click();
    const again = read(), againRate = rate();
    add(`Stop ${w}: a press holds the words, the next press moves them on`,
      pressed?.name === 'Play scrolling text' && pressedRate < 1 && again?.name === 'Pause scrolling text' && againRate > 50, JSON.stringify({ pressed, pressedRate, again, againRate }));
    mouse(S, 'move', 2, 2);
    // Reduced motion, the page opened under it: held from the start, and a press (the block's click) plays it.
    const reduced = JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-reduced-motion', value: 'reduce' }], url: `${BASE}/page.html?saved`,
      js: `(async () => { await new Promise((r) => setTimeout(r, 1200)); const m = document.querySelector('.marquee'); const first = ${READ}; const still = await ${RATE};
        m?.click(); await new Promise((r) => setTimeout(r, 300)); return JSON.stringify({ first: JSON.parse(first), still: JSON.parse(still), after: JSON.parse(${READ}), plays: JSON.parse(await ${RATE}) }); })()` }));
    add(`Stop ${w}: under reduced motion it starts held, named Play scrolling text, and a press plays it`,
      reduced.first?.name === 'Play scrolling text' && reduced.still < 1 && reduced.after?.name === 'Pause scrolling text' && reduced.plays > 50, JSON.stringify(reduced));
  }
  viewport(S, 1600, 1000);
}
