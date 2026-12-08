// A published video's link at the current time. Full controls' Settings menu gets a row under Speed, 'Copy link at
// 1:05' (the time follows the play head while the menu is open), and a right press, or a long press on a phone, on the
// picture opens a small menu with Copy link and Copy link at 1:05; None and Minimal controls get that menu only. The
// link is the page's address ending #<block>&t=65, which video-chapters.js opens at that time; a trimmed video counts
// from its Start at (video-trim.js), as its time does; a video with no time yet copies the plain link. The row reads
// Copied for two seconds and a polite line says so. Ours, as video sites share at a time: not read on the oracle.
// The page, Preview and Export HTML run it as VIDEO_TIME_LINK_SCRIPT, appended to VIDEO_SEEK_SCRIPT, so it names
// nothing outside itself but the functions it is handed. The Loop row under Copy link comes with it (video-loop-menu.js).
import { formatTime } from './video-trim.js';
import { videoTrimBounds } from './video-trim-bounds.js';
import { VIDEO_LOOP_SCRIPT } from './video-loop-menu.js';

// The page's address, its own hash dropped, at block id and secs into the video (start: the trimmed part's start).
export const timeLink = (href, id, secs, start) => {
  const from = Number(start);
  const at = Math.floor(Number(secs) - (Number.isFinite(from) ? Math.max(0, from) : 0));
  return `${String(href).split('#')[0]}#${encodeURIComponent(String(id).toWellFormed())}${Number.isSafeInteger(at) && at > 0 ? `&t=${at}` : ''}`;
};

// The Settings menu's row; no time yet reads Copy link.
export const copyRowHtml = (time) => `<button type="button" role="menuitem" class="vp-row" data-vp-link="at">${time ? `Copy link at ${time}` : 'Copy link'}</button>`;

export function bindVideoTimeLinks(document, fmt, timeLink, copyRowHtml, bounds = videoTrimBounds) {
  const win = document.defaultView, HOLD = 600;
  const playerOf = (t) => t?.closest?.('.native-video-player');
  const blockOf = (p) => p?.closest('.sqs-block-video');
  const startOf = (v) => v ? bounds(v)[0] : 0;
  const nowOf = (v) => Math.floor(Math.max(0, (v?.currentTime || 0) - startOf(v)));
  const label = (v) => (nowOf(v) > 0 ? fmt(nowOf(v)) : '');
  const link = (p, at) => { const v = p.querySelector('video'); return timeLink(win.location.href, blockOf(p)?.id || '', at ? v?.currentTime : 0, at ? startOf(v) : 0); };

  // The row under Speed, put in when missing (the canvas may be drawn again), with the time now.
  const rowOf = (p) => {
    const home = p?.querySelector('.vp-home');
    if (!home) return null;
    let row = home.querySelector('[data-vp-link]');
    if (!row) { home.insertAdjacentHTML('beforeend', copyRowHtml('')); row = home.lastElementChild; }
    return row;
  };
  const rowText = (v) => { const t = label(v); return t ? `Copy link at ${t}` : 'Copy link'; };
  const write = (row, p) => { if (row && p && !row.dataset.copied) row.textContent = rowText(p.querySelector('video')); };
  for (const p of document.querySelectorAll('.native-video-player')) write(rowOf(p), p);
  // Opening Settings: the row is there before the menu focuses its first row.
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-vp="settings"]')) { const p = playerOf(e.target); write(rowOf(p), p); } }, true);
  document.addEventListener('timeupdate', (e) => { const p = playerOf(e.target), m = p?.querySelector('.vp-menu'); if (m && !m.hidden) write(rowOf(p), p); }, true);

  // The polite line, and the copy itself (with the copy event when the clipboard is refused).
  let said = null;
  const say = (text) => {
    if (!said?.isConnected) { said = document.createElement('span'); said.className = 'vp-said'; said.setAttribute('aria-live', 'polite'); said.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap'; document.body.append(said); }
    said.textContent = ''; setTimeout(() => { said.textContent = text; }, 50);
  };
  const copy = (text) => {
    const old = () => { const put = (c) => { c.clipboardData?.setData('text/plain', text); c.preventDefault(); }; document.addEventListener('copy', put, { once: true }); const ok = document.execCommand?.('copy'); document.removeEventListener('copy', put); return ok; };
    const w = win.navigator.clipboard?.writeText?.(text);
    return w ? w.then(() => true, () => old()) : Promise.resolve(old());
  };
  const copied = (row) => { row.dataset.copied = '1'; row.textContent = 'Copied'; setTimeout(() => { delete row.dataset.copied; write(row, playerOf(row)); }, 2000); };

  // The right press menu: one at a time, on the page's body so the player's own presses leave it alone.
  let ctx = null, pick = null;
  const close = () => { ctx?.remove(); ctx = null; };
  const open = (p, x, y) => {
    close(); pick = p;
    const v = p.querySelector('video'), at = label(v);
    ctx = document.createElement('div');
    ctx.className = 'vp-ctx'; ctx.setAttribute('role', 'menu'); ctx.setAttribute('aria-label', 'Video');
    ctx.innerHTML = `<button type="button" role="menuitem" class="vp-row" data-vp-link="plain">Copy link</button>${at ? `<button type="button" role="menuitem" class="vp-row" data-vp-link="ctx">${rowText(v)}</button>` : ''}`;
    document.body.append(ctx);
    const r = ctx.getBoundingClientRect();
    ctx.style.left = `${Math.max(0, Math.min(x, win.innerWidth - r.width))}px`;
    ctx.style.top = `${Math.max(0, Math.min(y, win.innerHeight - r.height))}px`;
    ctx.querySelector('.vp-row').focus();
  };
  const onPicture = (t) => { const p = playerOf(t); return p && !t.closest('[data-vp], .vp-bar, .vp-menu') ? p : null; };
  document.addEventListener('contextmenu', (e) => { const p = onPicture(e.target); if (!p) return; e.preventDefault(); open(p, e.clientX, e.clientY); });
  // A long press by touch; the tap it ends with neither plays nor pauses.
  let hold = null, held = false, from = null;
  document.addEventListener('pointerdown', (e) => {
    clearTimeout(hold); held = false;
    if (e.pointerType !== 'touch') return;
    const p = onPicture(e.target); if (!p) return;
    from = [e.clientX, e.clientY];
    hold = setTimeout(() => { held = true; open(p, from[0], from[1]); }, HOLD);
  }, true);
  document.addEventListener('pointermove', (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) { clearTimeout(hold); from = null; } }, true);
  for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { clearTimeout(hold); from = null; }, true);

  document.addEventListener('click', (e) => {
    if (held) { held = false; if (!e.target.closest?.('.vp-ctx')) { e.stopImmediatePropagation(); e.preventDefault(); return; } }
    const row = e.target.closest?.('[data-vp-link]');
    if (!row) { if (ctx && !e.target.closest?.('.vp-ctx')) close(); return; }
    const p = playerOf(row) || pick;
    if (!p) return;
    e.stopImmediatePropagation();
    const kind = row.dataset.vpLink, text = link(p, kind !== 'plain');
    copy(text).then((ok) => {
      say(ok ? 'Link copied' : 'Copy failed');
      if (kind === 'at') { if (ok) copied(row); }
      else close();
    });
  }, true);
  // Escape closes the right press menu; the arrows go round its rows.
  document.addEventListener('keydown', (e) => {
    if (!ctx) return;
    if (e.key === 'Escape') { close(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const rows = [...ctx.querySelectorAll('.vp-row')], i = rows.indexOf(document.activeElement);
    rows[(i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length]?.focus();
    e.preventDefault();
  }, true);
  win.addEventListener('scroll', close, { passive: true });
}
export const VIDEO_TIME_LINK_SCRIPT = `(${bindVideoTimeLinks})(document, ${formatTime}, ${timeLink}, ${copyRowHtml}, ${videoTrimBounds});\n${VIDEO_LOOP_SCRIPT}`;
