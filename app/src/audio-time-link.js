// A published Audio's link at the current time, as a Video has (video-time-link.js). The Speed menu ends with a row,
// 'Copy link at 1:23' ('Copy link' at 0:00; the time follows the sound while the menu is open), and a right press on the
// player opens a small menu with Copy link and Copy link at 1:23. The link is the page's address ending #block-<id>&t=83,
// copied with a polite 'Link copied' line. An address ending #block-<id>&t=83 (or t=1m23s, t=1:23), on load or on a
// hashchange, scrolls that player into view and sets its sound there, ready to play, not playing; a time past the
// sound's length goes to its start once the length is known. The canvas and Preview (both in a frame) copy nothing.
// Ours: not read on the oracle. AUDIO_SCRIPT runs AUDIO_TIME_LINK_SCRIPT, so bindAudioTimeLinks names nothing outside
// itself; its helpers come in as text.
import { timeLink } from './video-time-link.js';
import { hashTime } from './video-chapters.js';

// An address's hash as { id, t } for one of the Audio blocks ids ('block-a1'; the hash may drop 'block-'); null when it
// names none of them or has no time. read: the t= reader (hashTime), handed in so the page names nothing else.
export const timeAt = (hash, ids, read) => {
  let h = '';
  try { h = decodeURIComponent(String(hash || '').replace(/^#/, '')); } catch { return null; }
  const [raw, ...rest] = h.split('&'), q = rest.find((p) => p.startsWith('t=')), t = q ? read(q.slice(2)) : null;
  const id = raw && (raw.startsWith('block-') ? raw : `block-${raw}`);
  return id && t != null && ids.includes(id) ? { id, t } : null;
};
export const audioTimeAt = (hash, ids) => timeAt(hash, ids, hashTime);

export function bindAudioTimeLinks(doc, timeLink, hashTime, timeAt) {
  const win = doc.defaultView;
  if (!win || win.__audioTimeLinks || win.frameElement) return;
  win.__audioTimeLinks = true;
  const fmt = (secs) => { const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const boxOf = (t) => (t && t.closest ? t.closest('.audio-player') : null);
  const blockOf = (box) => (box ? box.closest('.sqs-block-audio') : null);
  const nowOf = (a) => Math.floor(Math.max(0, (a && a.currentTime) || 0));
  const rowText = (a) => (nowOf(a) > 0 ? `Copy link at ${fmt(nowOf(a))}` : 'Copy link');
  const link = (box, at) => timeLink(win.location.href, (blockOf(box) || {}).id || '', at ? nowOf(box.querySelector('audio')) : 0, 0);

  // The row at the Speed menu's end, put in when missing, with the time now.
  const rowOf = (box) => {
    const menu = box && box.querySelector('.audio-speeds');
    if (!menu) return null;
    let row = menu.querySelector('[data-au-link]');
    if (!row) { menu.insertAdjacentHTML('beforeend', '<button type="button" role="menuitem" class="audio-link" tabindex="-1" data-au-link="at">Copy link</button>'); row = menu.lastElementChild; }
    return row;
  };
  const write = (row, box) => { if (row && box && !row.dataset.copied) row.textContent = rowText(box.querySelector('audio')); };
  for (const box of doc.querySelectorAll('.audio-player')) write(rowOf(box), box);
  doc.addEventListener('click', (e) => { const s = e.target.closest && e.target.closest('.audio-speed'); if (s) { const box = boxOf(s); write(rowOf(box), box); } }, true);
  doc.addEventListener('timeupdate', (e) => { const box = boxOf(e.target), m = box && box.querySelector('.audio-speeds'); if (m && !m.hidden) write(rowOf(box), box); }, true);

  // The polite line, and the copy itself (with the copy event when the clipboard is refused).
  let said = null;
  const say = (text) => {
    if (!said || !said.isConnected) { said = doc.createElement('span'); said.className = 'au-said'; said.setAttribute('aria-live', 'polite'); said.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap'; doc.body.append(said); }
    said.textContent = ''; setTimeout(() => { said.textContent = text; }, 50);
  };
  const copy = (text) => {
    const old = () => { const put = (c) => { if (c.clipboardData) c.clipboardData.setData('text/plain', text); c.preventDefault(); }; doc.addEventListener('copy', put, { once: true }); const ok = doc.execCommand && doc.execCommand('copy'); doc.removeEventListener('copy', put); return !!ok; };
    const cb = win.navigator.clipboard, w = cb && cb.writeText ? cb.writeText(text) : null;
    return w ? w.then(() => true, () => old()) : Promise.resolve(old());
  };
  const copied = (row) => { row.dataset.copied = '1'; row.textContent = 'Copied'; setTimeout(() => { delete row.dataset.copied; write(row, boxOf(row)); }, 2000); };

  // The right press menu (the video's look, .vp-ctx): one at a time, on the page's body.
  let ctx = null, pick = null;
  const close = () => { if (ctx) ctx.remove(); ctx = null; };
  const open = (box, x, y) => {
    close(); pick = box;
    const a = box.querySelector('audio');
    ctx = doc.createElement('div');
    ctx.className = 'vp-ctx au-ctx'; ctx.setAttribute('role', 'menu'); ctx.setAttribute('aria-label', 'Audio');
    ctx.innerHTML = `<button type="button" role="menuitem" class="vp-row" data-au-link="plain">Copy link</button>${nowOf(a) > 0 ? `<button type="button" role="menuitem" class="vp-row" data-au-link="ctx">${rowText(a)}</button>` : ''}`;
    doc.body.append(ctx);
    const r = ctx.getBoundingClientRect();
    ctx.style.left = `${Math.max(0, Math.min(x, win.innerWidth - r.width))}px`;
    ctx.style.top = `${Math.max(0, Math.min(y, win.innerHeight - r.height))}px`;
    ctx.querySelector('.vp-row').focus();
  };
  doc.addEventListener('contextmenu', (e) => {
    const box = boxOf(e.target);
    if (!box || !box.querySelector('audio') || e.target.closest('a')) return;
    e.preventDefault(); open(box, e.clientX, e.clientY);
  });
  doc.addEventListener('click', (e) => {
    const row = e.target.closest && e.target.closest('[data-au-link]');
    if (!row) { if (ctx && !(e.target.closest && e.target.closest('.au-ctx'))) close(); return; }
    const box = boxOf(row) || pick;
    if (!box) return;
    const kind = row.dataset.auLink;
    copy(link(box, kind !== 'plain')).then((ok) => {
      say(ok ? 'Link copied' : 'Copy failed');
      if (kind === 'at') { if (ok) copied(row); } else close();
    });
  }, true);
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
  const seek = (a, t) => {
    const put = () => { const d = a.duration; a.currentTime = Number.isFinite(d) && d && t > d ? 0 : t; };
    if (a.readyState >= 1) put();
    else { a.addEventListener('loadedmetadata', put, { once: true }); if (a.preload === 'none') a.preload = 'metadata'; }
  };
  const fromHash = () => {
    const at = timeAt(win.location.hash, [...doc.querySelectorAll('.sqs-block-audio[id]')].map((b) => b.id), hashTime);
    const b = at && doc.getElementById(at.id), a = b && b.querySelector('.audio-player audio');
    if (!a) return;
    b.scrollIntoView({ block: 'center' });
    seek(a, at.t);
  };
  if (doc.readyState === 'complete') fromHash(); else win.addEventListener('load', fromHash, { once: true });
  win.addEventListener('hashchange', fromHash);
}
export const AUDIO_TIME_LINK_SCRIPT = `(${bindAudioTimeLinks})(document, ${timeLink}, ${hashTime}, ${timeAt});`;
