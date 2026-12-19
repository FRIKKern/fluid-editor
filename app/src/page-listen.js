// Listen (ours, a reading aid): with Page Settings' Listen button on (model.listen), the published page (page.html) and
// Export HTML show a Listen button at the top of the first section, under the header. A press reads the page's words
// aloud with the browser's own voices, in the page's language (html lang), in reading order: headings, paragraphs, list
// items, quotes, captions, accordion titles and the alt text of pictures. Hidden and phone-only blocks (no box at this width),
// code and forms are skipped. The sentence being read is wrapped in <mark class="fe-listen"> (a picture is ringed) and
// scrolled into view. A bar holds Pause/Resume, Previous and Next sentence, Speed (0.75x to 2x) and Stop; Space pauses
// while the bar has focus and Escape stops. A browser without speech synthesis shows no button. The walk over the
// page's text follows search-find.js. listenPage is written out whole into Export HTML, so it uses nothing from outside.
import { LISTEN_FROM_SCRIPT } from './listen-from.js';

export function listenPage(doc, on = true) {
  const win = doc.defaultView;
  // A redraw starts over: what was being read stops, and the old button and bar go.
  win.__feListen?.stop();
  win.__feListen = null;
  for (const e of doc.querySelectorAll('.fe-listen-start, .fe-listen-bar')) e.remove();
  if (!on || !('speechSynthesis' in win) || typeof win.SpeechSynthesisUtterance !== 'function') return;
  const top = doc.querySelector('#page .page-section .content');
  if (!top) return;
  if (!doc.querySelector('style[data-fe-listen]')) doc.head.insertAdjacentHTML('beforeend', `<style data-fe-listen>
.fe-listen-start{display:inline-flex;align-items:center;gap:.4em;margin:0 0 1em 4vw;padding:.45em 1em;font:inherit;font-size:15px;border:1px solid currentColor;border-radius:999px;background:transparent;color:inherit;cursor:pointer;position:relative;z-index:2}
mark.fe-listen{background:#ffe58a;color:#111;border-radius:2px}
img.fe-listen-img{outline:4px solid #ffe58a;outline-offset:2px}
.fe-listen-bar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;display:flex;gap:6px;align-items:center;padding:6px 10px;border-radius:999px;background:#111;color:#fff;font:14px/1.2 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.3)}
.fe-listen-bar button,.fe-listen-bar select{font:inherit;color:inherit;background:transparent;border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:4px 10px;cursor:pointer}
.fe-listen-bar select option{color:#111}
</style>`);
  const start = doc.createElement('button');
  start.type = 'button';
  start.className = 'fe-listen-start';
  start.innerHTML = '<span aria-hidden="true">▶</span> Listen';
  top.prepend(start);

  // The page's reading order: each item is a block of words whose sentences are read in turn.
  const ITEMS = 'h1, h2, h3, h4, h5, h6, p, li:not(.accordion-item), blockquote, figcaption, .accordion-item__title, img[alt]';
  const SKIP = 'script, style, pre, code, form, textarea, select, .sqs-block-code, .fe-listen-start, .fe-listen-bar, [hidden], [aria-hidden="true"]';
  const shown = (e) => e.getClientRects().length > 0 && !e.closest(SKIP);
  const textNodes = (item) => {
    const out = [], walker = doc.createTreeWalker(item, win.NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && shown(n.parentElement) ? win.NodeFilter.FILTER_ACCEPT : win.NodeFilter.FILTER_REJECT),
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) out.push(n);
    return out;
  };
  const lang = doc.documentElement.lang || 'en';
  const split = (text) => {
    const out = [];
    const seg = win.Intl?.Segmenter ? [...new win.Intl.Segmenter(lang, { granularity: 'sentence' }).segment(text)].map((s) => [s.index, s.index + s.segment.length])
      : [...text.matchAll(/[^.!?…]+[.!?…]*\S*\s*/g)].map((m) => [m.index, m.index + m[0].length]);
    for (let [a, b] of seg) {
      while (a < b && /\s/.test(text[a])) a++;
      while (b > a && /\s/.test(text[b - 1])) b--;
      if (b > a) out.push([a, b]);
    }
    return out;
  };
  // Every sentence of the page as { item, from, to, text }, or { img, text } for a picture's alt text.
  const sentences = () => {
    // An item inside another (a quote's paragraphs) is read with it. The items come in page order, so the one round it,
    // if any, is the last item kept: one contains() per item, not one per pair.
    let outer = null;
    const page = doc.getElementById('page'), all = [...page.querySelectorAll(ITEMS)].filter((e) => shown(e));
    const items = all.filter((e) => { if (outer?.contains(e)) return false; outer = e; return true; });
    return items.flatMap((item) => {
      if (item.tagName === 'IMG') { const t = item.alt.replace(/\s+/g, ' ').trim(); return t ? [{ img: item, text: t }] : []; }
      const text = textNodes(item).map((n) => n.nodeValue).join('');
      return split(text).map(([from, to]) => ({ item, from, to, text: text.slice(from, to).replace(/\s+/g, ' ') }));
    });
  };

  // The marks of the sentence being read; unmark puts the words back as they were.
  let marks = [], ringed = null;
  const unmark = () => {
    for (const m of marks) {
      const parent = m.parentNode;
      if (!parent) continue;
      parent.replaceChild(doc.createTextNode(m.textContent), m);
      parent.normalize();
    }
    marks = [];
    ringed?.classList.remove('fe-listen-img');
    ringed = null;
  };
  const mark = (s) => {
    unmark();
    if (s.img) { ringed = s.img; s.img.classList.add('fe-listen-img'); return s.img; }
    let at = 0;
    for (const n of textNodes(s.item)) {
      const len = n.nodeValue.length, a = Math.max(s.from, at), b = Math.min(s.to, at + len);
      at += len;
      if (b <= a) continue;
      const hit = a - (at - len) > 0 ? n.splitText(a - (at - len)) : n;
      if (b - a < hit.nodeValue.length) hit.splitText(b - a);
      const m = doc.createElement('mark');
      m.className = 'fe-listen';
      hit.parentNode.replaceChild(m, hit);
      m.appendChild(hit);
      marks.push(m);
    }
    return marks[0];
  };

  const synth = () => win.speechSynthesis;
  const RATES = [0.75, 1, 1.25, 1.5, 2];
  let list = [], at = 0, rate = 1, token = 0, paused = false, bar = null;
  const voice = () => {
    const want = lang.toLowerCase(), voices = synth().getVoices?.() || [];
    return voices.find((v) => v.lang?.toLowerCase() === want) || voices.find((v) => v.lang?.toLowerCase().startsWith(want.split('-')[0]));
  };
  const calm = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const say = (k) => {
    const id = ++token;
    synth().cancel();
    if (k < 0 || k >= list.length) { stop(); return; }
    at = k;
    paused = false;
    syncPause();
    const first = mark(list[k]);
    first?.scrollIntoView?.({ block: 'center', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    const u = new win.SpeechSynthesisUtterance(list[k].text);
    u.lang = lang;
    u.rate = rate;
    const v = voice();
    if (v) u.voice = v;
    u.onend = () => { if (id === token) say(at + 1); };
    synth().speak(u);
  };
  const syncPause = () => {
    const b = bar?.querySelector('[data-listen="pause"]');
    if (b) { b.textContent = paused ? 'Resume' : 'Pause'; b.setAttribute('aria-pressed', String(paused)); }
  };
  const togglePause = () => {
    paused = !paused;
    if (paused) synth().pause(); else synth().resume();
    syncPause();
  };
  const stop = () => {
    token++;
    synth().cancel();
    unmark();
    const had = bar && bar.contains(doc.activeElement);
    bar?.remove();
    bar = null;
    start.hidden = false;
    if (had && start.isConnected) start.focus();
  };
  const openBar = () => {
    bar = doc.createElement('div');
    bar.className = 'fe-listen-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Listen');
    bar.innerHTML = `<button type="button" data-listen="pause" aria-pressed="false">Pause</button>
<button type="button" data-listen="prev" aria-label="Previous sentence">‹</button>
<button type="button" data-listen="next" aria-label="Next sentence">›</button>
<select data-listen="rate" aria-label="Speed">${RATES.map((r) => `<option value="${r}"${r === rate ? ' selected' : ''}>${r}x</option>`).join('')}</select>
<button type="button" data-listen="stop">Stop</button>`;
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-listen]');
      if (!b) return;
      const what = b.dataset.listen;
      if (what === 'pause') togglePause();
      else if (what === 'prev') say(Math.max(0, at - 1));
      else if (what === 'next') say(at + 1);
      else if (what === 'stop') stop();
    });
    bar.addEventListener('change', (e) => { if (e.target.dataset.listen === 'rate') { rate = Number(e.target.value) || 1; say(at); } }); // the sentence again at the new speed
    bar.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); stop(); return; }
      if (e.key === ' ' && e.target.tagName !== 'SELECT') { e.preventDefault(); togglePause(); }
    });
    doc.body.append(bar);
  };
  start.addEventListener('click', () => {
    list = sentences();
    if (!list.length) return;
    start.hidden = true;
    openBar();
    say(0);
    bar?.querySelector('[data-listen="pause"]').focus();
  });
  win.__feListen = { stop };
}
export const LISTEN_SCRIPT = `(${listenPage})(document);
${LISTEN_FROM_SCRIPT}`; // Listen from a selection or a place (listen-from.js)
