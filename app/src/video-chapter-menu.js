// A published video's chapters in its Settings menu. Two or more named times in the Description (video-chapters.js
// draws them as caption buttons with data-name) add a Chapters row under Speed; it swaps the menu for the list of
// chapters with their times. The one playing has a tick and aria-checked, and follows the play head; a press or Enter
// seeks there, plays and closes the menu; Up and Down go round the rows (render.js), Escape goes back to Settings. The
// video's spoken label names the chapter playing ('Chapter 2 of 5, Chorus'). A trimmed video (video-trim.js) lists
// only the chapters inside its part, counted from its Start at. Ours, as video sites list chapters: not read on the
// oracle. The page, Preview and Export HTML run it inside VIDEO_CHAPTERS_SCRIPT, so it names nothing outside itself
// but the functions it is handed.
import { videoTrimBounds } from './video-trim-bounds.js';

// The chapters inside a part from start to end (no end: to the clip's end), each counted from start.
export const chaptersIn = (chapters, start, end) => {
  const a = Number(start) || 0, z = Number(end) > a ? Number(end) : Infinity;
  return chapters.filter((c) => c.t >= a && c.t < z).map((c) => ({ ...c, t: c.t - a }));
};

// The index of the chapter playing at t (seconds, sorted chapters); -1 before the first.
export const chapterAt = (chapters, t) => {
  let at = -1;
  chapters.forEach((c, i) => { if (c.t <= t) at = i; });
  return at;
};

export function bindChapterMenu(doc, chaptersIn, chapterAt, bounds = videoTrimBounds) {
  const playerOf = (t) => t?.closest?.('.native-video-player');
  const startOf = (v) => bounds(v)[0];
  const fmt = (x) => { x = Math.floor(x); const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = String(x % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
  // A player's chapters, in order, from its block's Description; fewer than two is none.
  const listOf = (p) => {
    const v = p?.querySelector('video'), b = p?.closest('.sqs-block-video');
    if (!v || !b) return [];
    const seen = new Set(), all = [];
    for (const m of b.querySelectorAll('.fe-block-caption .fe-chapter')) {
      const t = Number(m.dataset.t);
      if (!('name' in m.dataset) || !Number.isFinite(t) || seen.has(t)) continue;
      seen.add(t); all.push({ t, name: m.dataset.name });
    }
    all.sort((x, y) => x.t - y.t);
    const c = chaptersIn(all, startOf(v), v.dataset.trimEnd);
    return c.length > 1 ? c : [];
  };
  const nameOf = (c) => c.name || fmt(c.t);
  const pane = (p) => p.querySelector('.vp-chapters');
  const row = (p) => p.querySelector('[data-vp-chapters="open"]');

  // The playing chapter: ticked in the list, named on the Chapters row and in the video's spoken label.
  const mark = (p, list) => {
    const v = p.querySelector('video'), i = chapterAt(list, (v.currentTime || 0) - startOf(v)), c = list[i];
    for (const r of pane(p)?.querySelectorAll('[data-vp-chapter]') || []) r.setAttribute('aria-checked', String(Number(r.dataset.vpChapter) === i));
    const now = row(p)?.querySelector('.vp-chap-now');
    if (now) now.textContent = c ? nameOf(c) : '';
    const said = c ? `Chapter ${i + 1} of ${list.length}${c.name ? `, ${c.name}` : ''}` : '';
    if (said) { if (v.getAttribute('aria-label') !== said) v.setAttribute('aria-label', said); v.dataset.vpChapterSaid = '1'; }
    else if (v.dataset.vpChapterSaid) { v.removeAttribute('aria-label'); delete v.dataset.vpChapterSaid; }
  };

  // The row under Speed and the list beside the Speed list, drawn again each time Settings opens.
  const draw = (p) => {
    const menu = p.querySelector('.vp-menu'), list = listOf(p);
    row(p)?.remove(); pane(p)?.remove();
    if (!menu || !list.length) return null;
    const speed = menu.querySelector('.vp-home [data-vp-menu="speed"]'), home = menu.querySelector('.vp-home');
    const r = doc.createElement('button');
    r.type = 'button'; r.className = 'vp-row'; r.setAttribute('role', 'menuitem'); r.dataset.vpChapters = 'open';
    r.innerHTML = '<span>Chapters</span><span class="vp-chap-now"></span>';
    if (speed) speed.after(r); else home?.prepend(r);
    const box = doc.createElement('div');
    box.className = 'vp-chapters'; box.setAttribute('role', 'menu'); box.setAttribute('aria-label', 'Chapters'); box.hidden = true;
    const back = doc.createElement('button');
    back.type = 'button'; back.className = 'vp-row vp-back'; back.setAttribute('role', 'menuitem'); back.dataset.vpChapters = 'back';
    back.setAttribute('aria-label', 'Go back to previous menu'); back.textContent = 'Chapters';
    box.append(back);
    list.forEach((c, i) => {
      const b = doc.createElement('button'), n = doc.createElement('span'), t = doc.createElement('span');
      b.type = 'button'; b.className = 'vp-row'; b.setAttribute('role', 'menuitemradio'); b.dataset.vpChapter = String(i);
      n.className = 'vp-chap-name'; n.textContent = nameOf(c); t.className = 'vp-chap-time'; t.textContent = fmt(c.t);
      b.append(n, t); box.append(b);
    });
    menu.append(box);
    mark(p, list);
    return list;
  };
  const swap = (p, toList) => {
    const menu = p.querySelector('.vp-menu'), box = pane(p);
    if (!menu || !box) return;
    menu.querySelector('.vp-home').hidden = toList; menu.querySelector('.vp-speeds').hidden = true; box.hidden = !toList;
    (toList ? box.querySelector('[aria-checked="true"]') || box.querySelector('[data-vp-chapter]') : row(p))?.focus();
  };
  const close = (p) => {
    const menu = p.querySelector('.vp-menu'), set = p.querySelector('[data-vp="settings"]');
    if (!menu) return;
    menu.hidden = true; menu.querySelector('.vp-home').hidden = false; menu.querySelector('.vp-speeds').hidden = true;
    if (pane(p)) pane(p).hidden = true;
    set?.setAttribute('aria-expanded', 'false'); set?.focus();
  };

  for (const p of doc.querySelectorAll('.native-video-player')) draw(p);
  doc.addEventListener('click', (e) => {
    const p = playerOf(e.target);
    if (!p) return;
    // Opening Settings: the row and list are there, home showing, before the menu focuses its first row.
    if (e.target.closest('[data-vp="settings"]')) { draw(p); return; }
    const open = e.target.closest('[data-vp-chapters]'), pick = e.target.closest('[data-vp-chapter]');
    if (!open && !pick) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (open) { swap(p, open.dataset.vpChapters === 'open'); return; }
    const v = p.querySelector('video'), list = listOf(p), c = list[Number(pick.dataset.vpChapter)];
    if (!c) return;
    const t = c.t + startOf(v);
    if (v.readyState >= 1) v.currentTime = t;
    else { v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once: true }); if (v.preload === 'none') v.preload = 'metadata'; }
    v.play()?.catch?.(() => {});
    close(p);
    mark(p, list);
  }, true);
  // Escape in the list goes back to Settings, not out of the menu.
  doc.addEventListener('keydown', (e) => {
    const box = doc.activeElement?.closest?.('.vp-chapters');
    if (e.key !== 'Escape' || !box) return;
    e.preventDefault(); e.stopImmediatePropagation();
    swap(playerOf(box), false);
  }, true);
  // While it plays, the tick follows the chapter.
  doc.addEventListener('timeupdate', (e) => { const p = playerOf(e.target); if (p && e.target.tagName === 'VIDEO' && row(p)) mark(p, listOf(p)); }, true);
}
