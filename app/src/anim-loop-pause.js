// Holding a Loop (ours, not read on the oracle). Both run in the exported file too (animations.js MOTION_SCRIPT), so they
// import nothing and read nothing from outside. startPageMotion's shown() pauses a loop that is hidden, off screen,
// held here or paused by the page's button, and lets the rest go on from where they held.

// A Loop row with Pause on hover (its Timing tab) holds while the pointer is over its block or the block holds the focus.
// It sets l.held and asks shown() again. Returns what takes the listeners off.
export function holdLoops(loops, shown) {
  const offs = [];
  for (const l of loops) {
    if (!l.a.hoverPause) continue;
    const el = l.el, st = { over: false, focus: false };
    const go = () => { l.held = st.over || st.focus; shown(); };
    const on = {
      pointerenter: () => { st.over = true; go(); },
      pointerleave: () => { st.over = false; go(); },
      focusin: () => { st.focus = true; go(); },
      focusout: (e) => { if (!el.contains(e.relatedTarget)) { st.focus = false; go(); } },
    };
    for (const [type, f] of Object.entries(on)) { el.addEventListener(type, f); offs.push(() => el.removeEventListener(type, f)); }
  }
  return () => offs.forEach((f) => f());
}

// The published page's Pause motion button (WCAG 2.2.2), as a moving Image Effect has its own (image-effect-pause.js): with
// any Loop or self-moving Image Effect on the page it sits at the bottom right, last in the Tab order. Pressed, every loop
// holds and every such effect holds its frame, and it reads Play motion; pressed again all go on. The choice is kept in the
// browser's session for the visit. Returns { paused, remove }; the caller runs shown() once when it starts paused.
export function motionButton(doc, loops, shown) {
  const win = doc.defaultView, KEY = 'fe-motion-paused', st = { paused: false, remove() {} };
  const effects = [...doc.querySelectorAll('.imageEffectContainer')].filter((b) => b.__pauseButton); // the moving ones
  if (!loops.length && !effects.length) return st;
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.className = 'fe-motion-toggle';
  btn.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:1000;padding:8px 14px;border:1px solid currentColor;border-radius:999px;background:#fff;color:#000;font:500 13px/1.2 system-ui,sans-serif;cursor:pointer';
  const set = (p, pressed) => {
    st.paused = p;
    btn.textContent = p ? 'Play motion' : 'Pause motion';
    if (pressed) try { if (p) win.sessionStorage.setItem(KEY, '1'); else win.sessionStorage.removeItem(KEY); } catch {}
    if (!pressed && !p) return; // a fresh start leaves each effect as its own button has it
    for (const box of effects) {
      box.dataset.paused = String(p);
      box.__pauseButton.setAttribute('aria-label', p ? 'Play' : 'Pause');
      box.__pauseButton.setAttribute('aria-pressed', String(p));
    }
    if (pressed) shown();
  };
  let was = false;
  try { was = win.sessionStorage.getItem(KEY) === '1'; } catch {}
  set(was, false);
  btn.addEventListener('click', () => set(!st.paused, true));
  doc.body.append(btn);
  st.remove = () => btn.remove();
  return st;
}
