// An Audio block's transcript (ours, for podcasts and WCAG 1.2.1): the Content tab's Transcript box (b.sp.auTranscript,
// plain text, 50,000 characters at most) draws under the published player as a Transcript button that opens and closes
// the text. Blank lines part its paragraphs; a line that starts with a time (1:30 or 1:02:05) starts one of its own, and
// the time is a button that seeks the player there and plays. The line being heard is marked as the sound plays. The words
// are on the page (closed, hidden), so the Search Field finds them (search-find.js opens the transcript) and print shows
// it open (site.css). An empty box draws nothing.
export const TRANSCRIPT_MAX = 50000;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TIME = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)(?=\s|$)\s*/;
const clock = (t) => { const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };

// The text as paragraphs: [{ t, text }], t the seconds a timed paragraph starts at, null for one with no time.
export function transcriptLines(text) {
  const out = [];
  let cur = null;
  for (const raw of String(text ?? '').slice(0, TRANSCRIPT_MAX).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { cur = null; continue; }
    const m = line.match(TIME);
    if (m) { cur = { t: Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]), text: line.slice(m[0].length) }; out.push(cur); continue; }
    if (cur) cur.text = cur.text ? `${cur.text} ${line}` : line;
    else { cur = { t: null, text: line }; out.push(cur); }
  }
  return out;
}

// The button and the closed text, after the player (audio-block.js audioHtml). id, when given, ties the button to the text.
export function transcriptHtml(v, id = '') {
  const lines = transcriptLines(v?.auTranscript);
  if (!lines.length) return '';
  const ps = lines.map(({ t, text }) => (t === null ? `<p class="audio-tr-line">${esc(text)}</p>`
    : `<p class="audio-tr-line" data-t="${t}"><button type="button" class="audio-tr-at" data-t="${t}" aria-label="Play from ${clock(t)}">${clock(t)}</button> ${esc(text)}</p>`)).join('');
  const ctl = id ? ` aria-controls="${esc(id)}"` : '', tid = id ? ` id="${esc(id)}"` : '';
  return `<div class="audio-transcript"><button type="button" class="audio-tr-toggle" aria-expanded="false"${ctl}>Transcript</button><div class="audio-tr-text" role="region" aria-label="Transcript"${tid} hidden>${ps}</div></div>`;
}

// The button opens and closes the text; a time seeks its player and plays; the line being heard gets is-now. off(): the
// editor's canvas outside Preview, where nothing moves. Bound on the document once; TRANSCRIPT_SCRIPT runs it alone, so it
// names nothing outside itself.
export function bindTranscripts(doc, off = () => false) {
  const win = doc.defaultView;
  if (win.__audioTranscripts) return;
  win.__audioTranscripts = true;
  const playerOf = (tr) => { const p = tr && tr.previousElementSibling; return p && p.matches('.audio-player') ? p.querySelector('audio') : null; };
  doc.addEventListener('click', (e) => {
    const t = e.target.closest ? e.target : null, tr = t && t.closest('.audio-transcript');
    if (!tr || off()) return;
    const tog = t.closest('.audio-tr-toggle'), at = t.closest('.audio-tr-at');
    if (tog) {
      const text = tr.querySelector('.audio-tr-text'), open = text.hidden;
      text.hidden = !open;
      tog.setAttribute('aria-expanded', String(open));
    } else if (at) {
      const a = playerOf(tr);
      if (!a) return;
      a.currentTime = Number(at.dataset.t) || 0;
      a.play().catch(() => {});
    }
  });
  const mark = (a) => {
    const box = a.closest('.audio-player'), tr = box && box.nextElementSibling;
    if (!tr || !tr.matches('.audio-transcript')) return;
    const now = a.currentTime || 0;
    let hit = null;
    for (const p of tr.querySelectorAll('.audio-tr-line[data-t]')) if (Number(p.dataset.t) <= now + 0.05) hit = p;
    if (a.paused && !now) hit = null;
    for (const p of tr.querySelectorAll('.audio-tr-line.is-now')) if (p !== hit) { p.classList.remove('is-now'); p.removeAttribute('aria-current'); }
    if (hit && !hit.classList.contains('is-now')) { hit.classList.add('is-now'); hit.setAttribute('aria-current', 'true'); }
  };
  for (const type of ['timeupdate', 'seeked', 'play', 'ended']) {
    doc.addEventListener(type, (e) => { if (e.target instanceof win.HTMLAudioElement) mark(e.target); }, true);
  }
}
export const TRANSCRIPT_SCRIPT = `(${bindTranscripts})(document);`;

// Export Markdown: the paragraphs under the track, each timed one led by its time. md: the Markdown escape.
export const transcriptMarkdown = (v, md) => transcriptLines(v?.auTranscript).map(({ t, text }) => (t === null ? md(text) : `${clock(t)} ${md(text)}`)).join('\n\n');
