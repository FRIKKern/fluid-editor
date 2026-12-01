// A Date field's Earliest date, Latest date and No weekends (ours, inferred: not read on the oracle). Each date is none,
// 'today', { days: n } (n days from today) or a fixed 'YYYY-MM-DD'. The field carries them as data-earliest and
// data-latest ('today', '+n' or the date) and data-weekdays; the page script works out min and max on the visitor's own
// day when the page opens, so Today is never a stored date, and names a date outside them or on a weekend under the
// field (form-errors.js, in the page's language): 'Pick a date on or after 3 Dec 2026.', 'Pick a weekday.'.
// The canvas draws the field as before; only the published page, Preview and Export HTML run the script.
export const DATE_BOUNDS = ['earliest', 'latest'];
const ISO = /^\d{4}-\d\d-\d\d$/;

// A rule as the view's box shows it.
const shown = (r) => (r === 'today' ? 'Today' : r && typeof r === 'object' ? `in ${r.days} day${r.days === 1 ? '' : 's'}` : r);
const ROW_NOTE = 'Today, a number of days such as in 2 days, or a date such as 2026-12-24. The latest date is never before the earliest.';
// The view's rows, drawn with the view's own typed-box row, and the No weekends switch.
export const dateRowsHtml = (f, line) => `${line('Earliest date', 'earliest', 'None', shown(f.earliest))}${line('Latest date', 'latest', 'None', shown(f.latest))}<div class="bp-ff-note" data-ff-date-note aria-live="polite">${ROW_NOTE}</div><div class="sp-row bp-ff-sw"><span class="sp-label">No weekends</span><label class="sp-switch"><input type="checkbox" aria-label="No weekends" data-ff-set="weekdays"${f.weekdays ? ' checked' : ''}><span aria-hidden="true"></span></label></div>`;

// The published control's own attributes.
const attr = (r) => (r === 'today' ? 'today' : r && typeof r === 'object' ? `+${Number(r.days)}` : String(r).replace(/[^\d-]/g, ''));
export const dateAttrs = (f) => `${f.earliest ? ` data-earliest="${attr(f.earliest)}"` : ''}${f.latest ? ` data-latest="${attr(f.latest)}"` : ''}${f.weekdays ? ' data-weekdays' : ''}`;

// The field's min and max on the day today ('YYYY-MM-DD', or a Date read on its own local day). Written into the page as
// text, so it keeps everything it uses inside itself.
export function dateLimits(f, today) {
  const p = (n) => String(n).padStart(2, '0');
  const t = typeof today === 'string' ? today : `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`;
  const at = (r) => {
    if (r === 'today') return t;
    if (r && typeof r === 'object') return new Date(Date.parse(`${t}T00:00:00Z`) + r.days * 864e5).toISOString().slice(0, 10);
    return /^\d{4}-\d\d-\d\d$/.test(r || '') ? r : null;
  };
  const out = {}, min = at(f.earliest), max = at(f.latest);
  if (min) out.min = min;
  if (max) out.max = max;
  return out;
}

// What is wrong with a picked date: 'early', 'late', 'weekday', or null. An empty or partial value is the browser's to
// name. Written into the page as text beside dateLimits (FORM_DATE_SCRIPT).
export function dateError(value, f, today) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value || '')) return null;
  const { min, max } = dateLimits(f, today);
  if (min && value < min) return 'early';
  if (max && value > max) return 'late';
  const d = new Date(`${value}T00:00:00Z`).getUTCDay();
  return f.weekdays && (d === 0 || d === 6) ? 'weekday' : null;
}

// A typed rule from the view's box: empty is none; 'today', 'in 2 days', '2' or '+2' (up to ten years), or a real date.
// A Latest before the Earliest, or anything else, is refused: why it was, else ''.
const parse = (v) => {
  const s = String(v ?? '').trim().toLowerCase();
  if (!s) return { none: true };
  if (s === 'today') return { r: 'today' };
  const m = s.match(/^(?:in\s+|\+)?(\d{1,4})(?:\s+days?)?$/);
  if (m && Number(m[1]) <= 3650) return { r: { days: Number(m[1]) } };
  if (ISO.test(s) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s)) return { r: s };
  return null;
};
// Today and day counts are compared on any one day: both move with it.
const order = (lo, hi) => {
  const day = (r) => (r === 'today' ? 0 : typeof r === 'object' ? r.days : null);
  if (day(lo) != null && day(hi) != null) return day(lo) <= day(hi);
  if (day(lo) == null && day(hi) == null) return lo <= hi;
  return true; // a fixed date against a moving one: the page names what falls outside on the day
};
export function dateBoundWhy(f, key, v) {
  const got = parse(v);
  if (!got) return 'Type Today, a number of days such as in 2 days, or a date such as 2026-12-24.';
  if (got.none) return '';
  const lo = key === 'earliest' ? got.r : f.earliest, hi = key === 'latest' ? got.r : f.latest;
  return lo && hi && !order(lo, hi) ? 'The latest date cannot be before the earliest date.' : '';
}
export function writeDateBound(f, key, v) {
  if (dateBoundWhy(f, key, v)) return false;
  const got = parse(v);
  if (got.none) delete f[key]; else f[key] = got.r;
  return true;
}
// What the box shows once left: the kept rule.
export const dateBoundShown = (f, key) => shown(f[key]) ?? '';
export const dateRowNote = ROW_NOTE;

// The page's pickers: min and max on the visitor's day as the page opens (and as a newer Save draws it again), and a
// custom validity while a picked date is outside them or on a weekend, which form-errors.js words under the field.
export function bindFormDates(doc, dateLimits, dateError) {
  const win = doc.defaultView;
  if (win.__formDates) return;
  win.__formDates = true;
  const SEL = 'input[type=date][data-earliest], input[type=date][data-latest], input[type=date][data-weekdays]';
  const today = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const rule = (s) => (s == null ? undefined : s[0] === '+' ? { days: Number(s.slice(1)) } : s);
  const ruleOf = (c) => ({ earliest: rule(c.dataset.earliest), latest: rule(c.dataset.latest), weekdays: c.dataset.weekdays != null });
  const judge = (c) => {
    const k = dateError(c.value, ruleOf(c), today());
    if (k) c.dataset.feDate = k; else delete c.dataset.feDate;
    c.setCustomValidity(k || '');
  };
  const mark = () => {
    for (const c of doc.querySelectorAll(SEL)) {
      const { min, max } = dateLimits(ruleOf(c), today());
      if (min) c.min = min;
      if (max) c.max = max;
      judge(c);
    }
  };
  mark();
  new win.MutationObserver((list) => { if (list.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches(SEL) || n.querySelector(SEL))))) mark(); }).observe(doc.documentElement, { childList: true, subtree: true });
  // Capturing, so the field's line (form-errors.js, as the event bubbles) reads the new validity.
  const follow = (e) => { if (e.target.matches?.(SEL)) judge(e.target); };
  doc.addEventListener('input', follow, true);
  doc.addEventListener('change', follow, true);
}
export const FORM_DATE_SCRIPT = `(function(){var dateLimits=${dateLimits};var dateError=${dateError};(${bindFormDates})(document,dateLimits,dateError)})();`;
