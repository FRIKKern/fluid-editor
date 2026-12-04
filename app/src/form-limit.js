// A Text or Text Area field's Character Limit (ours, inferred: not read on the oracle). An empty box means no limit,
// else a whole number from 1 to 5000. The published control takes no more than that many characters (maxlength, and the
// page script cuts what a paste or a script put past it) and shows '12 / 200' under itself as the visitor types. The
// count is hidden from screen readers; a status line reads 'N characters left' when the count crosses to 20 or fewer
// left (a paste may jump past 20) and 'Character limit reached' at the limit. The canvas draws the counter at
// 0 / <limit>; only the published page and Preview run the script.
import { FORM_NUMBER_SCRIPT } from './form-number-format.js';

export const LIMIT_KEY = 'limit';
const LIMIT_KINDS = ['text', 'textarea'];
const MAX = 5000;

// The field's limit as a number, or 0 when it has none or its kind takes none.
export const limitOf = (f) => (LIMIT_KINDS.includes(f.kind || 'text') && f.limit ? Number(f.limit) : 0);
export const limitAttr = (f) => (limitOf(f) ? ` maxlength="${limitOf(f)}"` : '');
// Under the control: the visible count, then the status line a screen reader hears.
export const limitCountHtml = (f) => (limitOf(f) ? `<p class="form-count" aria-hidden="true" data-limit="${limitOf(f)}">0 / ${limitOf(f)}</p><span class="form-count-say fe-sr" role="status"></span>` : '');
// The view's row, under Placeholder, drawn with the view's own typed-box row.
export const limitRowHtml = (f, line) => (LIMIT_KINDS.includes(f.kind || 'text') ? line('Character Limit', LIMIT_KEY, 'No limit', f.limit) : '');

// A typed limit: an empty box is no limit; a whole number from 1 to 5000 is kept. Anything else is refused (false),
// and the box takes the old value back.
export function writeLimit(f, v) {
  const s = String(v ?? '').trim();
  if (!s) { delete f.limit; return true; }
  if (!/^\d+$/.test(s) || Number(s) < 1 || Number(s) > MAX) return false;
  f.limit = String(Number(s));
  return true;
}

// The page's counters. Written into the page as text, so it keeps everything it uses inside itself.
export function bindFormLimit(doc) {
  const win = doc.defaultView;
  if (win.__formLimit) return;
  win.__formLimit = true;
  const update = (e) => {
    const c = e.target;
    if (!c || !c.matches || !c.matches('input, textarea')) return;
    const item = c.closest('.form-item'), n = item && item.querySelector(':scope > .form-count');
    if (!n) return;
    const max = Number(n.dataset.limit);
    if (c.value.length > max) c.value = c.value.slice(0, max);
    const left = max - c.value.length, say = n.nextElementSibling;
    n.textContent = `${c.value.length} / ${max}`;
    if (!say) return;
    // Spoken once on crossing to 20 or fewer left, so a paste from 30 left to 5 left is heard too, and once at 0.
    const was = say.dataset.at ? Number(say.dataset.at) : max;
    if (was !== left && left === 0) say.textContent = 'Character limit reached';
    else if (was !== left && left > 0 && left <= 20 && was > 20) say.textContent = `${left} character${left === 1 ? '' : 's'} left`;
    say.dataset.at = String(left);
  };
  doc.addEventListener('input', update);
  doc.addEventListener('change', update);
}
// A Number's and a Currency's grouped value (form-number-format.js) rides along.
export const FORM_LIMIT_SCRIPT = `(${bindFormLimit})(document);${FORM_NUMBER_SCRIPT}`;
