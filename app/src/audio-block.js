// The Audio block's player (ours: the oracle's player look is not read, O2). Upload File reads an .mp3, .m4a, .wav or .ogg
// file from this computer into the block as a data URL (b.sp.auSrc), 20 MB at most; nothing is uploaded. The tile draws
// Play/Pause, a seek bar with its time ('0:12 / 3:05'), the Title and Artist lines and, with Download Link on, a Download
// link. Minimal (the default) is one bar, Classic a taller card; Color Dark or Light. The player plays in Preview, on the
// published page and in Export HTML (AUDIO_SCRIPT); the editor's canvas draws it and keeps it still. After the time, a
// Speed button ('1x') opens the video player's Speed list (video-keys.js RATES); the pick is kept in this browser and the
// next Audio played starts at it. Two or more on a page play one after another (audio-next.js). A transcript opens under
// the player (audio-transcript.js). An uploaded file's seek bar draws its waveform (audio-wave.js). Published, the Speed menu ends
// with Copy link at the current time, and #block-<id>&t=83 opens the page with that sound at 1:23 (audio-time-link.js).
import { MEDIA_SESSION_SCRIPT } from './media-session.js';
import { RATES } from './video-keys.js';
import { AUDIO_NEXT_SCRIPT } from './audio-next.js';
import { transcriptHtml, TRANSCRIPT_SCRIPT } from './audio-transcript.js';
import { waveHtml, readPeaks } from './audio-wave.js';
import { AUDIO_TIME_LINK_SCRIPT } from './audio-time-link.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const AUDIO_MAX = 20 * 1024 * 1024;
const AUDIO_TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg' };
export const AUDIO_ACCEPT = '.mp3,.m4a,.wav,.ogg,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,audio/x-wav,audio/ogg';
export const audioTime = (secs) => { const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// A file from this computer: { src, name, length, peaks } or { error } with the note to show.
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
  return { src, name: file.name, length: Math.round(length * 10) / 10, peaks: await readPeaks(src) };
}

const ICON = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
const PLAY = ICON('M8 5v14l11-7z'), PAUSE = ICON('M7 5h4v14H7zM13 5h4v14h-4z');
export function audioHtml(b) {
  const v = b.sp || {}, src = v.auSrc || '', title = v.auTitle || '', artist = v.auArtist || '';
  const classic = v.auStyle === 'legacy', light = v.auColor === 'light';
  const play = `<button type="button" class="audio-play" aria-label="${esc(`Play${title ? ` ${title}` : ''}`)}"${src ? '' : ' disabled'}><span class="audio-i-play">${PLAY}</span><span class="audio-i-pause">${PAUSE}</span></button>`;
  const meta = title || artist ? `<div class="audio-meta">${title ? `<div class="audio-title">${esc(title)}</div>` : ''}${artist ? `<div class="audio-artist">${esc(artist)}</div>` : ''}</div>` : '';
  const seek = `<input type="range" class="audio-seek" aria-label="Seek" min="0" max="${Number(v.auLength) || 0}" step="any" value="0" style="--p:0%"${src ? '' : ' disabled'}>`;
  const wave = src ? waveHtml(v) : '', seeker = wave ? `<span class="audio-wave-box">${seek}${wave}</span>` : seek;
  const time = `<span class="audio-time">0:00 / ${audioTime(Number(v.auLength))}</span>`;
  const download = src && v.auDownload ? `<a class="audio-download" href="${esc(src)}" download="${esc(v.auName || 'audio')}">Download</a>` : '';
  const audio = src ? `<audio src="${esc(src)}" preload="metadata"></audio>` : '';
  const rows = RATES.map((r) => `<button type="button" role="menuitemradio" class="audio-rate" tabindex="-1" aria-checked="${r === 1}" data-au-rate="${r}">${r}x</button>`).join('');
  const speed = `<span class="audio-speed-wrap"><button type="button" class="audio-speed" aria-haspopup="menu" aria-expanded="false" aria-label="Speed 1x"${src ? '' : ' disabled'}>1x</button><span class="audio-speeds" role="menu" aria-label="Speed" hidden>${rows}</span></span>`;
  const bar = `<div class="audio-bar">${seeker}${time}${speed}</div>`;
  const body = classic ? `${meta}<div class="audio-row">${play}${bar}</div>${download}` : `${play}${meta}${bar}${download}`;
  return `<div class="audio-player ${classic ? 'audio-classic' : 'audio-minimal'} ${light ? 'color-light' : 'color-dark'}" role="group" tabindex="0" aria-label="${esc(title ? `Audio: ${title}` : 'Audio')}" data-title="${esc(title)}">${audio}${body}</div>${transcriptHtml(v, b.id ? `audio-tr-${b.id}` : '')}`;
}

// Play/Pause, the seek bar and the keys: Space plays or pauses, Left and Right go 5 seconds, Home and End to the ends, Up and
// Down the volume, > and < step the speed along rates. One player plays at a time. off(): the editor's canvas, outside
// Preview, where the player stays still. Bound on the document once; it finds the players as they come (page.html and the
// canvas draw them anew). AUDIO_SCRIPT passes rates, as its text runs alone.
export function bindAudioPlayers(doc, off = () => false, rates = RATES) {
  const win = doc.defaultView;
  if (win.__audioPlayers) return;
  win.__audioPlayers = true;
  const fmt = (secs) => { const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const partsOf = (el) => {
    const box = el && el.closest ? el.closest('.audio-player') : null, a = box && box.querySelector('audio');
    return a ? { box, a, play: box.querySelector('.audio-play'), seek: box.querySelector('.audio-seek'), time: box.querySelector('.audio-time'), speed: box.querySelector('.audio-speed'), menu: box.querySelector('.audio-speeds') } : null;
  };
  // The speed picked last, kept in this browser (a window value where storage is shut).
  const KEY = 'fluid-editor:audio-rate';
  const kept = () => { let r = win.__audioRate; try { r = Number(win.localStorage.getItem(KEY)) || r; } catch { /* storage shut */ } return rates.includes(r) ? r : null; };
  const keep = (r) => { win.__audioRate = r; try { win.localStorage.setItem(KEY, String(r)); } catch { /* storage shut */ } };
  const rate = (p, r) => { p.a.defaultPlaybackRate = r; p.a.playbackRate = r; keep(r); draw(p); };
  const step = (p, up) => { const now = p.a.playbackRate; rate(p, up ? rates.find((x) => x > now + 1e-9) ?? rates[rates.length - 1] : [...rates].reverse().find((x) => x < now - 1e-9) ?? rates[0]); };
  const shut = (p, back) => { if (!p.menu || p.menu.hidden) return; p.menu.hidden = true; p.speed.setAttribute('aria-expanded', 'false'); if (back) p.speed.focus(); };
  const items = (p) => [...p.menu.querySelectorAll('.audio-rate, .audio-link')]; // the link row (audio-time-link.js) last
  const draw = (p) => {
    const d = Number.isFinite(p.a.duration) ? p.a.duration : Number(p.seek.max) || 0, t = p.a.currentTime || 0, on = !p.a.paused, title = p.box.dataset.title;
    p.time.textContent = `${fmt(t)} / ${fmt(d)}`;
    p.seek.max = String(d);
    p.seek.value = String(t);
    p.seek.style.setProperty('--p', `${d ? Math.min(100, (t / d) * 100) : 0}%`);
    p.box.style.setProperty('--p', p.seek.style.getPropertyValue('--p'));
    p.seek.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
    p.box.classList.toggle('is-playing', on);
    p.play.setAttribute('aria-label', `${on ? 'Pause' : 'Play'}${title ? ` ${title}` : ''}`);
    if (!p.speed) return;
    const r = p.a.playbackRate;
    p.speed.textContent = `${r}x`;
    p.speed.setAttribute('aria-label', `Speed ${r}x`);
    for (const x of p.menu.querySelectorAll('.audio-rate')) x.setAttribute('aria-checked', String(Number(x.dataset.auRate) === r));
  };
  const toggle = (p) => { if (p.a.paused) p.a.play().catch(() => {}); else p.a.pause(); };
  const go = (p, t) => { const d = Number.isFinite(p.a.duration) ? p.a.duration : 0; p.a.currentTime = Math.max(0, d ? Math.min(d, t) : t); draw(p); };
  for (const type of ['loadedmetadata', 'durationchange', 'timeupdate', 'play', 'pause', 'ended', 'seeked', 'ratechange']) {
    doc.addEventListener(type, (e) => {
      const p = e.target instanceof win.HTMLAudioElement ? partsOf(e.target) : null;
      if (!p) return;
      if (type === 'play') {
        for (const other of doc.querySelectorAll('.audio-player audio')) if (other !== p.a && !other.paused) other.pause();
        // The next Audio played starts at the speed picked last.
        const r = kept();
        if (r && r !== p.a.playbackRate) { p.a.defaultPlaybackRate = r; p.a.playbackRate = r; }
      }
      draw(p);
    }, true);
  }
  doc.addEventListener('click', (e) => {
    const t = e.target.closest ? e.target : null, p = t && partsOf(t);
    // A press anywhere but in a Speed menu or on its button closes the menus open.
    const inSpeed = p && t.closest('.audio-speed-wrap');
    for (const box of doc.querySelectorAll('.audio-player')) { const q = partsOf(box); if (q && !(inSpeed && q.box === p.box)) shut(q, false); }
    if (!p || off()) return;
    if (t.closest('.audio-play')) toggle(p);
    else if (t.closest('.audio-rate')) { rate(p, Number(t.closest('.audio-rate').dataset.auRate)); shut(p, true); }
    else if (t.closest('.audio-speed') && p.menu) {
      if (!p.menu.hidden) { shut(p, false); return; }
      p.menu.hidden = false;
      p.speed.setAttribute('aria-expanded', 'true');
      (items(p).find((x) => x.getAttribute('aria-checked') === 'true') || items(p)[0]).focus();
    }
  });
  doc.addEventListener('input', (e) => {
    const p = e.target.matches && e.target.matches('.audio-seek') ? partsOf(e.target) : null;
    if (!p) return;
    if (off()) { draw(p); return; }
    go(p, Number(e.target.value));
  });
  // Over a waveform the bars up to the pointer draw lighter (--h); off it, none.
  const near = (e, on) => { const s = e.target.closest && e.target.closest('.audio-wave-box .audio-seek'), r = s && s.getBoundingClientRect(); if (r && r.width && !off()) s.parentElement.style.setProperty('--h', on ? `${Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))}%` : '0%'); };
  doc.addEventListener('pointermove', (e) => near(e, true));
  doc.addEventListener('pointerout', (e) => near(e, false));
  doc.addEventListener('keydown', (e) => {
    const p = partsOf(e.target);
    if (!p || off() || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key, tag = e.target.tagName;
    // In the open Speed menu: Up and Down go round its rows, Home and End to the ends, Escape back to the button.
    if (p.menu && !p.menu.hidden && e.target.closest('.audio-speeds')) {
      const rows = items(p), at = rows.indexOf(e.target);
      if (k === 'Escape') { shut(p, true); e.stopImmediatePropagation(); }
      else if (k === 'ArrowDown' || k === 'ArrowUp') rows[(at + (k === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus();
      else if (k === 'Home' || k === 'End') rows[k === 'Home' ? 0 : rows.length - 1].focus();
      else if (k === 'Tab') { shut(p, false); return; }
      else return;
      e.preventDefault();
      return;
    }
    // > and < (or Shift with period and comma) step the speed, as on a video (video-keys.js).
    const sp = k === '>' || (e.shiftKey && e.code === 'Period') ? true : k === '<' || (e.shiftKey && e.code === 'Comma') ? false : null;
    if (sp !== null) { step(p, sp); e.preventDefault(); return; }
    // A focused button or link takes Space and Enter as its own press.
    if ((k === ' ' || k === 'Enter') && (tag === 'BUTTON' || tag === 'A')) return;
    if (k === ' ') toggle(p);
    else if (k === 'ArrowRight' || k === 'ArrowLeft') go(p, p.a.currentTime + (k === 'ArrowRight' ? 5 : -5));
    else if (k === 'Home') go(p, 0);
    else if (k === 'End') go(p, Number.isFinite(p.a.duration) ? p.a.duration : 0);
    // Up unmutes, as on a video (video-keys.js); the volume is kept for the next Audio and video (media-volume.js).
    else if (k === 'ArrowUp' || k === 'ArrowDown') { if (k === 'ArrowUp') p.a.muted = false; p.a.volume = Math.max(0, Math.min(1, Math.round((p.a.volume + (k === 'ArrowUp' ? 0.1 : -0.1)) * 10) / 10)); }
    else return;
    e.preventDefault();
  });
  for (const a of doc.querySelectorAll('.audio-player audio')) if (a.readyState > 0) draw(partsOf(a));
}
export const AUDIO_SCRIPT = `(${bindAudioPlayers})(document, undefined, ${JSON.stringify(RATES)});\n${MEDIA_SESSION_SCRIPT}\n${AUDIO_NEXT_SCRIPT}\n${TRANSCRIPT_SCRIPT}\n${AUDIO_TIME_LINK_SCRIPT}`;
