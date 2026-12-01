// The Audio block's player (ours: the oracle's player look is not read, O2). Upload File reads an .mp3, .m4a, .wav or .ogg
// file from this computer into the block as a data URL (b.sp.auSrc), 20 MB at most; nothing is uploaded. The tile draws
// Play/Pause, a seek bar with its time ('0:12 / 3:05'), the Title and Artist lines and, with Download Link on, a Download
// link. Minimal (the default) is one bar, Classic a taller card; Color Dark or Light. The player plays in Preview, on the
// published page and in Export HTML (AUDIO_SCRIPT); the editor's canvas draws it and keeps it still.
import { MEDIA_SESSION_SCRIPT } from './media-session.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const AUDIO_MAX = 20 * 1024 * 1024;
const AUDIO_TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg' };
export const AUDIO_ACCEPT = '.mp3,.m4a,.wav,.ogg,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/x-wav,audio/ogg';
export const audioTime = (secs) => { const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// A file from this computer: { src, name, length } or { error } with the note to show.
export async function readAudioFile(file) {
  const ext = (file.name.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
  if (!AUDIO_TYPES[ext] && !/^audio\//.test(file.type)) return { error: 'That file is not an .mp3, .m4a, .wav or .ogg' };
  if (file.size > AUDIO_MAX) return { error: 'That sound file is over 20 MB' };
  let src = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(file); });
  if (typeof src !== 'string') return { error: 'That file cannot be read' };
  // A file the browser names no type for gets the one its ending says.
  if (!src.startsWith('data:audio/')) src = `data:${AUDIO_TYPES[ext] || 'audio/mpeg'};base64,${src.slice(src.indexOf(',') + 1)}`;
  // Its length, when the browser can read it within two seconds: the time line shows it before the player loads.
  const length = await new Promise((ok) => { const a = new Audio(); const done = () => ok(Number.isFinite(a.duration) ? a.duration : 0); a.onloadedmetadata = done; a.onerror = () => ok(0); setTimeout(done, 2000); a.preload = 'metadata'; a.src = src; });
  return { src, name: file.name, length: Math.round(length * 10) / 10 };
}

const ICON = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
const PLAY = ICON('M8 5v14l11-7z'), PAUSE = ICON('M7 5h4v14H7zM13 5h4v14h-4z');
export function audioHtml(b) {
  const v = b.sp || {}, src = v.auSrc || '', title = v.auTitle || '', artist = v.auArtist || '';
  const classic = v.auStyle === 'legacy', light = v.auColor === 'light';
  const play = `<button type="button" class="audio-play" aria-label="${esc(`Play${title ? ` ${title}` : ''}`)}"${src ? '' : ' disabled'}><span class="audio-i-play">${PLAY}</span><span class="audio-i-pause">${PAUSE}</span></button>`;
  const meta = title || artist ? `<div class="audio-meta">${title ? `<div class="audio-title">${esc(title)}</div>` : ''}${artist ? `<div class="audio-artist">${esc(artist)}</div>` : ''}</div>` : '';
  const seek = `<input type="range" class="audio-seek" aria-label="Seek" min="0" max="${Number(v.auLength) || 0}" step="any" value="0" style="--p:0%"${src ? '' : ' disabled'}>`;
  const time = `<span class="audio-time">0:00 / ${audioTime(Number(v.auLength))}</span>`;
  const download = src && v.auDownload ? `<a class="audio-download" href="${esc(src)}" download="${esc(v.auName || 'audio')}">Download</a>` : '';
  const audio = src ? `<audio src="${esc(src)}" preload="metadata"></audio>` : '';
  const bar = `<div class="audio-bar">${seek}${time}</div>`;
  const body = classic ? `${meta}<div class="audio-row">${play}${bar}</div>${download}` : `${play}${meta}${bar}${download}`;
  return `<div class="audio-player ${classic ? 'audio-classic' : 'audio-minimal'} ${light ? 'color-light' : 'color-dark'}" role="group" tabindex="0" aria-label="${esc(title ? `Audio: ${title}` : 'Audio')}" data-title="${esc(title)}">${audio}${body}</div>`;
}

// Play/Pause, the seek bar and the keys: Space plays or pauses, Left and Right go 5 seconds, Home and End to the ends, Up and
// Down the volume. One player plays at a time. off(): the editor's canvas, outside Preview, where the player stays still.
// Bound on the document once; it finds the players as they come (page.html and the canvas draw them anew).
export function bindAudioPlayers(doc, off = () => false) {
  const win = doc.defaultView;
  if (win.__audioPlayers) return;
  win.__audioPlayers = true;
  const fmt = (secs) => { const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const partsOf = (el) => {
    const box = el && el.closest ? el.closest('.audio-player') : null, a = box && box.querySelector('audio');
    return a ? { box, a, play: box.querySelector('.audio-play'), seek: box.querySelector('.audio-seek'), time: box.querySelector('.audio-time') } : null;
  };
  const draw = (p) => {
    const d = Number.isFinite(p.a.duration) ? p.a.duration : Number(p.seek.max) || 0, t = p.a.currentTime || 0, on = !p.a.paused, title = p.box.dataset.title;
    p.time.textContent = `${fmt(t)} / ${fmt(d)}`;
    p.seek.max = String(d);
    p.seek.value = String(t);
    p.seek.style.setProperty('--p', `${d ? Math.min(100, (t / d) * 100) : 0}%`);
    p.seek.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
    p.box.classList.toggle('is-playing', on);
    p.play.setAttribute('aria-label', `${on ? 'Pause' : 'Play'}${title ? ` ${title}` : ''}`);
  };
  const toggle = (p) => { if (p.a.paused) p.a.play().catch(() => {}); else p.a.pause(); };
  const go = (p, t) => { const d = Number.isFinite(p.a.duration) ? p.a.duration : 0; p.a.currentTime = Math.max(0, d ? Math.min(d, t) : t); draw(p); };
  for (const type of ['loadedmetadata', 'durationchange', 'timeupdate', 'play', 'pause', 'ended', 'seeked']) {
    doc.addEventListener(type, (e) => {
      const p = e.target instanceof win.HTMLAudioElement ? partsOf(e.target) : null;
      if (!p) return;
      if (type === 'play') for (const other of doc.querySelectorAll('.audio-player audio')) if (other !== p.a && !other.paused) other.pause();
      draw(p);
    }, true);
  }
  doc.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('.audio-play'), p = btn && partsOf(btn);
    if (!p || off()) return;
    toggle(p);
  });
  doc.addEventListener('input', (e) => {
    const p = e.target.matches && e.target.matches('.audio-seek') ? partsOf(e.target) : null;
    if (!p) return;
    if (off()) { draw(p); return; }
    go(p, Number(e.target.value));
  });
  doc.addEventListener('keydown', (e) => {
    const p = partsOf(e.target);
    if (!p || off() || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key, tag = e.target.tagName;
    // A focused button or link takes Space and Enter as its own press.
    if ((k === ' ' || k === 'Enter') && (tag === 'BUTTON' || tag === 'A')) return;
    if (k === ' ') toggle(p);
    else if (k === 'ArrowRight' || k === 'ArrowLeft') go(p, p.a.currentTime + (k === 'ArrowRight' ? 5 : -5));
    else if (k === 'Home') go(p, 0);
    else if (k === 'End') go(p, Number.isFinite(p.a.duration) ? p.a.duration : 0);
    else if (k === 'ArrowUp' || k === 'ArrowDown') p.a.volume = Math.max(0, Math.min(1, Math.round((p.a.volume + (k === 'ArrowUp' ? 0.1 : -0.1)) * 10) / 10));
    else return;
    e.preventDefault();
  });
  for (const a of doc.querySelectorAll('.audio-player audio')) if (a.readyState > 0) draw(partsOf(a));
}
export const AUDIO_SCRIPT = `(${bindAudioPlayers})(document);\n${MEDIA_SESSION_SCRIPT}`;
