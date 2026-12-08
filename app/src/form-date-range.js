// A Date field's Earliest date, Latest date and No weekends (ours, inferred: not read on the oracle). Each bound is none,
// 'today', { days: n } (n days from today) or a fixed 'YYYY-MM-DD'. The published input carries them as data-earliest,
// data-latest and data-weekdays; the page works them out on the visitor's day when it opens (FORM_DATE_SCRIPT), so
// 'Today' is never a stored date. form-errors.js words a date outside them under the field: 'Pick a date on or after
// 3 Dec 2026', 'Pick a date on or before …', 'Pick a weekday'. The date rules are written into the page as text.
// No imports: form-errors.js reads FORM_DATE_SCRIPT at load, and render.js imports form-errors.js.
const e = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const DATE_BOUNDS = ['earliest', 'latest'];
function isoDate(s) {
  if (typeof s !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s ? d : null;
}

// A bound as its box shows it: 'Today', 'in 2 days', '2026-12-03', or '' for none.
export const dateBoundText = (b) => (b === 'today' ? 'Today' : b && typeof b === 'object' ? `in ${b.days} day${b.days === 1 ? '' : 's'}` : b || '');

// The view's rows: two typed boxes, each with what it takes, and the No weekends switch.
export function dateRowsHtml(f, line) {
  const note = (t) => `<div class="bp-ff-note">${t}</div>`;
  const on = !!f.weekdays;
  return `${line('Earliest date', 'earliest', 'None', dateBoundText(f.earliest))}${note('Today, in 2 days, or a date like 2026-12-03.')}${line('Latest date', 'latest', 'None', dateBoundText(f.latest))}${note('Never before the Earliest date.')}<div class="sp-row bp-ff-sw"><span class="sp-label">No weekends</span><label class="sp-switch"><input type="checkbox" aria-label="No weekends" data-ff-set="weekdays"${on ? ' checked' : ''}><span aria-hidden="true"></span></label></div>`;
}

// The first and last day a visitor may pick on the day today ('YYYY-MM-DD'): { min, max }, each only when set.
export function dateLimits(f, today) {
  const at = (b) => {
    if (b === 'today') return isoDate(today) ? today : null;
    if (b && typeof b === 'object') {
      const d = isoDate(today), days = Number(b.days);
      if (!d || !Number.isInteger(days) || days < 0 || days > 9999) return null;
      d.setUTCDate(d.getUTCDate() + days);
      return d.getUTCFullYear() <= 9999 ? d.toISOString().slice(0, 10) : null;
    }
    return isoDate(b) ? b : null;
  };
  const out = {}, min = at(f.earliest), max = at(f.latest);
  if (min) out.min = min;
  if (max) out.max = max;
  return out;
}

// What is wrong with a picked day: 'early', 'late', 'weekday' (a Saturday or Sunday with No weekends on), or null.
export function dateError(value, f, today) {
  const day = isoDate(value);
  if (!day) return null;
  const { min, max } = dateLimits(f, today);
  if (min && value < min) return 'early';
  if (max && value > max) return 'late';
  const wd = day.getUTCDay();
  return f.weekdays && (wd === 0 || wd === 6) ? 'weekday' : null;
}

// A typed bound: empty is none; 'today'; 'in 2 days', '2 days' or '2'; or a real 'YYYY-MM-DD'. Anything else, or a
// Latest before the Earliest on today's day, is refused: false, and the box takes the old back.
export function writeDateBound(f, key, v, today = localDay(new Date())) {
  const s = String(v ?? '').trim().toLowerCase();
  if (!s) { delete f[key]; return true; }
  const n = s.match(/^(?:in\s+)?\+?(\d{1,4})(?:\s+days?)?$/);
  const b = s === 'today' || (n && Number(n[1]) === 0) ? 'today' : n ? { days: Number(n[1]) } : isoDate(s) ? s : null;
  if (!b) return false;
  const { min, max } = dateLimits({ ...f, [key]: b }, today);
  if (!(key === 'earliest' ? min : max) || (min && max && max < min)) return false;
  f[key] = b;
  return true;
}
const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The published input's bounds as attributes: 'today', '+2' or the date.
export function dateAttrs(f) {
  const at = (k) => { const b = f[k]; return b ? ` data-${k}="${e(b === 'today' ? 'today' : typeof b === 'object' ? `+${b.days}` : b)}"` : ''; };
  return `${at('earliest')}${at('latest')}${f.weekdays ? ' data-weekdays' : ''}`;
}

// On the published page: each bounded date input gets its min and max on the visitor's day, and a weekend day with No
// weekends on is held back (a custom validity form-errors.js words). It runs before form-errors.js's listeners (window,
// capture) so the field's validity is current when that reads it.
export function bindDateRange(doc, dateLimits, dateError) {
  const win = doc.defaultView;
  if (win.__feDates) return;
  win.__feDates = true;
  const SEL = 'input[type="date"][data-earliest], input[type="date"][data-latest], input[type="date"][data-weekdays]';
  const pad = (n) => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const bound = (s) => (!s ? null : s[0] === '+' ? { days: Number(s.slice(1)) } : s);
  const set = (c) => {
    const f = { earliest: bound(c.dataset.earliest), latest: bound(c.dataset.latest), weekdays: c.hasAttribute('data-weekdays') }, t = today(), l = dateLimits(f, t);
    for (const k of ['min', 'max']) { if (l[k]) c.setAttribute(k, l[k]); else c.removeAttribute(k); }
    c.setCustomValidity(dateError(c.value, f, t) === 'weekday' ? 'weekday' : '');
  };
  const all = () => doc.querySelectorAll(SEL).forEach(set);
  all();
  const one = (ev) => { if (ev.target.matches?.(SEL)) set(ev.target); };
  for (const k of ['focusin', 'input', 'change']) win.addEventListener(k, one, true);
  win.addEventListener('submit', all, true);
}
export const FORM_DATE_SCRIPT = `(() => { const isoDate = ${isoDate}; const dateLimits = ${dateLimits}; const dateError = ${dateError}; (${bindDateRange})(document, dateLimits, dateError); })();`;
