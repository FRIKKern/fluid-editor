// A step of the Undo or Redo history pointed at (ours, not read on the oracle): the canvas draws the page as it would be after
// taking the steps up to that row (draw(model)), under a small banner 'Showing before Moved Pricing down', and the section the
// step changed is scrolled into view. hide() draws the page as it is again (redraw()) at the scroll it had; the model and the
// Undo and Redo stacks are never touched. The history menu (step-labels.js undoHistoryMenu) calls show and hide.
import { changedParts } from './undo-reveal.js';

export function stepPreview({ draw, redraw, current, canvas, win, sectionEl }) {
  const banner = document.createElement('div');
  Object.assign(banner, { id: 'step-preview-banner', hidden: true });
  banner.setAttribute('role', 'status');
  banner.style.cssText = 'position:fixed;z-index:29;transform:translateX(-50%);padding:6px 12px;border-radius:4px;background:rgba(14,14,14,.86);color:#fff;font:12px/1.2 "Helvetica Neue",Helvetica,Arial,sans-serif;pointer-events:none;white-space:nowrap;max-width:60vw;overflow:hidden;text-overflow:ellipsis';
  document.body.append(banner);
  let showing = null, scroll = null;
  const hide = () => {
    if (showing == null) return;
    showing = null; banner.hidden = true; redraw();
    const w = win?.();
    if (w && scroll) w.scrollTo({ left: scroll[0], top: scroll[1], behavior: 'instant' });
    scroll = null;
  };
  // json: the page after the steps up to the row, as the stack keeps it; words: the banner's text.
  const show = (json, words) => {
    if (typeof json !== 'string') { hide(); return; }
    if (showing === json) { banner.textContent = words; return; }
    let m;
    try { m = JSON.parse(json); } catch { hide(); return; }
    if (!m?.sections) { hide(); return; }
    const w = win?.();
    if (showing == null && w) scroll = [w.scrollX, w.scrollY];
    showing = json; draw(m);
    banner.textContent = words; banner.hidden = false;
    const r = (canvas || document.body).getBoundingClientRect();
    banner.style.left = `${Math.round(r.left + r.width / 2)}px`; banner.style.top = `${Math.round(Math.max(r.top, 0) + 10)}px`;
    // The section shown changed: the first one drawn that differs from the page now.
    const now = current?.(), sid = now && changedParts(now, m).sids[0];
    const el = sid && sectionEl?.(sid);
    if (el && w) {
      const q = el.getBoundingClientRect();
      if (q.bottom <= 0 || q.top >= w.innerHeight) el.scrollIntoView({ block: q.height > w.innerHeight ? 'start' : 'center', behavior: 'instant' });
    }
  };
  return { show, hide, banner };
}
