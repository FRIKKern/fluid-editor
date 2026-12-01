// Schedule (ours, not read on the oracle): the block menu's Schedule… opens a small box with Show from and Show until (either
// may be empty). The block keeps its place on the canvas with a clock badge naming its dates; on the published page and in
// Export HTML it is written with its dates (data-show-from, data-show-until, in ms) and hidden, out of the reading order,
// before Show from and after Show until by the visitor's clock, checked on load and at each boundary while the page is open.
// An until before from is named and Save waits. Search, Export Markdown and the page description skip a block hidden now.
export const SCHEDULE_ERROR = 'Show until is before Show from';

const when = (v) => { const t = v ? Date.parse(v) : NaN; return Number.isFinite(t) ? t : null; };
// Pure: { from, until } in ms (null when not set) and error ('' when none); null for a block with no schedule.
export function scheduleOf(b) {
  const s = b?.schedule, from = when(s?.from), until = when(s?.until);
  if (from == null && until == null) return null;
  return { from, until, error: from != null && until != null && until < from ? SCHEDULE_ERROR : '' };
}
export function shownAt(b, now = Date.now()) {
  const s = scheduleOf(b);
  return !s || ((s.from == null || now >= s.from) && (s.until == null || now < s.until));
}
export const scheduleAttrs = (b) => {
  const s = scheduleOf(b);
  return s ? `${s.from != null ? ` data-show-from="${s.from}"` : ''}${s.until != null ? ` data-show-until="${s.until}"` : ''}` : '';
};
// The page as a visitor sees it now: each section's blocks (and a stack's) without the ones scheduled out.
export function shownNow(model, now = Date.now()) {
  const keep = (list) => list && list.map((sec) => ({ ...sec, blocks: (sec.blocks || []).filter((b) => shownAt(b, now)).map((b) => (b.children ? { ...b, children: b.children.filter((c) => shownAt(c, now)) } : b)) }));
  return { ...model, sections: keep(model.sections || []), ...(model.footer ? { footer: keep(model.footer) } : {}) };
}

const day = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
// The badge's words: 'From 1 Mar', 'Until 31 Mar', or both.
export function scheduleLabel(b) {
  const s = scheduleOf(b);
  return s ? [s.from != null ? `From ${day(s.from)}` : '', s.until != null ? `Until ${day(s.until)}` : ''].filter(Boolean).join(' · ') : '';
}

// Sets (or, with both empty, clears) the blocks' schedule; returns the undo step's label, or the error, or null for no change.
export function setSchedule(blocks, from, until) {
  const next = { ...(from ? { from } : {}), ...(until ? { until } : {}) };
  const err = scheduleOf({ schedule: next })?.error;
  if (err) return { error: err };
  const clear = !from && !until, key = JSON.stringify(next);
  if (blocks.every((b) => (clear ? !b.schedule : JSON.stringify(b.schedule || {}) === key))) return null;
  for (const b of blocks) { if (clear) delete b.schedule; else b.schedule = { ...next }; }
  return { label: clear ? 'Cleared schedule' : `Scheduled ${blocks.length > 1 ? `${blocks.length} blocks` : blocks[0].id}` };
}

// Canvas: a clock badge on each scheduled block of a section's grid (host), in the view's area(b); none in preview.
export function drawScheduleBadges(host, blocks, area, preview) {
  if (!host) return;
  for (const el of host.querySelectorAll(':scope > .fe-schedule-badge')) el.remove();
  if (preview) return;
  for (const b of blocks) {
    const a = area(b), words = scheduleLabel(b);
    if (!a || !words) continue;
    const tag = host.ownerDocument.createElement('span');
    tag.className = 'fe-schedule-badge'; tag.dataset.for = b.id; tag.textContent = `🕒 ${words}`; tag.title = `Scheduled: ${words}`;
    Object.assign(tag.style, { gridArea: a.join(' / '), position: 'absolute', left: '4px', bottom: '4px', zIndex: '1000001', padding: '2px 6px', borderRadius: '10px', background: 'rgba(14,14,14,.8)', color: '#fff', font: '11px/1.3 "Helvetica Neue", Helvetica, Arial, sans-serif', pointerEvents: 'none', whiteSpace: 'nowrap' });
    host.append(tag);
  }
}

// The Schedule… box: rect (where it opens), cur ({ from, until }), save(from, until) returns an error to show or ''.
export function openScheduleBox({ rect, cur = {}, save }) {
  document.querySelector('.schedule-box')?.remove();
  const box = document.createElement('div');
  box.className = 'schedule-box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Schedule');
  Object.assign(box.style, { position: 'fixed', zIndex: '100000', left: `${Math.max(8, rect.left)}px`, top: `${rect.top + 8}px`, width: '240px', padding: '10px', background: '#fff', border: '1px solid #d4d4d4', borderRadius: '6px', boxShadow: '0 4px 16px rgba(0,0,0,.15)', font: '12px/1.35 "Helvetica Neue", Helvetica, Arial, sans-serif', color: '#0e0e0e' });
  const field = (k, label) => `<label style="display:block;margin-bottom:6px">${label}<input type="datetime-local" data-sched="${k}" aria-label="${label}" style="display:block;width:100%;box-sizing:border-box"></label>`;
  box.innerHTML = `<b style="display:block;margin-bottom:6px">Schedule</b>${field('from', 'Show from')}${field('until', 'Show until')}<p class="schedule-error" role="alert" style="color:#c00;margin:0 0 6px"></p>`
    + '<div style="display:flex;gap:6px;justify-content:flex-end"><button type="button" data-sched-clear>Clear schedule</button><button type="button" data-sched-cancel>Cancel</button><button type="button" data-sched-save>Save</button></div>';
  const input = (k) => box.querySelector(`[data-sched="${k}"]`), err = box.querySelector('.schedule-error');
  input('from').value = cur.from || ''; input('until').value = cur.until || '';
  const close = () => box.remove();
  const done = (from, until) => { const e = save(from, until); err.textContent = e || ''; if (!e) close(); };
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); else if (e.key === 'Enter') done(input('from').value, input('until').value); });
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-sched-save]')) done(input('from').value, input('until').value);
    else if (e.target.closest('[data-sched-clear]')) done('', '');
    else if (e.target.closest('[data-sched-cancel]')) close();
  });
  document.body.append(box);
  input('from').focus();
  return box;
}

// On the page as source: each scheduled block shown or hidden by the visitor's clock, again at the next boundary.
function bindSchedule(doc) {
  const els = [...doc.querySelectorAll('[data-show-from],[data-show-until]')];
  if (!els.length) return;
  const tick = () => {
    const now = Date.now();
    let next = Infinity;
    for (const el of els) {
      const from = el.dataset.showFrom ? +el.dataset.showFrom : null, until = el.dataset.showUntil ? +el.dataset.showUntil : null;
      const on = (from == null || now >= from) && (until == null || now < until);
      el.hidden = !on; el.style.display = on ? '' : 'none';
      for (const t of [from, until]) if (t != null && t > now) next = Math.min(next, t);
    }
    if (next < Infinity) setTimeout(tick, Math.min(next - Date.now() + 50, 2147483000)); // a far boundary checks again later
  };
  tick();
}
export const SCHEDULE_SCRIPT = `(${bindSchedule})(document);`;
