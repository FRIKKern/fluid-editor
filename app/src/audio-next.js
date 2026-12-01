// Audio blocks on a published page play one after another (ours: not read on the oracle). With two or more players, page
// order is the playlist: when one ends, the next Audio with a sound starts from 0:00, its player scrolls into view when off
// screen and the focus stays where it was. A playing player shows 'Up next: <Title>' under its bar. Each player gets an
// Autoplay next switch (aria-pressed, on by default), kept in this browser for the site, so one switch turns all. The last
// block stops at its end. Pausing, seeking or a Video starting with sound (video-solo.js) break the chain until the next
// play. AUDIO_SCRIPT runs it beside bindAudioPlayers, so it names nothing outside itself. A playing player scrolled out of
// view docks at the window's foot (audio-dock.js). A player left part way offers to resume next visit (audio-resume.js).
import { AUDIO_DOCK_SCRIPT } from './audio-dock.js';
import { AUDIO_RESUME_SCRIPT } from './audio-resume.js';
export function bindAudioNext(doc) {
  const win = doc.defaultView;
  if (!win || win.__audioNext) return;
  win.__audioNext = true;
  const KEY = 'fluid-editor:audio-next';
  const isOn = () => { let v = win.__audioNextOn; try { const s = win.localStorage.getItem(KEY); if (s !== null) v = s !== 'off'; } catch { /* storage shut */ } return v !== false; };
  const keep = (v) => { win.__audioNextOn = v; try { win.localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* storage shut */ } };
  const boxes = () => [...doc.querySelectorAll('.audio-player')].filter((b) => b.querySelector('audio'));
  const nextOf = (box) => { const all = boxes(), i = all.indexOf(box); return i < 0 ? null : all[i + 1] || null; };
  let armed = null; // the <audio> whose end starts the next
  const style = doc.createElement('style');
  style.textContent = '.audio-player:has(.audio-upnext:not([hidden])){flex-wrap:wrap}.audio-upnext{flex:1 0 100%;font-size:12px;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.audio-upnext[hidden]{display:none}.audio-autonext{flex:0 0 auto;padding:3px 6px;border:1px solid var(--audio-track);border-radius:4px;background:none;color:inherit;font:inherit;font-size:12px;cursor:pointer;opacity:.6}.audio-autonext[aria-pressed="true"]{opacity:1}';
  (doc.head || doc.documentElement).appendChild(style);
  const upnext = (box, show) => {
    const el = box.querySelector('.audio-upnext'), n = show && isOn() ? nextOf(box) : null;
    if (!el) return;
    el.hidden = !n;
    el.textContent = n ? `Up next: ${n.dataset.title || 'Audio'}` : '';
  };
  // Every player with a sound gets its switch and its Up next line, once two or more are on the page.
  const ensure = () => {
    const all = boxes();
    if (all.length < 2) return;
    for (const box of all) {
      if (box.querySelector('.audio-autonext')) continue;
      const sw = doc.createElement('button');
      sw.type = 'button';
      sw.className = 'audio-autonext';
      sw.textContent = 'Autoplay next';
      sw.setAttribute('aria-pressed', String(isOn()));
      (box.querySelector('.audio-bar') || box).appendChild(sw);
      const line = doc.createElement('div');
      line.className = 'audio-upnext';
      line.hidden = true;
      box.appendChild(line);
    }
  };
  ensure();
  if (win.MutationObserver && doc.body) new win.MutationObserver(ensure).observe(doc.body, { childList: true, subtree: true });
  doc.addEventListener('click', (e) => {
    const sw = e.target.closest ? e.target.closest('.audio-autonext') : null;
    if (!sw) return;
    keep(!isOn());
    for (const b of doc.querySelectorAll('.audio-autonext')) b.setAttribute('aria-pressed', String(isOn()));
    for (const box of boxes()) { const a = box.querySelector('audio'); upnext(box, !a.paused); }
  });
  const audioIn = (m) => (m instanceof win.HTMLAudioElement ? m.closest('.audio-player') : null);
  doc.addEventListener('play', (e) => {
    const m = e.target;
    // A Video with sound breaks the chain (video-solo.js plays one soundtrack at a time).
    if (m instanceof win.HTMLVideoElement) { if (!m.muted && m.closest('.sqs-block-video')) armed = null; return; }
    const box = audioIn(m);
    if (!box) return;
    ensure();
    armed = m;
    for (const b of boxes()) upnext(b, b === box);
  }, true);
  doc.addEventListener('pause', (e) => {
    const box = audioIn(e.target);
    if (!box) return;
    upnext(box, false);
    if (armed === e.target && !e.target.ended) armed = null;
  }, true);
  doc.addEventListener('seeking', (e) => {
    const m = e.target;
    if (!audioIn(m)) return;
    if (m.__auNextSeek) { m.__auNextSeek = false; return; }
    if (armed === m) armed = null;
  }, true);
  doc.addEventListener('ended', (e) => {
    const m = e.target, box = audioIn(m);
    if (!box) return;
    upnext(box, false);
    if (armed !== m || !isOn()) { if (armed === m) armed = null; return; }
    armed = null;
    const n = nextOf(box), a = n && n.querySelector('audio');
    if (!a) return;
    if (a.currentTime > 0) { a.__auNextSeek = true; a.currentTime = 0; }
    const r = n.getBoundingClientRect();
    if (r.bottom < 0 || r.top > win.innerHeight) n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    a.play().catch(() => {});
  }, true);
}
export const AUDIO_NEXT_SCRIPT = `(${bindAudioNext})(document);\n${AUDIO_DOCK_SCRIPT}\n${AUDIO_RESUME_SCRIPT}`;
