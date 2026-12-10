// A block's schedule (ours, not read on the oracle): the block menu's Schedule… gives a block Show from and Show until
// (b.schedule { from, until }, ISO times, either may be missing). The canvas keeps the block in its place with a clock
// badge naming its dates; the published page and Export HTML write the dates on the block (data-show-from, data-show-until,
// ms) and the page script hides it (display none, so out of the reading order too) before Show from and after Show until
// by the visitor's clock, on load and again at each boundary while the page is open. Export Markdown and the page
// description leave out a block hidden when they are made. An until before from is named and Save waits.
export const SCHEDULE_ERROR = 'Show until is before Show from';
const ms = (v) => (v ? Date.parse(v) : NaN);

// { from, until } in ms (null when not set) and error ('' or SCHEDULE_ERROR); null for a block with no schedule.
export function scheduleOf(b) {
  const f = ms(b?.schedule?.from), u = ms(b?.schedule?.until);
  const from = Number.isFinite(f) ? f : null, until = Number.isFinite(u) ? u : null;
  if (from === null && until === null) return null;
  return { from, until, error: from !== null && until !== null && until < from ? SCHEDULE_ERROR : '' };
}

// True when the block is shown at now: from Show from (on it) until Show until (off at it). A schedule in error is shown.
export function shownAt(b, now = Date.now()) {
  const s = scheduleOf(b);
  if (!s || s.error) return true;
  return !(s.from !== null && now < s.from) && !(s.until !== null && now >= s.until);
}

// The block's attributes on the page; '' with no schedule.
export function scheduleAttrs(b) {
  const s = scheduleOf(b);
  if (!s || s.error) return '';
  return `${s.from !== null ? ` data-show-from="${s.from}"` : ''}${s.until !== null ? ` data-show-until="${s.until}"` : ''}`;
}

// On the page: each scheduled block shown or hidden by now, and a timer for the next boundary. Runs as source, so it names
// nothing outside itself; a redraw calls it again and the old timer goes.
export function bindSchedule(doc) {
  const win = doc.defaultView || globalThis;
  clearTimeout(win.feScheduleTimer);
  const now = Date.now(), n = (v) => (v ? Number(v) : NaN);
  let next = Infinity;
  for (const el of doc.querySelectorAll('.fe-block[data-show-from], .fe-block[data-show-until]')) {
    const f = n(el.dataset.showFrom), u = n(el.dataset.showUntil);
    el.style.display = f > now || u <= now ? 'none' : '';
    for (const t of [f, u]) if (t > now && t < next) next = t;
  }
  if (next < Infinity) win.feScheduleTimer = setTimeout(() => bindSchedule(doc), Math.min(next - now + 20, 2147483647));
}
export const SCHEDULE_SCRIPT = `(${bindSchedule})(document);`;

const day = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
// The badge's words: 'From 1 Mar', 'Until 31 Mar', or both.
export const scheduleText = (s) => [s.from !== null ? `From ${day(s.from)}` : '', s.until !== null ? `Until ${day(s.until)}` : ''].filter(Boolean).join(' · ');

// The canvas: a clock badge at the top left of each scheduled block shown in this view; none in preview.
export function drawScheduleBadges(host, blocks, area, preview) {
  for (const el of host.querySelectorAll(':scope > .fe-schedule-badge')) el.remove();
  if (preview) return;
  for (const b of blocks) {
    const s = scheduleOf(b), a = s && area(b);
    if (!a) continue;
    const tag = host.ownerDocument.createElement('span');
    tag.className = 'fe-schedule-badge'; tag.dataset.for = b.id; tag.textContent = `🕒 ${scheduleText(s)}`;
    Object.assign(tag.style, { gridArea: a.join(' / '), position: 'absolute', top: '4px', left: '4px', zIndex: '1000000', padding: '1px 6px', borderRadius: '3px', background: s.error ? '#c00' : '#0e0e0e', color: '#fff', font: '11px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif', pointerEvents: 'none', whiteSpace: 'nowrap' });
    host.append(tag);
  }
}

const pad = (x) => String(x).padStart(2, '0');
const local = (t) => { if (t === null) return ''; const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
// The Schedule box at (x, y): Show from and Show until as local dates and times. Save gives keep({ from, until }) (ISO,
// '' when empty; both empty clears) unless until is before from, which is named and Save waits; Clear schedule gives keep(null).
// A press away closes it, in doc or in the also documents (the canvas frame's own).
export function openScheduleBox(doc, { x, y, b, keep, also = [] }) {
  doc.querySelector('.fe-schedule-box')?.remove();
  const s = scheduleOf(b) || { from: null, until: null }, box = doc.createElement('div');
  box.className = 'fe-schedule-box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Schedule');
  Object.assign(box.style, { position: 'fixed', left: `${x}px`, top: `${y}px`, zIndex: '100000', width: '240px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px', background: '#fff', border: '1px solid #d4d4d4', borderRadius: '6px', boxShadow: '0 4px 16px rgba(0,0,0,.15)', font: '12px/1.35 "Helvetica Neue", Helvetica, Arial, sans-serif', color: '#0e0e0e' });
  box.innerHTML = `<b>Schedule</b><label class="ps-label">Show from<input type="datetime-local" class="ps-title" data-sk="from" value="${local(s.from)}" aria-describedby="fe-schedule-note"></label>`
    + `<label class="ps-label">Show until<input type="datetime-local" class="ps-title" data-sk="until" value="${local(s.until)}" aria-describedby="fe-schedule-note"></label>`
    + '<p id="fe-schedule-note" role="alert" style="margin:0;color:#c00" hidden></p>'
    + `<div style="display:flex;justify-content:flex-end;gap:6px">${scheduleOf(b) ? '<button type="button" class="btn" data-sk-clear>Clear schedule</button>' : ''}<button type="button" class="btn btn-primary" data-sk-save>Save</button></div>`;
  const docs = [doc, ...also.filter((d) => d && d !== doc)];
  const close = () => { box.remove(); for (const d of docs) d.removeEventListener('pointerdown', away, true); };
  const away = (e) => { if (!box.contains(e.target)) close(); };
  const iso = (k) => { const v = box.querySelector(`[data-sk="${k}"]`).value, t = Date.parse(v); return v && Number.isFinite(t) ? new Date(t).toISOString() : ''; };
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-sk-clear]')) { close(); keep(null); return; }
    if (!e.target.closest('[data-sk-save]')) return;
    const next = { from: iso('from'), until: iso('until') }, err = scheduleOf({ schedule: next })?.error, note = box.querySelector('#fe-schedule-note');
    if (err) { note.textContent = err; note.hidden = false; box.querySelector('[data-sk="until"]').focus(); return; }
    close(); keep(next.from || next.until ? next : null);
  });
  for (const d of docs) d.addEventListener('pointerdown', away, true);
  doc.body.append(box);
  box.querySelector('[data-sk="from"]').focus();
  return box;
}

// Sets (or, with null, clears) the schedule of every block in bs; true when one changed.
export function setSchedule(bs, next) {
  let changed = false;
  for (const b of bs) {
    const was = JSON.stringify(b.schedule || null), s = next ? { ...(next.from ? { from: next.from } : {}), ...(next.until ? { until: next.until } : {}) } : null;
    if (was === JSON.stringify(s)) continue;
    if (s) b.schedule = s; else delete b.schedule;
    changed = true;
  }
  return changed;
}
