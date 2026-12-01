// A Video block's Chapters rows in its Content panel (ours, as video sites list chapters: not read on the oracle).
// A chapter is a Description line that starts with a time ('1:30 Chorus', as video-chapters.js reads it). Each row
// edits, removes or plays its line; Add chapter writes the next line at the canvas video's current time. Every change
// goes back through the Description box itself (a change event on it), so it is one undo step on the Description and
// the published chapter buttons read the same text. Rows sort by time on leaving a box; a time past the video's
// length is marked. Pure text helpers first, then the panel's binding. It imports nothing.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const LEAD = /^(\s*)(\d{1,2}(?::[0-5]\d){1,2})(?=\s|$)/;
const secs = (s) => s.split(':').reduce((a, x) => a * 60 + Number(x), 0);
// 95 is '1:35', 3725 '1:02:05'.
const fmt = (x) => { x = Math.max(0, Math.floor(x)); const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = String(x % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
// A time box's text in seconds: '1:35', '95' or '1:02:05'; NaN for anything else.
const readTime = (s) => { s = String(s ?? '').trim(); return /^\d+(?::[0-5]?\d){0,2}$/.test(s) ? secs(s) : NaN; };
const lineOf = (t, name) => `${fmt(t)}${String(name ?? '').trim() ? ` ${String(name).trim()}` : ''}`;
const lines = (text) => String(text ?? '').split('\n');

// The Description's chapter lines, in order: { line: its index in the text, t: seconds, name }.
export const chaptersFromText = (text) => lines(text).flatMap((l, line) => {
  const m = LEAD.exec(l);
  return m ? [{ line, t: secs(m[2]), name: l.slice(m[0].length).replace(/^[\s\-–—:·|]+/, '').trim() }] : [];
});
// Chapter i (its place among the chapters) rewritten as t and name.
export const setChapter = (text, i, t, name) => {
  const c = chaptersFromText(text)[i], ls = lines(text);
  if (!c) return String(text ?? '');
  ls[c.line] = lineOf(t, name);
  return ls.join('\n');
};
// A new chapter line at the end.
export const addChapter = (text, t, name) => { const s = String(text ?? ''); return `${s}${s && !s.endsWith('\n') ? '\n' : ''}${lineOf(t, name)}`; };
// Chapter i's line taken out.
export const removeChapter = (text, i) => {
  const c = chaptersFromText(text)[i];
  return c ? lines(text).filter((_, n) => n !== c.line).join('\n') : String(text ?? '');
};
// The chapter lines in time order, in the places chapter lines held; other lines stay where they are.
export const sortChapters = (text) => {
  const cs = chaptersFromText(text), ls = lines(text), sorted = [...cs].sort((a, b) => a.t - b.t);
  const out = [...ls];
  cs.forEach((c, n) => { out[c.line] = ls[sorted[n].line]; });
  return out.join('\n');
};

// The rows under Description. duration is the clip's length in seconds (unknown: no mark).
export const chapterRowsHtml = (text, duration) => {
  const past = (t) => Number.isFinite(duration) && duration > 0 && t > duration;
  const rows = chaptersFromText(text).map((c, i) => `<div class="sp-row bp-vchap${past(c.t) ? ' is-past' : ''}" data-chapter="${i}"${past(c.t) ? ' title="Past the end of the video"' : ''}><input class="bp-vchap-time" type="text" inputmode="numeric" aria-label="Chapter ${i + 1} time" data-chapter-t="${i}" value="${fmt(c.t)}"${past(c.t) ? ' aria-invalid="true"' : ''}><input class="bp-vchap-name" type="text" aria-label="Chapter ${i + 1} name" data-chapter-name="${i}" value="${esc(c.name)}"><button type="button" class="bp-vchap-play" data-chapter-play="${i}" aria-label="Play from ${fmt(c.t)}">Play</button><button type="button" class="bp-vchap-remove" data-chapter-remove="${i}" aria-label="Remove chapter ${i + 1}">Remove</button></div>`).join('');
  return `<div class="bp-vchaps"><span class="sp-label">Chapters</span>${rows}<button type="button" class="bp-vchap-add" data-chapter-add>Add chapter</button></div>`;
};

// The panel's rows. video() is the selected block's video ({ src, length }); a press plays the canvas's own player.
export function bindChapterRows(panel, video) {
  const desc = () => panel.querySelector('[data-content="description"]');
  const write = (text) => { const d = desc(); if (!d || d.value === text) return; d.value = text; d.dispatchEvent(new Event('change', { bubbles: true })); };
  // The canvas's player of this clip, else the panel's preview.
  const player = () => {
    const src = video()?.src, frame = panel.ownerDocument.getElementById('site-frame')?.contentDocument;
    const own = src && [...(frame?.querySelectorAll('.sqs-block-video video') || [])].find((x) => x.getAttribute('src') === src);
    return own || panel.querySelector('.bp-vid-prev video');
  };
  panel.addEventListener('change', (e) => {
    const box = e.target.closest?.('[data-chapter-t], [data-chapter-name]'), d = desc();
    if (!box || !d) return;
    e.stopImmediatePropagation();
    const row = box.closest('[data-chapter]'), i = Number(row.dataset.chapter), c = chaptersFromText(d.value)[i];
    const t = readTime(row.querySelector('[data-chapter-t]').value);
    if (!c || !Number.isFinite(t)) { if (c) row.querySelector('[data-chapter-t]').value = fmt(c.t); return; }
    write(sortChapters(setChapter(d.value, i, t, row.querySelector('[data-chapter-name]').value)));
  }, true);
  panel.addEventListener('click', (e) => {
    const d = desc(), add = e.target.closest?.('[data-chapter-add]'), rm = e.target.closest?.('[data-chapter-remove]'), play = e.target.closest?.('[data-chapter-play]');
    if (!d || !(add || rm || play)) return;
    if (add) { const p = player(), t = p && Number.isFinite(p.currentTime) ? Math.round(p.currentTime) : 0; write(sortChapters(addChapter(d.value, t, 'New chapter'))); return; }
    const i = Number((rm || play).dataset[rm ? 'chapterRemove' : 'chapterPlay']);
    if (rm) { write(removeChapter(d.value, i)); return; }
    const c = chaptersFromText(d.value)[i], p = player();
    if (!c || !p) return;
    p.currentTime = c.t;
    p.play()?.catch?.(() => {});
  });
}
