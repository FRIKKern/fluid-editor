// Drag a section by its grip (ours, not read on the oracle). The grip sits at the card's left, left of the lock, so
// both stay above Edit Section's panel, which opens over the card 49 under Edit Section (U9). Past 3px a press
// on it lifts the section: a blue line marks the gap it will land in, the canvas scrolls by itself near its top and bottom
// edges, and the let go moves the section there in one undo step (move(from, to)), as Move Up and Move Down do one place at a
// time. Escape or a cancelled pointer puts it back with no step; a drop in its own place changes nothing. Focused, the grip
// takes ArrowUp and ArrowDown as Move Up and Move Down (key(act)). Not drawn in Mobile view nor on the footer (section-chrome.js).
export const SECTION_GRIP_LABEL = 'Drag to move section';

// tops: each section's top in model order, then the last one's bottom (n + 1 numbers). The slot is the gap the pointer's y
// falls in, 0 above the first section to n below the last: above a section's middle is the gap over it.
export function slotAt(tops, y) {
  for (let i = 0; i + 1 < tops.length; i++) if (y < (tops[i] + tops[i + 1]) / 2) return i;
  return Math.max(0, tops.length - 1);
}
// The index the section at from takes when dropped in a slot: the gaps on either side of it both leave it where it is.
export const slotTo = (from, slot) => (slot > from ? slot - 1 : slot);

const DOTS = [8, 12, 16].flatMap((y) => [9, 15].map((x) => `<circle cx="${x}" cy="${y}" r="1.6"/>`)).join('');
export const sectionGripHtml = () => `<div class="sc-grip" data-sc-grip role="button" tabindex="0" aria-label="${SECTION_GRIP_LABEL}" title="${SECTION_GRIP_LABEL}" aria-keyshortcuts="ArrowUp ArrowDown" style="position:absolute;left:-80px;top:6px;width:32px;height:32px;box-sizing:border-box;display:grid;place-items:center;border:1px solid #e7e7e7;border-radius:6px;background:#fff;color:#313131;box-shadow:0 6px 24px rgba(0,0,0,.12);cursor:grab;touch-action:none"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${DOTS}</svg></div>`;

// Auto-scroll as a block drag does (editor.js, G7): 10px steps every 70ms within 60px of the canvas's bottom, 40px of its top.
const EDGE_BOTTOM = 60, EDGE_TOP = 40, STEP = 10, EVERY = 70, LIFT = 3;

export function bindSectionDrag({ chrome, stage, frame, sid: current, order, el, held, move, key }) {
  chrome.addEventListener('keydown', (e) => {
    if (!e.target.closest?.('.sc-grip') || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault(); e.stopPropagation();
    key(e.key === 'ArrowUp' ? 'up' : 'down');
  });
  chrome.addEventListener('pointerdown', (e) => {
    if (!e.target.closest?.('.sc-grip') || e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const sid = current(), ids = order(), from = ids.indexOf(sid);
    if (from < 0 || held(sid)) return;
    const win = frame.contentWindow;
    try { chrome.setPointerCapture(e.pointerId); } catch { /* a pointer already gone */ }
    const line = document.createElement('div');
    line.className = 'sc-drop-line';
    line.style.cssText = 'position:absolute;height:3px;margin-top:-1.5px;background:#4894ff;border-radius:2px;pointer-events:none;z-index:40';
    const y0 = e.clientY;
    let y = y0, slot = from, live = false, timer = 0;
    const draw = () => {
      const rs = ids.map((id) => el(id)?.getBoundingClientRect());
      if (rs.some((r) => !r)) return;
      const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect();
      const tops = [...rs.map((r) => r.top), rs.at(-1).bottom];
      slot = slotAt(tops, y - fr.top);
      line.hidden = slotTo(from, slot) === from;
      const top = Math.min(Math.max(tops[slot], 0), fr.height);
      Object.assign(line.style, { left: `${fr.left - st.left + rs[0].left}px`, width: `${rs[0].width}px`, top: `${fr.top - st.top + top}px` });
    };
    const tick = () => {
      timer = 0;
      const fy = y - frame.getBoundingClientRect().top, h = win.innerHeight;
      const dir = fy >= h - EDGE_BOTTOM ? 1 : fy <= EDGE_TOP ? -1 : 0;
      if (!live || !dir) return;
      const was = win.scrollY;
      win.scrollBy(0, dir * STEP);
      draw();
      if (win.scrollY !== was) timer = setTimeout(tick, EVERY);
    };
    const onMove = (ev) => {
      y = ev.clientY;
      if (!live) {
        if (Math.abs(y - y0) <= LIFT) return;
        live = true; stage.append(line);
      }
      ev.preventDefault();
      draw();
      if (!timer) tick();
    };
    const on = [[window, 'pointermove', onMove], [window, 'pointerup', () => end(true)], [window, 'pointercancel', () => end(false)], [window, 'keydown', esc], [win, 'keydown', esc]];
    function esc(ev) {
      if (ev.key !== 'Escape') return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      end(false);
    }
    function end(drop) {
      for (const [o, t, f] of on) o?.removeEventListener(t, f, true);
      clearTimeout(timer); timer = 0;
      line.remove();
      try { chrome.releasePointerCapture(e.pointerId); } catch { /* already released */ }
      const to = slotTo(from, slot);
      if (drop && live && to !== from) move(from, to);
    }
    for (const [o, t, f] of on) o?.addEventListener(t, f, true);
  });
}
