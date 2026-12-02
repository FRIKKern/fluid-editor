// Dated Text tokens (ours, not read on the oracle): {days until 2027-05-17} writes 'in 42 days' ('tomorrow', 'today',
// 'yesterday', then '3 days ago'), and {countdown 2027-05-17T18:00} writes '42 days 6 hours' while a day or more is left,
// then 'hh:mm:ss', then 'Started'. A date without a zone is the visitor's own; {{days until ...}} writes the token literally
// and a date that is not one stays as typed. The page writes the value as of its save inside a <span data-token="until">,
// and UNTIL_SCRIPT (in text-tokens.js's TOKEN_SCRIPT) keeps it current: days each minute, the clock each second, the
// clock's aria-label only each minute so a screen reader is not flooded. The page script is these functions' own source.
export const UNTIL = /\{\{((?:days until|countdown) [^{}]*)\}\}|\{(days until|countdown) (\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})?)?)\}/g;

// The time a typed date stands for, in ms, or NaN: a bare date is the visitor's midnight, and 2027-02-30 is no date.
export function untilAt(at) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(T.*)?$/.exec(String(at));
  if (!m) return NaN;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return NaN;
  return m[4] ? Date.parse(at) : d.getTime();
}

// Calendar days from now's day to the date's day, as words.
export function untilWords(at, now = Date.now()) {
  const t = untilAt(at);
  if (Number.isNaN(t)) return '';
  const day = (ms) => { const d = new Date(ms); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); };
  const n = day(t) - day(Number(now));
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

// What is left: '42 days 6 hours' a day or more out, then '05:04:03', then 'Started'.
export function countdownWords(at, now = Date.now()) {
  const t = untilAt(at);
  if (Number.isNaN(t)) return '';
  const s = Math.ceil((t - Number(now)) / 1000);
  if (s <= 0) return 'Started';
  const two = (n) => String(n).padStart(2, '0');
  if (s >= 86400) {
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600);
    return `${d} ${d === 1 ? 'day' : 'days'} ${h} ${h === 1 ? 'hour' : 'hours'}`;
  }
  return `${two(Math.floor(s / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
}

// The countdown's spoken name, to the minute: the words themselves a day out, '2 hours 5 minutes left' under one.
export function countdownLabel(at, now = Date.now()) {
  const w = countdownWords(at, now);
  if (!/^\d\d:/.test(w)) return w;
  const s = Math.ceil((untilAt(at) - Number(now)) / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (!h && !m) return 'less than a minute left';
  return `${h ? `${h} ${h === 1 ? 'hour' : 'hours'} ` : ''}${m} ${m === 1 ? 'minute' : 'minutes'} left`;
}

// Text with its dated tokens filled as of now; a literal {{...}} loses one brace pair.
export const fillUntil = (text, now = Date.now()) => String(text).replace(UNTIL, (t, lit, kind, at) => {
  if (lit) return `{${lit}}`;
  if (Number.isNaN(untilAt(at))) return t;
  if (kind === 'days until') return `<span data-token="until" data-at="${at}">${untilWords(at, now)}</span>`;
  return `<span data-token="until" data-at="${at}" data-count="" role="timer" aria-label="${countdownLabel(at, now)}"><span aria-hidden="true">${countdownWords(at, now)}</span></span>`;
});

// The published page's and the file's: each dated token brought up to date on load, then each second for a countdown's clock
// and each minute for the rest.
export const UNTIL_SCRIPT = `{
${untilAt}
${untilWords}
${countdownWords}
${countdownLabel}
const untilSpans = document.querySelectorAll('[data-token="until"]');
const untilTick = (all) => {
  const now = Date.now();
  for (const s of untilSpans) {
    if (!('count' in s.dataset)) { if (all) s.textContent = untilWords(s.dataset.at, now); continue; }
    if (s.firstElementChild) s.firstElementChild.textContent = countdownWords(s.dataset.at, now);
    if (all) s.setAttribute('aria-label', countdownLabel(s.dataset.at, now));
  }
};
if (untilSpans.length) { let untilN = 0; untilTick(true); setInterval(() => { untilN += 1; untilTick(untilN % 60 === 0); }, 1000); }
}`;
