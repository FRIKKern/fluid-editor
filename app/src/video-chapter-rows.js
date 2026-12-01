// A Video block's Chapters rows (ours, as video-chapters.js: not read on the oracle). Under the Content tab's
// Description, one row per line that starts with a time ('1:30 Chorus'): its time box, its name box, Play and Remove.
// Add chapter writes the next line at the canvas video's place. The Description stays the one store, so the published
// chapter buttons and Copy link at time read it as before. A row's edit rewrites its own line and the chapter lines sort
// by time; each change is one undo step on the Description (editor.js). A time past the clip's length is marked.
import { parseTime, formatTime } from './video-trim.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// A time at a line's start, as video-chapters.js reads it; the rest of the line, less its separators, names it.
const LEAD = /^(\s*)(\d{1,2}(?::[0-5]\d){1,2})(?=\s|$)/;
const lines = (text) => String(text ?? '').split('\n');
const lineOf = (indent, t, name) => `${indent}${formatTime(t)}${name ? ` ${name}` : ''}`;

// Each chapter line: { line: its index in the text, t: seconds, name }.
export const chaptersFromText = (text) => lines(text).flatMap((l, line) => {
  const m = LEAD.exec(l);
  return m ? [{ line, t: parseTime(m[2]), name: l.slice(m[0].length).replace(/^[\s\-–—:·|]+/, '').trim() }] : [];
});
// Chapter i at t, named name: its line is written again, the rest of the text is as it was.
export const setChapter = (text, i, t, name) => {
  const c = chaptersFromText(text)[i], ls = lines(text);
  if (!c) return String(text ?? '');
  ls[c.line] = lineOf(LEAD.exec(ls[c.line])[1], t, String(name ?? '').trim());
  return ls.join('\n');
};
export const addChapter = (text, t, name) => {
  const s = String(text ?? ''), l = lineOf('', t, String(name ?? '').trim());
  return !s ? l : s.endsWith('\n') ? s + l : `${s}\n${l}`;
};
export const removeChapter = (text, i) => {
  const c = chaptersFromText(text)[i];
  return c ? lines(text).filter((_, n) => n !== c.line).join('\n') : String(text ?? '');
};
// The chapter lines in time order, in the places chapter lines held; other lines stay put.
export const sortChapters = (text) => {
  const cs = chaptersFromText(text), ls = lines(text), sorted = [...cs].sort((a, b) => a.t - b.t).map((c) => ls[c.line]);
  cs.forEach((c, n) => { ls[c.line] = sorted[n]; });
  return ls.join('\n');
};

// The rows. duration (seconds, may be unknown) marks a time past the clip's end.
export const chapterRowsHtml = (text, duration) => {
  const cs = chaptersFromText(text), d = Number(duration);
  const rows = cs.map((c, i) => {
    const past = d > 0 && c.t > d, at = formatTime(c.t);
    return `<div class="sp-row bp-vchap${past ? ' is-past' : ''}" data-chapter="${i}"${past ? ' title="Past the end of the video"' : ''}>`
      + `<input class="bp-vtrim-time bp-vchap-time" type="text" inputmode="numeric" placeholder="0:00" aria-label="Chapter ${i + 1} time" data-chapter-time value="${at}"${past ? ' aria-invalid="true"' : ''}>`
      + `<input class="bp-vchap-name" type="text" placeholder="Name" aria-label="Chapter ${i + 1} name" data-chapter-name value="${esc(c.name)}">`
      + `<button type="button" class="bp-vchap-btn" data-chapter-play aria-label="Play from ${at}">▶</button>`
      + `<button type="button" class="bp-vchap-btn" data-chapter-remove aria-label="Remove chapter ${i + 1}">×</button></div>`;
  }).join('');
  return `${cs.length ? '<div class="bp-video-head">Chapters</div>' : ''}${rows}<button type="button" class="bp-vtrim-set bp-vchap-add" data-chapter-add>Add chapter</button>`;
};

// text() is the selected Video's Description, write(next) stores it as one undo step, video() the canvas <video>.
export function bindChapterRows(panel, text, write, video) {
  const rowOf = (e) => e.target.closest?.('[data-chapter]');
  panel.addEventListener('change', (e) => {
    const row = rowOf(e);
    if (!row) return;
    e.stopImmediatePropagation();
    const i = Number(row.dataset.chapter), now = text(), c = chaptersFromText(now)[i];
    if (!c) return;
    const t = parseTime(row.querySelector('[data-chapter-time]').value), name = row.querySelector('[data-chapter-name]').value;
    const next = Number.isFinite(t) && t !== null ? sortChapters(setChapter(now, i, t, name)) : now;
    if (next !== now) write(next); else row.querySelector('[data-chapter-time]').value = formatTime(c.t);
  }, true);
  panel.addEventListener('click', (e) => {
    const row = rowOf(e), now = text();
    if (e.target.closest?.('[data-chapter-add]')) {
      const v = video();
      write(addChapter(now, Math.floor(v?.currentTime || 0), `Chapter ${chaptersFromText(now).length + 1}`));
    } else if (row && e.target.closest('[data-chapter-remove]')) write(removeChapter(now, Number(row.dataset.chapter)));
    else if (row && e.target.closest('[data-chapter-play]')) {
      const v = video(), c = chaptersFromText(now)[Number(row.dataset.chapter)];
      if (v && c) { v.currentTime = c.t; v.play()?.catch?.(() => {}); }
    }
  });
}
