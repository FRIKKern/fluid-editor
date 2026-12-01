// A published Audio block's link at the current time, as a Video's (video-time-link.js). The player's Speed menu ends
// with a row 'Copy link at 1:23' ('Copy link' at 0:00; the time follows the sound while the menu is open), and a right
// press on the player opens a small menu with Copy link and Copy link at 1:23. The link is the page's address ending
// #block-<id>&t=83, copied with a polite 'Link copied' line. An address ending #block-<id>&t=83 (or t=1m23s, t=1:23), on
// load or on a hashchange, scrolls that player into view and sets its sound to 83 s, ready to play, without playing;
// the seek bar and the docked bar (audio-dock.js) draw the time on its seeked. A time past the sound's length goes to
// its start once the length is known. Ours, as sound sites share at a time: not read on the oracle. The page and Export
// HTML run it as AUDIO_TIME_LINK_SCRIPT, appended to AUDIO_SCRIPT; Preview and the canvas do not, so they copy nothing.
// It names nothing outside itself but the helpers it is handed as text.
import { timeLink } from './video-time-link.js';
import { hashTime } from './video-chapters.js';

// An address's hash as { id, t } when it names one of ids (block ids, 'block-a1') with a time; else null.
export const audioTimeAt = (hash, ids) => {
  let h = '';
  try { h = decodeURIComponent(String(hash ?? '').replace(/^#/, '')); } catch { return null; }
  const [id, ...rest] = h.split('&'), q = rest.find((p) => p.startsWith('t=')), t = q ? hashTime(q.slice(2)) : null;
  if (!id || t == null || !Number.isFinite(t)) return null;
  const full = id.startsWith('block-') ? id : `block-${id}`;
  return (ids || []).includes(full) ? { id: full, t } : null;
};

export function bindAudioTimeLinks(doc, timeLink, hashTime) {
  const win = doc.defaultView;
  if (win.__audioTimeLinks) return;
  win.__audioTimeLinks = true;
  const fmt = (secs) => { const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const playerOf = (t) => (t && t.closest ? t.closest('.audio-player') : null);
  const blockOf = (p) => (p ? p.closest('[id^="block-"]') : null);
  const soundOf = (p) => (p ? p.querySelector('audio') : null);
  const nowOf = (p) => Math.floor((soundOf(p) || {}).currentTime || 0);
  const rowText = (p) => (nowOf(p) > 0 ? `Copy link at ${fmt(nowOf(p))}` : 'Copy link');
  const link = (p, at) => timeLink(win.location.href, (blockOf(p) || {}).id || '', at ? nowOf(p) : 0, 0);

  // The row at the Speed menu's end, put in when missing, with the time now.
  const rowOf = (p) => {
    const menu = p && p.querySelector('.audio-speeds');
    if (!menu || !soundOf(p)) return null;
    let row = menu.querySelector('[data-au-link]');
    if (!row) {
      row = doc.createElement('button');
      row.type = 'button'; row.className = 'audio-link'; row.tabIndex = -1;
      row.setAttribute('role', 'menuitem'); row.dataset.auLink = 'at';
      menu.append(row);
    }
    return row;
  };
  const write = (row, p) => { if (row && p && !row.dataset.copied) row.textContent = rowText(p); };
  for (const p of doc.querySelectorAll('.audio-player')) write(rowOf(p), p);
  // Pressing Speed: the row is there before the menu opens.
  doc.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.audio-speed')) { const p = playerOf(e.target); write(rowOf(p), p); } }, true);
  doc.addEventListener('timeupdate', (e) => { const p = playerOf(e.target), m = p && p.querySelector('.audio-speeds'); if (m && !m.hidden) write(rowOf(p), p); }, true);

  // The polite line, and the copy itself (with the copy event when the clipboard is refused).
  let said = null;
  const say = (text) => {
    if (!said || !said.isConnected) { said = doc.createElement('span'); said.className = 'audio-said'; said.setAttribute('aria-live', 'polite'); said.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap'; doc.body.append(said); }
    said.textContent = ''; setTimeout(() => { said.textContent = text; }, 50);
  };
  const copy = (text) => {
    const old = () => { const put = (c) => { if (c.clipboardData) c.clipboardData.setData('text/plain', text); c.preventDefault(); }; doc.addEventListener('copy', put, { once: true }); const ok = doc.execCommand && doc.execCommand('copy'); doc.removeEventListener('copy', put); return !!ok; };
    const clip = win.navigator.clipboard, w = clip && clip.writeText ? clip.writeText(text) : null;
    return w ? w.then(() => true, () => old()) : Promise.resolve(old());
  };

  // The right press menu: one at a time, on the page's body.
  let ctx = null, pick = null;
  const close = () => { if (ctx) ctx.remove(); ctx = null; };
  const open = (p, x, y) => {
    close(); pick = p;
    ctx = doc.createElement('div');
    ctx.className = 'vp-ctx'; ctx.setAttribute('role', 'menu'); ctx.setAttribute('aria-label', 'Audio');
    ctx.innerHTML = `<button type="button" role="menuitem" class="vp-row" data-au-link="plain">Copy link</button>${nowOf(p) > 0 ? `<button type="button" role="menuitem" class="vp-row" data-au-link="ctx">${rowText(p)}</button>` : ''}`;
    doc.body.append(ctx);
    const r = ctx.getBoundingClientRect();
    ctx.style.left = `${Math.max(0, Math.min(x, win.innerWidth - r.width))}px`;
    ctx.style.top = `${Math.max(0, Math.min(y, win.innerHeight - r.height))}px`;
    ctx.querySelector('.vp-row').focus();
  };
  doc.addEventListener('contextmenu', (e) => {
    const p = playerOf(e.target);
    if (!p || !soundOf(p) || e.target.closest('.audio-speeds')) return;
    e.preventDefault(); open(p, e.clientX, e.clientY);
  });
  doc.addEventListener('click', (e) => {
    const row = e.target.closest ? e.target.closest('[data-au-link]') : null;
    if (!row) { if (ctx && !(e.target.closest && e.target.closest('.vp-ctx'))) close(); return; }
    const p = playerOf(row) || pick;
    if (!p) return;
    const kind = row.dataset.auLink;
    copy(link(p, kind !== 'plain')).then((ok) => {
      say(ok ? 'Link copied' : 'Copy failed');
      if (kind !== 'at') { close(); return; }
      if (!ok) return;
      row.dataset.copied = '1'; row.textContent = 'Copied';
      setTimeout(() => { delete row.dataset.copied; write(row, p); }, 2000);
    });
  }, true);
  // Escape closes the right press menu; the arrows go round its rows.
  doc.addEventListener('keydown', (e) => {
    if (!ctx) return;
    if (e.key === 'Escape') { close(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const rows = [...ctx.querySelectorAll('.vp-row')], i = rows.indexOf(doc.activeElement);
    rows[(i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus();
    e.preventDefault();
  }, true);
  win.addEventListener('scroll', close, { passive: true });

  // #block-<id>&t=83: that sound at 83 s, in view, ready to play; past its length, at its start.
  const fromHash = () => {
    const ids = [...doc.querySelectorAll('.audio-player audio')].map((a) => (blockOf(a) || {}).id).filter(Boolean);
    const at = audioTimeAt(win.location.hash, ids), b = at && doc.getElementById(at.id), a = b && b.querySelector('.audio-player audio');
    if (!a) return;
    b.scrollIntoView({ block: 'center' });
    const set = () => { const d = a.duration; a.currentTime = Number.isFinite(d) && at.t > d ? 0 : at.t; };
    if (a.readyState >= 1) set();
    else { a.addEventListener('loadedmetadata', set, { once: true }); if (a.preload === 'none') a.preload = 'metadata'; }
  };
  if (doc.readyState === 'complete') fromHash(); else win.addEventListener('load', fromHash, { once: true });
  win.addEventListener('hashchange', fromHash);
}
// In a block, so its two helpers stay its own beside the other scripts AUDIO_SCRIPT runs.
export const AUDIO_TIME_LINK_SCRIPT = `{ const hashTime = ${hashTime}; const audioTimeAt = ${audioTimeAt}; (${bindAudioTimeLinks})(document, ${timeLink}, hashTime); }`;
