// On the published page and in an export, a video player's Seek bar draws the part of the clip already loaded as a
// lighter band behind its thumb (--vp-loaded, with --vp-played for the part played), and while a mouse rests over the
// bar a label above it shows the time at that place, written as the time beside it is ('0:42'). A double-click on
// the picture switches full screen on and off; its two presses neither play nor pause, so a single press there waits
// a moment to see whether a second comes. A touch keeps its single tap. Full and Minimal controls get the band and the
// label; None has no bar and gets the double-click only. Ours, inferred: not read on the oracle. The page and Export
// HTML run it as VIDEO_SEEK_SCRIPT, so it names nothing outside itself but the time format it is handed.

import { VIDEO_CHAPTERS_SCRIPT } from './video-chapters.js';
import { VIDEO_TRIM_SCRIPT } from './video-trim.js';
import { VIDEO_TIME_LINK_SCRIPT } from './video-time-link.js';
import { seekFramesScript } from './video-scrub.js';
import { MEDIA_VOLUME_SCRIPT } from './media-volume.js';

// A time as the player writes it: 0:42, 1:05:09.
export const vpTime = (x) => { x = Math.floor(x); const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, sec = String(x % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`; };

export function bindVideoSeek(document, fmt) {
  const THUMB = 12; // the thumb's width in site.css: its middle runs from 6 px in to 6 px short of the end
  const playerOf = (t) => t?.closest?.('.native-video-player');
  // A trimmed video's part (video-trim.js): its start and length; the bar and the label read the part alone.
  const partOf = (v) => { const a = Number(v.dataset.trimStart) || 0, z = Number(v.dataset.trimEnd); return [a, Math.min(z > a ? z : Infinity, v.duration) - a]; };
  const pct = (n) => `${Math.max(0, Math.min(100, Math.round(n * 10000) / 100))}%`;
  const paint = (v) => {
    const s = playerOf(v)?.querySelector('.vp-seek'), [from, d] = partOf(v);
    if (!s || !Number.isFinite(d) || !d) return;
    // The loaded range that holds the play head, else the furthest one; within a twentieth of a second of the end is all of it.
    let end = 0;
    for (let i = 0; i < v.buffered.length; i++) { const a = v.buffered.start(i), b = v.buffered.end(i); if (a <= v.currentTime && v.currentTime <= b) { end = b; break; } end = Math.max(end, b); }
    s.classList.add('vp-loads');
    s.style.setProperty('--vp-loaded', from + d - end < 0.05 ? '100%' : pct((end - from) / d));
    s.style.setProperty('--vp-played', pct((v.currentTime - from) / d));
  };
  for (const k of ['progress', 'loadedmetadata', 'loadeddata', 'durationchange', 'canplaythrough', 'timeupdate', 'seeked', 'suspend']) document.addEventListener(k, (e) => { if (e.target.matches?.('.native-video-player video')) paint(e.target); }, true);
  for (const v of document.querySelectorAll('.native-video-player video')) paint(v);
  // Dragging Seek moves the played part with the thumb, before the video catches up.
  document.addEventListener('input', (e) => { if (e.target.matches?.('.vp-seek.vp-loads')) e.target.style.setProperty('--vp-played', `${e.target.value}%`); }, true);

  // The label: the time under the pointer, above the bar, while a mouse or pen is over Seek.
  const tipOf = (s) => {
    const bar = s.closest('.vp-bar');
    let tip = bar.querySelector('.vp-tip');
    if (!tip) { tip = document.createElement('span'); tip.className = 'vp-tip'; tip.setAttribute('aria-hidden', 'true'); tip.hidden = true; bar.append(tip); }
    return tip;
  };
  document.addEventListener('pointermove', (e) => {
    const s = e.target.closest?.('.vp-seek');
    if (!s || e.pointerType === 'touch') return;
    const v = playerOf(s)?.querySelector('video'), tip = tipOf(s), [from, d] = v ? partOf(v) : [0, NaN];
    if (!Number.isFinite(d) || !d) { tip.hidden = true; return; }
    const r = s.getBoundingClientRect(), along = Math.max(0, Math.min(1, (e.clientX - r.left - THUMB / 2) / Math.max(1, r.width - THUMB)));
    tip.textContent = fmt(along * d);
    tip.dataset.t = from + along * d; // video-chapters.js names the chapter there
    tip.style.left = `${s.offsetLeft + THUMB / 2 + along * (s.offsetWidth - THUMB)}px`;
    tip.hidden = false;
  }, true);
  document.addEventListener('pointerout', (e) => { const s = e.target.closest?.('.vp-seek'); if (s && !s.contains(e.relatedTarget)) { const t = s.closest('.vp-bar')?.querySelector('.vp-tip'); if (t) t.hidden = true; } }, true);

  // The double-click. A press on the picture (not a control, the bar or the menu) by a mouse is held back for the
  // time a second press may take, then let through as it was (VIDEO_SCRIPT plays or pauses); a second press cancels it.
  const WAIT = 250, held = new WeakMap(), ours = new WeakSet();
  let touched = false;
  document.addEventListener('pointerdown', (e) => { touched = e.pointerType === 'touch'; }, true);
  const onPicture = (e) => { const p = playerOf(e.target); return p && !e.target.closest('[data-vp], .vp-bar, .vp-menu') ? p : null; };
  document.addEventListener('click', (e) => {
    if (ours.has(e)) return;
    const p = onPicture(e);
    if (!p || !e.isTrusted || touched || e.pointerType === 'touch' || e.detail < 1) return;
    e.stopImmediatePropagation();
    clearTimeout(held.get(p)); held.delete(p);
    if (e.detail > 1) return;
    const target = e.target, init = { bubbles: true, cancelable: true, composed: true, detail: 1, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, button: e.button, buttons: e.buttons, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey };
    held.set(p, setTimeout(() => { held.delete(p); const again = new MouseEvent('click', init); ours.add(again); target.dispatchEvent(again); }, WAIT));
  }, true);
  document.addEventListener('dblclick', (e) => {
    const p = onPicture(e);
    if (!p || touched) return;
    clearTimeout(held.get(p)); held.delete(p);
    e.preventDefault();
    if (document.fullscreenElement === p) document.exitFullscreen?.(); else p.requestFullscreen?.()?.catch?.(() => {});
  }, true);
}
// Times in a Video's Description run with it, and the picture over the label (video-scrub.js, after the chapters so
// the label is whole), and the visitor's volume and Mute kept for the next video and visit (media-volume.js): one
// script, so the page and Export HTML name nothing new.
export const VIDEO_SEEK_SCRIPT = `(${bindVideoSeek})(document, ${vpTime});\n${VIDEO_CHAPTERS_SCRIPT}\n${VIDEO_TRIM_SCRIPT}\n${VIDEO_TIME_LINK_SCRIPT}\n${seekFramesScript(vpTime)}\n${MEDIA_VOLUME_SCRIPT}`;
