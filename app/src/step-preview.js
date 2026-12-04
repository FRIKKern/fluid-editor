// A row of the Undo or Redo history pointed at (ours, not read on the oracle): the canvas draws the page as it would be
// after taking back (or redoing) the steps up to that row, under a banner 'Showing before Moved Pricing down' ('Showing
// after' for Redo), and the section the step changed is scrolled into view. Nothing in the page or the stacks moves until
// a row is picked (step-labels.js); hide() draws the page as it is again, at the scroll it had.
import { changedParts } from './undo-reveal.js';
import { keepSectionInView } from './section-moves.js';

// preview(model): draws a model on the canvas, the model kept (the earlier-saves menu's, save-versions.js); unpreview(): the
// page as it is again. current(): the model now. win(): the canvas's window; sectionEl(sid): a section drawn in it.
export function stepPreview({ preview, unpreview, current, win, sectionEl, canvas }) {
  const banner = document.createElement('div');
  Object.assign(banner, { id: 'step-preview-banner', hidden: true });
  banner.setAttribute('role', 'status');
  banner.style.cssText = 'position:fixed;z-index:29;transform:translateX(-50%);padding:6px 12px;border-radius:4px;background:rgba(14,14,14,.86);color:#fff;font:12px/1.2 "Helvetica Neue",Helvetica,Arial,sans-serif;pointer-events:none;white-space:nowrap';
  document.body.append(banner);
  let showing = null, y = 0;
  const hide = () => {
    if (showing == null) return;
    showing = null; banner.hidden = true; unpreview();
    win()?.scrollTo({ top: y, behavior: 'instant' });
  };
  // n steps taken off stack (the undo or the redo stack, each entry the page as JSON) would give stack[length - n].
  const show = (side, stack, n, name) => {
    const json = stack[stack.length - n];
    if (!json) { hide(); return; }
    const key = `${side} ${n} ${stack.length}`;
    if (showing === key) return;
    let m;
    try { m = JSON.parse(json); } catch { hide(); return; }
    if (showing == null) y = win()?.scrollY ?? 0;
    showing = key; preview(m);
    const sid = changedParts(current(), m).sids[0] ?? changedParts(m, current()).sids[0];
    if (sid) keepSectionInView(sectionEl(sid), win());
    banner.textContent = `Showing ${side === 'redo' ? 'after' : 'before'} ${name}`; banner.hidden = false;
    const r = (canvas || document.body).getBoundingClientRect();
    banner.style.left = `${Math.round(r.left + r.width / 2)}px`; banner.style.top = `${Math.round(Math.max(r.top, 0) + 10)}px`;
  };
  return { show, hide };
}
