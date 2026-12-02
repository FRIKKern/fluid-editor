// A published video's Loop switch (ours, as video sites offer one: not read on the oracle). Full controls' Settings
// menu gets a Loop row under Copy link (video-time-link.js), a tick (menuitemcheckbox, aria-checked), and the right
// press menu gets the same row. On, the video plays again from its start, its Start at when trimmed (video-trim.js),
// instead of ending on its end screen (video-end.js skips a looping video); off, it ends as before. A video the owner
// set to Loop shows the row ticked and greyed. The choice lasts for that video for the visit, not kept. The video's
// description reads Looping while on, and a polite line says so. The canvas and Preview keep their menus as they are.
// The page and Export HTML run it as VIDEO_LOOP_SCRIPT, appended to VIDEO_TIME_LINK_SCRIPT, so it names nothing outside
// itself but the function it is handed.

// The row: on, the visitor's choice; owner, the owner's Loop (ticked, and greyed so a press changes nothing).
export const loopRowHtml = (on, owner) => `<button type="button" role="menuitemcheckbox" class="vp-row" data-vp-loop aria-checked="${on || owner ? 'true' : 'false'}"${owner ? ' aria-disabled="true"' : ''}>Loop</button>`;

export function bindVideoLoop(document, loopRowHtml) {
  const win = document.defaultView;
  // The editor's canvas and its Preview run in the frame #site-frame: they keep their menus.
  if (win.frameElement?.id === 'site-frame') return;
  const chosen = new Set();
  const playerOf = (t) => t?.closest?.('.native-video-player');
  const keyOf = (v) => v?.closest('.sqs-block-video')?.id || v?.getAttribute('src') || '';
  const on = (v) => v?.dataset.vpLoop === '1';
  const owner = (v) => !!v?.loop && !on(v);
  const set = (v, yes) => {
    if (yes) { v.dataset.vpLoop = '1'; v.loop = true; v.setAttribute('aria-description', 'Looping'); chosen.add(keyOf(v)); }
    else { delete v.dataset.vpLoop; v.loop = false; v.removeAttribute('aria-description'); chosen.delete(keyOf(v)); }
  };
  // A video drawn again keeps the visitor's choice.
  const keep = (v) => { if (v && !v.loop && chosen.has(keyOf(v))) set(v, true); };
  const fresh = (row, v) => {
    const html = loopRowHtml(on(v), owner(v)), box = document.createElement('div');
    box.innerHTML = html;
    const next = box.firstElementChild;
    for (const a of ['aria-checked', 'aria-disabled']) { if (next.hasAttribute(a)) row.setAttribute(a, next.getAttribute(a)); else row.removeAttribute(a); }
  };

  // The Settings row, last under Copy link; put in when missing (the page may be drawn again).
  const rowOf = (p) => {
    const home = p?.querySelector('.vp-home');
    if (!home) return null;
    let row = home.querySelector('[data-vp-loop]');
    if (!row) { home.insertAdjacentHTML('beforeend', loopRowHtml(false, false)); row = home.lastElementChild; }
    if (row !== home.lastElementChild) home.append(row);
    const v = p.querySelector('video');
    keep(v); fresh(row, v);
    return row;
  };
  for (const p of document.querySelectorAll('.native-video-player')) rowOf(p);
  // Opening Settings: the row is there before the menu focuses its first row.
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-vp="settings"]')) rowOf(playerOf(e.target)); }, true);
  document.addEventListener('play', (e) => { if (e.target?.tagName === 'VIDEO') keep(e.target); }, true);

  // The polite line.
  let said = null;
  const say = (text) => {
    if (!said?.isConnected) { said = document.createElement('span'); said.className = 'vp-said'; said.setAttribute('aria-live', 'polite'); said.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap'; document.body.append(said); }
    said.textContent = ''; setTimeout(() => { said.textContent = text; }, 50);
  };

  // The right press menu (video-time-link.js) gets the row too, for the player pressed last.
  let pick = null;
  for (const k of ['contextmenu', 'pointerdown']) document.addEventListener(k, (e) => { const p = playerOf(e.target); if (p) pick = p; }, true);
  new win.MutationObserver((list) => {
    for (const r of list) for (const n of r.addedNodes) {
      if (!n.classList?.contains('vp-ctx') || !pick || n.querySelector('[data-vp-loop]')) continue;
      const v = pick.querySelector('video');
      if (!v) continue;
      keep(v);
      n.insertAdjacentHTML('beforeend', loopRowHtml(on(v), owner(v)));
      const b = n.getBoundingClientRect();
      if (b.bottom > win.innerHeight) n.style.top = `${Math.max(0, win.innerHeight - b.height)}px`;
    }
  }).observe(document.body, { childList: true });

  // A press on the row: the tick flips, and the menu stays open.
  document.addEventListener('click', (e) => {
    const row = e.target.closest?.('[data-vp-loop]');
    if (!row) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const v = (playerOf(row) || pick)?.querySelector('video');
    if (!v || owner(v)) return;
    set(v, !on(v));
    fresh(row, v);
    say(on(v) ? 'Looping' : 'Loop off');
  }, true);
}
export const VIDEO_LOOP_SCRIPT = `(${bindVideoLoop})(document, ${loopRowHtml});`;
