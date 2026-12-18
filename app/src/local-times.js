// Times and dates in the visitor's own terms on the published page (page.html, Export HTML; ours). In Text, Markdown,
// Accordion and Quote blocks a time written with a zone ('18:00 CET', '6pm EST', '2026-12-24 18:00 UTC',
// '10:00 Europe/Oslo') gets a dotted underline; pointing at it, focusing it or tapping it shows the same moment in the
// visitor's zone ('12:00 in your time, New York'), and a screen reader hears it after the time. A full date
// ('24 December 2026', '2026-12-24', 'Dec 24, 2026') shows its weekday and how far it is ('Thursday, in 3 weeks').
// A time with no zone, a year alone and prices are left alone, as are words in links, buttons, code and forms (the rule
// text-autolink.js keeps). A time in the visitor's own zone shows no note. The editor canvas and the saved page keep the
// plain text. page-a11y.js appends LOCAL_TIMES_SCRIPT, so the names below are written into the page as text: they
// read nothing but each other.

// Zone abbreviations and their offsets from UTC in minutes. Ambiguous ones (IST, CST in China) mean their usual one.
export const ZONES = {
  UTC: 0, GMT: 0, WET: 0, WEST: 60, BST: 60, CET: 60, CEST: 120, EET: 120, EEST: 180, MSK: 180,
  EST: -300, EDT: -240, CST: -360, CDT: -300, MST: -420, MDT: -360, PST: -480, PDT: -420,
  AKST: -540, AKDT: -480, HST: -600, JST: 540, KST: 540, AEST: 600, AEDT: 660, NZST: 720, NZDT: 780,
};

export const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// '2026-12-24' when the day exists, else ''.
export function isoDay(y, mo, d) {
  const t = new Date(Date.UTC(+y, +mo - 1, +d));
  return +mo >= 1 && +mo <= 12 && t.getUTCDate() === +d && t.getUTCMonth() === +mo - 1 ? t.toISOString().slice(0, 10) : '';
}

// A zone as written ('CET', 'UTC+2', 'Europe/Oslo') to { off } in minutes, or { tz } for a named zone; else null.
export function zoneOf(z) {
  const m = /^(UTC|GMT)([+-])(\d{1,2})(?::?(\d{2}))?$/.exec(z);
  if (m) return +m[3] > 14 || +(m[4] || 0) > 59 ? null : { off: (m[2] === '-' ? -1 : 1) * (+m[3] * 60 + +(m[4] || 0)) };
  if (Object.prototype.hasOwnProperty.call(ZONES, z)) return { off: ZONES[z] };
  if (!z.includes('/')) return null;
  try { new Intl.DateTimeFormat('en', { timeZone: z }); return { tz: z }; } catch { return null; }
}

// The times and full dates in a run of text, in order, none overlapping: { start, end, text, h, m, zone, date? } for a
// time (date when a full date stands right before it), { start, end, text, date } for a date alone.
export function findTimes(text) {
  const s = String(text || ''), dates = [], hits = [];
  const mon = '(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
  const mo = (w) => MONTHS.indexOf(w.slice(0, 3).toLowerCase()) + 1;
  const kinds = [
    [/(?<![\w.:/-])(\d{4})-(\d{2})-(\d{2})(?!(?!T\d)[\w/]|-\d)/g, (m) => isoDay(m[1], m[2], m[3])],
    [new RegExp(`(?<![\\w.:/-])(\\d{1,2})\\.? ${mon}\\.? (\\d{4})(?![\\w/])`, 'gi'), (m) => isoDay(m[3], mo(m[2]), m[1])],
    [new RegExp(`(?<![\\w.:/-])${mon}\\.? (\\d{1,2})(?:st|nd|rd|th)?,? (\\d{4})(?![\\w/])`, 'gi'), (m) => isoDay(m[3], mo(m[1]), m[2])],
  ];
  // A date is kept when it overlaps none kept before it. One kind's matches never overlap each other and come in order, so
  // each kind walks the earlier kinds' dates (kept sorted by start) once: comparing every date with every kept one took
  // about 1 s for 20,000 dates.
  let sorted = [];
  for (const [re, day] of kinds) {
    const added = [];
    let k = 0;
    for (const m of s.matchAll(re)) {
      const date = day(m), start = m.index, end = start + m[0].length;
      if (!date) continue;
      while (k < sorted.length && sorted[k].end <= start) k++;
      if (k < sorted.length && sorted[k].start < end) continue;
      const d = { start, end, text: m[0], date };
      dates.push(d);
      added.push(d);
    }
    const merged = [];
    for (let i = 0, j = 0; i < sorted.length || j < added.length;) merged.push(j >= added.length || (i < sorted.length && sorted[i].start < added[j].start) ? sorted[i++] : added[j++]);
    sorted = merged;
  }
  // Every date ends in a digit and the words between a date and its time hold none, so a time's date can only be the one
  // ending right after the last digit before it: looked up by its end, not by trying every date.
  const byEnd = new Map(dates.map((d) => [d.end, d])), used = new Set();
  let lastIndex = 0, lastDigit = -1;
  const abbr = Object.keys(ZONES).join('|');
  const time = new RegExp(`(?:(?<=\\d{4}-\\d{2}-\\d{2}T)|(?<![\\w.:,$€£¥]))(\\d{1,2})(?:[:.](\\d{2}))?\\s?([ap]\\.?m\\.?)?\\s(?:(UTC|GMT)([+-]\\d{1,2}(?::?\\d{2})?)|(${abbr})|([A-Z][a-z]+(?:/[A-Z][A-Za-z_-]+){1,2}))(?![\\w/+-])`, 'gi');
  for (const m of s.matchAll(time)) {
    for (let i = m.index - 1; i >= lastIndex; i--) if (s[i] >= '0' && s[i] <= '9') { lastDigit = i; break; }
    lastIndex = m.index;
    const zone = m[4] ? `${m[4].toUpperCase()}${m[5]}` : m[6] ? m[6].toUpperCase() : m[7];
    // Abbreviations count in capitals only: 'at 6 pm est.' is a word, not a zone.
    if (m[6] && m[6] !== m[6].toUpperCase()) continue;
    if (m[4] && m[4] !== m[4].toUpperCase()) continue;
    if (!zoneOf(zone)) continue;
    let h = +m[1];
    const min = m[2] === undefined ? 0 : +m[2], ap = (m[3] || '').toLowerCase()[0];
    if (m[2] === undefined && !ap) continue; // '18 CET' is a count, not a time
    if (ap ? h < 1 || h > 12 : h > 23) continue;
    if (min > 59) continue;
    if (ap) h = (h % 12) + (ap === 'p' ? 12 : 0);
    const hit = { start: m.index, end: m.index + m[0].length, text: m[0], h, m: min, zone };
    const d = lastDigit < 0 ? undefined : byEnd.get(lastDigit + 1);
    if (d && !used.has(d) && /^(?:,?\s+(?:at\s+|kl\.?\s+)?|T)$/i.test(s.slice(d.end, hit.start))) { used.add(d); hit.start = d.start; hit.text = s.slice(d.start, hit.end); hit.date = d.date; }
    hits.push(hit);
  }
  // A date written 2026-12-24T counts only with its time: '2026-12-24T18:00Z' is no hit at all, and a date inside a time's
  // span goes. The times come in order of start: each is a match after the one before, and one that takes a date starts at
  // that date, which ends after the last digit of the time before it with nothing but a gap between (no zone or month
  // name lies inside a date). So one walk over the dates in order of start, with the times that start before each date's
  // end and the furthest end they reach, keeps the dates and puts the times between them in the order a sort by start gave.
  const out = [];
  let j = 0, k = 0, reach = -Infinity;
  for (const d of sorted) {
    if (used.has(d) || s[d.end] === 'T') continue;
    for (; j < hits.length && hits[j].start < d.end; j++) reach = Math.max(reach, hits[j].end);
    if (reach > d.start) continue;
    while (k < hits.length && hits[k].start <= d.start) out.push(hits[k++]);
    out.push(d);
  }
  while (k < hits.length) out.push(hits[k++]);
  return out;
}

// A named zone's offset in minutes at an instant.
export function tzOffset(tz, ms) {
  const p = {};
  for (const x of new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms)) p[x.type] = x.value;
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - Math.floor(ms / 60000) * 60000) / 60000);
}

// The day an instant falls on in a zone (the visitor's when none is given): '2026-12-24'.
export function dayIn(ms, tz) {
  const p = {};
  for (const x of new Intl.DateTimeFormat('en-US', { ...(tz ? { timeZone: tz } : {}), year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ms)) p[x.type] = x.value;
  return `${p.year}-${p.month}-${p.day}`;
}

// The instant a found time means: its own date, else that day in its zone.
export function instantOf(found, now) {
  const z = zoneOf(found.zone), at = new Date(now ?? Date.now()).getTime();
  let day = found.date;
  if (!day) day = z.tz ? dayIn(at, z.tz) : new Date(at + z.off * 60000).toISOString().slice(0, 10);
  const [y, mo, d] = day.split('-').map(Number), wall = Date.UTC(y, mo - 1, d, found.h, found.m);
  if (!z.tz) return wall - z.off * 60000;
  const guess = wall - tzOffset(z.tz, wall) * 60000;
  return wall - tzOffset(z.tz, guess) * 60000;
}

// The found time on the clock of a zone (the visitor's when none is given): '13:00', with the weekday after it when it
// falls on another day there ('02:00 Friday').
export function toLocal(found, zone, now) {
  const at = instantOf(found, now), opts = zone ? { timeZone: zone } : {};
  const t = new Intl.DateTimeFormat('en-GB', { ...opts, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at);
  const z = zoneOf(found.zone), shifted = at + (z.tz ? tzOffset(z.tz, at) : z.off) * 60000;
  if (dayIn(at, zone) === new Date(shifted).toISOString().slice(0, 10)) return t;
  return `${t} ${new Intl.DateTimeFormat('en', { ...opts, weekday: 'long' }).format(at)}`;
}

// A date's weekday and how far it is from today, in the page's language: 'Thursday, in 3 weeks'; 'yesterday',
// 'today' and 'tomorrow' alone.
export function relDay(date, now, lang) {
  const n = new Date(now ?? Date.now()), [y, mo, d] = String(date).split('-').map(Number);
  let lg = lang || 'en';
  try { new Intl.RelativeTimeFormat(lg); } catch { lg = 'en'; }
  const days = Math.round((Date.UTC(y, mo - 1, d) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / 86400000);
  const rtf = new Intl.RelativeTimeFormat(lg, { numeric: 'auto' });
  if (Math.abs(days) <= 1) return rtf.format(days, 'day');
  const a = Math.abs(days), sign = Math.sign(days);
  const far = a < 14 ? rtf.format(days, 'day') : a < 60 ? rtf.format(sign * Math.round(a / 7), 'week') : a < 730 ? rtf.format(sign * Math.round(a / 30.44), 'month') : rtf.format(sign * Math.round(a / 365.25), 'year');
  return `${new Intl.DateTimeFormat(lg, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(y, mo - 1, d))}, ${far}`;
}

// Escape hides the note of each time it shows on (tapped open, focused or pointed at) with fe-lt-hide until that time
// loses focus or the pointer leaves it: a note shown by :hover or :focus-visible has no class Escape could take away.
export function localTimeKeys(doc, e) {
  if (e.type === 'keydown') {
    if (e.key !== 'Escape') return;
    const shown = new Set(doc.querySelectorAll('.fe-local-time.fe-lt-open'));
    const f = doc.activeElement?.closest?.('.fe-local-time');
    if (f) shown.add(f);
    try { for (const h of doc.querySelectorAll('.fe-local-time:hover')) shown.add(h); } catch { /* no :hover here */ }
    for (const o of shown) { o.classList.remove('fe-lt-open'); o.classList.add('fe-lt-hide'); }
    return;
  }
  // focusout and mouseout: leaving the time (not moving within it) lets the note show again.
  const t = e.target?.closest?.('.fe-local-time');
  if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
  t.classList.remove('fe-lt-hide');
}

// Wraps each found time and date in the page's text blocks, and in blocks drawn again later, in a note-bearing span.
export function bindLocalTimes(doc, p) {
  const win = doc.defaultView;
  if (win.__localTimes) return;
  win.__localTimes = true;
  const BLOCKS = '.sqs-block-html, .sqs-block-quote, .sqs-block-accordion, .sqs-block-markdown';
  const NO = 'a, button, code, pre, kbd, samp, form, input, textarea, select, [contenteditable], script, style, svg, #header, .site-header, .sqs-code-container, .fe-local-time';
  const st = doc.createElement('style');
  st.textContent = '.fe-local-time{position:relative;text-decoration:underline dotted;text-underline-offset:.2em;cursor:help}'
    + '.fe-local-time:focus-visible{outline:2px solid currentColor;outline-offset:2px}'
    + '.fe-lt-tip{display:none;position:absolute;left:0;bottom:100%;z-index:1000;margin-bottom:4px;padding:4px 8px;font:14px/1.4 sans-serif;color:#fff;background:#222;border-radius:4px;white-space:nowrap;pointer-events:none}'
    + '.fe-local-time:hover .fe-lt-tip,.fe-local-time:focus-visible .fe-lt-tip,.fe-local-time.fe-lt-open .fe-lt-tip{display:block}'
    + '.fe-local-time.fe-lt-hide .fe-lt-tip{display:none}'
    + '.fe-lt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}';
  doc.head.append(st);
  const WORDS = { en: 'in your time', no: 'i din tid', nb: 'i din tid', nn: 'i din tid', da: 'i din tid', sv: 'i din tid', de: 'in Ihrer Zeit', fr: 'à votre heure', es: 'en tu hora' };
  const lang = () => doc.documentElement.lang || 'en';
  const here = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const city = here.includes('/') ? here.split('/').pop().replace(/_/g, ' ') : here;
  const noteOf = (f) => {
    const parts = [];
    if (f.zone) {
      const t = p.toLocal(f, undefined, Date.now()), same = `${String(f.h).padStart(2, '0')}:${String(f.m).padStart(2, '0')}`;
      const words = WORDS[lang().toLowerCase().split('-')[0]] || WORDS.en;
      if (t !== same) parts.push(`${t} ${words}${city ? `, ${city}` : ''}`);
    }
    if (f.date) parts.push(p.relDay(f.date, Date.now(), lang()));
    return parts.join('; ');
  };
  const wrap = (n) => {
    const el = n.parentElement;
    if (!el || !el.closest(BLOCKS) || el.closest(NO)) return;
    wrapIn(n);
  };
  // A text node's times, wrapped; the caller has found it inside a text block and outside NO.
  const wrapIn = (n) => {
    if (!/\d/.test(n.nodeValue)) return;
    for (const f of p.findTimes(n.nodeValue).reverse()) { // last first, so the earlier offsets hold
      let note = '';
      try { note = noteOf(f); } catch { note = ''; }
      if (!note) continue;
      const hit = n.splitText(f.start);
      hit.splitText(f.end - f.start);
      const s = doc.createElement('span');
      s.className = 'fe-local-time';
      s.tabIndex = 0;
      s.append(hit.cloneNode());
      const tip = doc.createElement('span');
      tip.className = 'fe-lt-tip';
      tip.setAttribute('aria-hidden', 'true');
      tip.textContent = note;
      const sr = doc.createElement('span');
      sr.className = 'fe-lt-sr';
      sr.textContent = ` (${note})`;
      s.append(tip, sr);
      hit.replaceWith(s);
    }
  };
  const findIn = (root) => {
    if (root.nodeType === 3) { wrap(root); return; }
    if (root.nodeType !== 1 || root.closest?.(NO)) return;
    // One walk: each element is in a text block when its parent is or it is one, and in NO the same way (closest from every
    // text node climbed the whole tree each time). Root is outside NO, and in a block when it or one above it is.
    const flags = new Map([[root, root.closest(BLOCKS) ? 1 : 0]]), nodes = [], walk = doc.createTreeWalker(root, 5);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const up = flags.get(n.parentNode);
      if (n.nodeType === 1) flags.set(n, up | (n.matches(BLOCKS) ? 1 : 0) | (n.matches(NO) ? 2 : 0));
      else if (up === 1) nodes.push(n);
    }
    nodes.forEach(wrapIn);
  };
  // A tap opens the note and a tap anywhere else closes it; Escape hides it (localTimeKeys).
  doc.addEventListener('click', (e) => {
    const t = e.target.closest?.('.fe-local-time');
    for (const o of doc.querySelectorAll('.fe-local-time.fe-lt-open')) if (o !== t) o.classList.remove('fe-lt-open');
    if (t) { t.classList.remove('fe-lt-hide'); t.classList.toggle('fe-lt-open'); }
  });
  for (const type of ['keydown', 'focusout', 'mouseout']) doc.addEventListener(type, (e) => p.localTimeKeys(doc, e));
  // page.html draws the page again after a newer Save: the new nodes are read the next frame, and each pass drops the
  // records of its own wraps.
  let queue = [];
  const mo = new win.MutationObserver((records) => {
    if (!queue.length) win.requestAnimationFrame(() => { const q = queue; queue = []; q.filter((n) => n.isConnected).forEach(findIn); mo.takeRecords(); });
    for (const r of records) queue.push(...r.addedNodes);
  });
  findIn(doc.body);
  mo.observe(doc.body, { childList: true, subtree: true });
}

// The page source: one block scope, so the names stay the page's own and read each other as here.
export const LOCAL_TIMES_SCRIPT = `{ const ZONES = ${JSON.stringify(ZONES)}; const MONTHS = ${JSON.stringify(MONTHS)};
const isoDay = ${isoDay}; const dayIn = ${dayIn}; const zoneOf = ${zoneOf}; const findTimes = ${findTimes}; const tzOffset = ${tzOffset};
const instantOf = ${instantOf}; const toLocal = ${toLocal}; const relDay = ${relDay}; const localTimeKeys = ${localTimeKeys};
(${bindLocalTimes})(document, { findTimes, toLocal, relDay, localTimeKeys }); }`;
