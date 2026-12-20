// The text bar from the keyboard while writing (J14). Ours, not read on the oracle. Alt+F10 in a Text being written focuses the
// first button of its bar that is on (Text Style); the text's selection stays, as the text is in the page's frame. ArrowLeft and
// ArrowRight go round the bar's buttons that are on, Home and End go to the first and the last; Enter or Space presses one, as a
// press does. A mark toggle gives the focus back to the text itself (applyFormat); a menu's button keeps it when the bar is drawn
// again. Escape gives the focus back to the text with the same selection (`back`). Modelled on bar-keys.js.
import { textSymbols } from './text-symbols.js';
const on = (bar) => [...bar.querySelectorAll('.tx-row button[data-fmt]')].filter((b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true' && b.getClientRects().length);
// Keys that would reach the editor's own text keys stay in the bar.
const HELD = new Set(['Enter', ' ', 'ArrowUp', 'ArrowDown', 'Backspace', 'Delete']);

export function textBarKeys({ bar, back }) {
  const doc = bar.ownerDocument;
  const go = (b) => b?.focus({ preventScroll: true });
  // Leave the page and the caret still. Only More's scrollable rows should follow focus.
  bar.addEventListener('focusin', (e) => {
    const row = e.target.closest('.tx-row');
    if (!row || row.scrollHeight <= row.clientHeight) return;
    const box = row.getBoundingClientRect(), tool = e.target.getBoundingClientRect();
    if (tool.top < box.top) row.scrollTop += tool.top - box.top;
    else if (tool.bottom > box.bottom) row.scrollTop += tool.bottom - box.bottom;
  });
  bar.addEventListener('keydown', (e) => {
    // The Custom color handles and the Hex and Alpha fields keep their own keys.
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !e.target.closest?.('button')) return;
    const list = on(bar), n = list.length, at = list.indexOf(doc.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); back(); }
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && n && at >= 0) {
      e.preventDefault();
      go(list[(at + (e.key === 'ArrowRight' ? 1 : -1) + n) % n]);
    } else if ((e.key === 'Home' || e.key === 'End') && n && at >= 0) { e.preventDefault(); go(list[e.key === 'Home' ? 0 : n - 1]); }
    else if (!HELD.has(e.key)) return;
    e.stopPropagation();
  });
  // After the editor's own click: a key press (detail 0) that drew the bar again leaves the focus on the same button. A press
  // that gave the text the focus (a mark toggle) leaves it there.
  bar.addEventListener('click', (e) => {
    const act = e.target.closest?.('.tx-row button[data-fmt]')?.dataset.fmt;
    const a = doc.activeElement;
    if (e.detail !== 0 || !act || (a && a !== doc.body && a.isConnected)) return;
    go(bar.querySelector(`.tx-row button[data-fmt="${act}"]`) || on(bar)[0]);
  });
  textSymbols({ bar, back }); // Special Characters' popover, after the clicks above (text-symbols.js)
  return {
    open() { go(on(bar)[0]); },
  };
}
