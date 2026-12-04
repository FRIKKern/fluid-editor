// Continue where you left off (ours, inferred: not read on the oracle, decision 0005). A visitor who leaves a published
// page more than two screens down has the place kept in this browser's localStorage, per page, for 30 days: the section
// at the top of the view and the share of the way through it, so a newer Save with changed sections still lands near.
// A later fresh visit (not Back, Forward or a reload: page.html puts those back itself, an exported file has the
// browser's own restore) shows a small bar at the bottom with Continue and a close button. Continue scrolls to the kept
// place and moves the focus there; the bar goes after 10 s, on a scroll, or on close. An address with #id or ?find=
// goes there instead and shows no bar. Pages shorter than three screens are neither kept nor offered.
// The published page (page.html, exportPage) runs it as source, so it names nothing outside itself.
export function bindResumePlace(d) {
  const w = d.defaultView;
  if (w.__resumePlace) return;
  w.__resumePlace = true;
  const DAYS30 = 30 * 24 * 3600 * 1000;
  const store = (() => { try { return w.localStorage; } catch { return null; } })();
  if (!store) return;
  const page = new URLSearchParams(w.location.search).get('page') || '';
  const key = `fe-resume:${w.location.pathname}:${page}`;
  const sections = () => [...d.querySelectorAll('#page section[data-section-id]')];
  const long = () => d.documentElement.scrollHeight >= 3 * w.innerHeight;
  const keep = () => {
    if (!long() || w.scrollY <= 2 * w.innerHeight) return;
    const s = sections().find((x) => x.getBoundingClientRect().bottom > 1);
    if (!s) return;
    const r = s.getBoundingClientRect();
    const f = r.height > 0 ? Math.min(1, Math.max(0, -r.top / r.height)) : 0;
    try { store.setItem(key, JSON.stringify({ sid: s.dataset.sectionId, f: Math.round(f * 1000) / 1000, t: Date.now() })); } catch {}
  };
  let pause = 0;
  w.addEventListener('scroll', () => { w.clearTimeout(pause); pause = w.setTimeout(keep, 200); }, { passive: true });
  w.addEventListener('pagehide', keep);

  // Offer the kept place only on a fresh visit to a long page with no #id or ?find= of its own.
  const nav = w.performance?.getEntriesByType?.('navigation')?.[0];
  if (nav && nav.type !== 'navigate') return;
  if (w.location.hash.length > 1 || new URLSearchParams(w.location.search).has('find')) return;
  let kept = null;
  try { kept = JSON.parse(store.getItem(key)); } catch {}
  if (!kept || typeof kept !== 'object' || typeof kept.sid !== 'string') return;
  if (!(Date.now() - kept.t < DAYS30)) { try { store.removeItem(key); } catch {} return; }
  const target = sections().find((x) => x.dataset.sectionId === kept.sid);
  if (!target || !long()) return;

  const style = d.createElement('style');
  style.textContent = `.fe-resume { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 9991; display: flex;
  align-items: center; gap: 10px; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 8px 8px 8px 16px; border-radius: 999px;
  background: #111; color: #fff; font: 400 14px/1.3 Poppins, sans-serif; box-shadow: 0 2px 10px rgba(0, 0, 0, .3); }
.fe-resume button { font: inherit; color: inherit; background: transparent; border: 0; cursor: pointer; border-radius: 999px; }
.fe-resume .fe-resume-go { padding: 6px 14px; background: #fff; color: #111; font-weight: 500; }
.fe-resume .fe-resume-close { width: 30px; height: 30px; font-size: 18px; line-height: 1; }
.fe-resume button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
@media print { .fe-resume { display: none !important; } }`;
  const bar = d.createElement('div');
  bar.className = 'fe-resume';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Continue reading');
  const text = d.createElement('span');
  text.textContent = 'Continue where you left off';
  const go = d.createElement('button');
  go.type = 'button'; go.className = 'fe-resume-go'; go.textContent = 'Continue';
  const close = d.createElement('button');
  close.type = 'button'; close.className = 'fe-resume-close'; close.textContent = '×';
  close.setAttribute('aria-label', 'Close');
  bar.append(text, go, close);
  d.head.append(style);
  d.body.append(bar);

  const y0 = w.scrollY;
  let timer = 0;
  const onScroll = () => { if (Math.abs(w.scrollY - y0) > 4) hide(); };
  function hide() { w.clearTimeout(timer); w.removeEventListener('scroll', onScroll); bar.remove(); }
  timer = w.setTimeout(hide, 10000);
  w.addEventListener('scroll', onScroll, { passive: true });
  close.addEventListener('click', hide);
  go.addEventListener('click', () => {
    hide();
    const s = sections().find((x) => x.dataset.sectionId === kept.sid) || target;
    const r = s.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, +kept.f || 0));
    const top = Math.round(r.top + w.scrollY + f * r.height);
    const calm = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    w.scrollTo({ left: 0, top, behavior: calm ? 'instant' : 'smooth' });
    if (!s.hasAttribute('tabindex')) s.setAttribute('tabindex', '-1');
    s.focus({ preventScroll: true });
  });
}
