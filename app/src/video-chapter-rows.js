// A Video block's Chapters rows (ours, as video sites list chapters: not read on the oracle). The Content panel lists
// each Description line that starts with a time ('1:30 Chorus', as video-chapters.js reads it) as a row: a time box,
// a name box, Play and Remove. Add chapter writes a new line at the canvas video's current time. Every change
// rewrites the Description's text and hands it to the Description's own field, so it is one undo step there and the
// published chapter buttons read the same lines. Rows sort by time on leaving a box; a time past the clip's length
// is marked.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const LEAD = /^\s*(\d{1,2}(?::[0-5]\d){1,2})(?=\s|$)/;
const secs = (s) => s.split(':').reduce((a, x) => a * 60 + Number(x), 0);
// 95 is '1:35', 3725 '1:02:05'.
const fmt = (x) => { x = Math.max(0, Math.floor(x)); const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = String(x % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
// A box's time: '1:35', '95' or '1:02:05'; null when it is not one.
export const readTime = (s) => { s = String(s ?? '').trim(); return /^\d+(?::[0-5]?\d){0,2}$/.test(s) ? secs(s) : null; };
const lines = (text) => String(text ?? '').split('\n');
const lineOf = (t, name) => `${fmt(t)}${name ? ` ${name}` : ''}`;

// Each chapter line: { line: its index in the text, t: seconds, name }.
export const chaptersFromText = (text) => lines(text).flatMap((l, line) => {
  const m = LEAD.exec(l);
  return m ? [{ line, t: secs(m[1]), name: l.slice(m[0].length).replace(/^[\s\-–—:·|]+/, '').trim() }] : [];
});
// The i-th chapter's line written again with this time and name; the other lines stay as they are.
export const setChapter = (text, i, t, name) => {
  const c = chaptersFromText(text)[i], all = lines(text);
  if (!c) return String(text ?? '');
  all[c.line] = lineOf(t, String(name ?? '').trim());
  return all.join('\n');
};
// The text without its last line breaks, read back from the end: /\n+$/ tried every line break of a run that does not
// end the text, so a long run of blank lines before a word took time with the square of its length.
const trimBreaks = (s) => {
  let end = s.length;
  while (end && s.charCodeAt(end - 1) === 10) end--;
  return s.slice(0, end);
};
// A new chapter line at the end.
export const addChapter = (text, t, name) => { const s = trimBreaks(String(text ?? '')); return `${s ? `${s}\n` : ''}${lineOf(t, String(name ?? '').trim())}`; };
// The i-th chapter's line taken out.
export const removeChapter = (text, i) => {
  const c = chaptersFromText(text)[i], all = lines(text);
  if (!c) return String(text ?? '');
  all.splice(c.line, 1);
  return all.join('\n');
};
// The chapter lines in time order, in the places chapter lines held; the other lines stay put. The text is split once:
// splitting it again for each chapter took time with the number of chapters times the text's length.
export const sortChapters = (text) => {
  const was = lines(text), all = [...was], cs = chaptersFromText(text), sorted = [...cs].sort((a, b) => a.t - b.t);
  cs.forEach((c, k) => { all[c.line] = was[sorted[k].line]; });
  return all.join('\n');
};

// The rows, under the Description. duration in seconds (or '1:24' as a clip's stored length); a row past it is marked.
export const chapterRowsHtml = (text, duration) => {
  const d = typeof duration === 'number' ? duration : readTime(duration), cs = chaptersFromText(text);
  const row = (c, i) => {
    const past = d > 0 && c.t > d;
    return `<div class="sp-row bp-vchap-row${past ? ' is-past' : ''}" data-chapter="${i}"${past ? ' title="Past the end of the video"' : ''}>`
      + `<input class="bp-vchap-time" type="text" inputmode="numeric" aria-label="Chapter ${i + 1} time" aria-invalid="${past}" data-chapter-time value="${fmt(c.t)}">`
      + `<input class="bp-vchap-name" type="text" aria-label="Chapter ${i + 1} name" placeholder="Name" data-chapter-name value="${esc(c.name)}">`
      + `<button type="button" class="bp-vchap-btn" data-chapter-act="play" aria-label="Play from ${fmt(c.t)}">Play</button>`
      + `<button type="button" class="bp-vchap-btn" data-chapter-act="remove" aria-label="Remove chapter ${i + 1}">Remove</button></div>`;
  };
  return `<div class="bp-vchap">${cs.length ? `<div class="bp-vchap-head">Chapters</div>${cs.map(row).join('')}` : ''}<button type="button" class="bp-vchap-add" data-chapter-act="add">Add chapter</button></div>`;
};

// The rows' boxes and buttons. clip() is the canvas video (the panel's preview when the canvas has none).
export function bindChapterRows(panel, clip) {
  const field = () => panel.querySelector('textarea[data-content="description"]');
  const write = (next) => {
    const f = field();
    if (!f || next === f.value) return;
    f.value = next;
    f.dispatchEvent(new Event('change', { bubbles: true })); // the Description's own setter: one undo step
  };
  panel.addEventListener('change', (e) => {
    const box = e.target.closest?.('[data-chapter-time], [data-chapter-name]'), r = box?.closest('[data-chapter]'), f = field();
    if (!r || !f) return;
    e.stopImmediatePropagation();
    const i = Number(r.dataset.chapter), c = chaptersFromText(f.value)[i], t = readTime(r.querySelector('[data-chapter-time]').value);
    if (!c) return;
    if (t == null) { r.querySelector('[data-chapter-time]').value = fmt(c.t); return; }
    write(sortChapters(setChapter(f.value, i, t, r.querySelector('[data-chapter-name]').value)));
  }, true);
  panel.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-chapter-act]'), f = field();
    if (!b || !f) return;
    const act = b.dataset.chapterAct, i = Number(b.closest('[data-chapter]')?.dataset.chapter), v = clip();
    if (act === 'add') write(sortChapters(addChapter(f.value, v ? v.currentTime : 0, 'Chapter')));
    else if (act === 'remove') write(removeChapter(f.value, i));
    else if (act === 'play' && v) { const c = chaptersFromText(f.value)[i]; if (c) { v.currentTime = c.t; v.play()?.catch?.(() => {}); } }
  });
}
