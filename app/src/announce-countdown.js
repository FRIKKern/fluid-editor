// Announcement Bar countdown (ours; announcement-bar.js). Ends is the owner's local date and time, kept with its offset
// ('2026-03-20T18:00+01:00') so every visitor counts to the same moment. With it set, the bar is left off a page drawn
// after the end, and on the page the bar hides itself when the time passes; with Show Countdown on, the time left
// follows the message, ticking each second, and a hidden live region reads it to screen readers once a minute.
const pad = (n) => String(n).padStart(2, '0');

// The time left: '2d 03h 15m' with a day or more, '03:15:42' under a day. Stringified into the page script.
export function countdownText(endMs, nowMs) {
  const s = Math.max(0, Math.floor((endMs - nowMs) / 1000)), p = (n) => String(n).padStart(2, '0');
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${p(h)}h ${p(m)}m` : `${p(h)}:${p(m)}:${p(s % 60)}`;
}

const endOf = (a) => (a?.ends ? Date.parse(a.ends) : NaN);
// True when the bar has an end and it has come.
export const endedAt = (a, now = Date.now()) => endOf(a) <= now;

// What the bar adds: null once ended; else its data-ends attribute and, with Show Countdown, the time left.
export function countdownBits(a, now = Date.now()) {
  const end = endOf(a);
  if (!Number.isFinite(end)) return { attr: '', html: '' };
  if (end <= now) return null;
  const left = countdownText(end, now);
  return { attr: ` data-ends="${end}"`, html: !a.countdown ? '' : ` <span class="fe-countdown" aria-hidden="true">${left}</span><span class="fe-countdown-live" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap">Ends in ${left}</span>` };
}

// On the page: ticks the time left each second, tells screen readers once a minute, and hides the bar at the end.
export function bindCountdown(doc, text) {
  const win = doc.defaultView || globalThis, bar = doc.querySelector('.fe-announcement[data-ends]');
  clearInterval(win.feCountdownTimer);
  if (!bar) return;
  const end = Number(bar.dataset.ends), shown = bar.querySelector('.fe-countdown'), live = bar.querySelector('.fe-countdown-live');
  let minute = Math.floor((end - Date.now()) / 60000);
  const tick = () => {
    const now = Date.now();
    if (now >= end) { clearInterval(win.feCountdownTimer); if (!bar.hidden) { bar.hidden = true; win.dispatchEvent(new Event('resize')); } return; }
    if (shown) shown.textContent = text(end, now);
    const m = Math.floor((end - now) / 60000);
    if (live && m !== minute) { minute = m; live.textContent = `Ends in ${text(end, now)}`; }
  };
  win.feCountdownTimer = setInterval(tick, 1000); tick();
}
export const COUNTDOWN_SCRIPT = `(${bindCountdown})(document, ${countdownText});`;

// The dialog's Ends field (a local date and time) and Show Countdown switch, under Link.
const localOf = (iso) => {
  const d = new Date(Date.parse(iso || ''));
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const endsRows = (a) => `<label class="ps-label">Ends<input type="datetime-local" class="ps-title" data-k="ends" value="${localOf(a.ends)}" aria-describedby="ab-ends-note"></label>
<p class="ps-note" id="ab-ends-note" role="alert" style="margin:0;color:#c00" hidden></p>
<label class="ps-switch"><input type="checkbox" data-k="countdown" role="switch"${a.countdown ? ' checked' : ''}>Show Countdown</label>`;

// On Save: next.ends becomes the local time with its offset; an end in the past is named under the field and false
// keeps the dialog open. Kept ends that were not touched compare equal, so nothing changes.
export function endsKept(host, next, now = Date.now()) {
  if (!next.ends) return true;
  const d = new Date(next.ends), note = host.querySelector('#ab-ends-note');
  if (Number.isNaN(d.getTime())) { next.ends = ''; return true; }
  if (d.getTime() <= now) { note.textContent = 'The end is in the past. Pick a later date and time.'; note.hidden = false; host.querySelector('[data-k="ends"]').focus(); return false; }
  const off = -d.getTimezoneOffset(), abs = Math.abs(off);
  next.ends = `${next.ends.slice(0, 16)}${off < 0 ? '-' : '+'}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
  return true;
}
