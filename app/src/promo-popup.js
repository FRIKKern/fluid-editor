// Promotional Pop-up (ours, mirrors a site builder's; not read on the oracle). The Pages menu's Promotional Pop-up row opens
// a dialog: On, a Title, Words, an optional Picture, an Action (a Button with its label and link, or an Email sign-up that
// is a Newsletter's form: its checks, newsletter-post.js's submit and Post-Submit message), a Trigger (after N seconds, or
// once the visitor has scrolled N % of the page; or on a return visit, after N pages, not for those signed up: promo-visits.js), Show again after N days, and Pages (all, or the open one). Save sets
// model.promoPopup as one undo step; the editor's Save keeps it for the site under a key of its own, as the Announcement
// Bar is. On the published page and in Export HTML the pop-up opens as a modal dialog when its trigger fires, named by its
// Title, holding the focus; Close, Escape, a press on the shade or Back close it, under the lightbox's scroll lock (the
// root's feScroll and feUnlock). It shows once per visitor per period, kept in this browser.
// A Layout (promo-layouts.js) picks Card, Side panel, Bar or Full screen; Side panel and Bar are non-modal regions instead,
// which a phone visitor can also drag off toward their edge (promo-swipe.js).
import { newsletterFormTag, newsletterPostHtml } from './newsletter-post.js';
import { THANKS } from './form-thanks.js';
import { promoCodeOf, promoCodeHtml } from './promo-code.js';
import { layoutOf, modal, layoutCss, layoutRowHtml } from './promo-layouts.js';
import { showPreview } from './promo-preview.js';
import { visitTerms, visitsOf, qualifies, countVisit, VISIT_WHENS, visitWhenOf, visitRowsHtml, bindVisitRows } from './promo-visits.js';
import { onPageShown } from './promo-pageviews.js';
import { swipeLayout, swipeClose, bindPromoSwipe } from './promo-swipe.js';

export const PROMO_KEY = 'fluid-editor:promo:v1';
export const PROMO_DEFAULTS = { on: false, title: '', words: '', image: '', action: 'button', label: 'Learn more', href: '', post: { message: THANKS }, trigger: { seconds: 5 }, days: 7, pages: 'all', page: '', code: '', codeAfterSignUp: false, layout: 'card' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safeLink = (u) => (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(String(u || '').trim()) ? String(u).trim() : '');
const safePicture = (u) => (/^(https?:\/\/|\/|data:image\/)/i.test(String(u || '').trim()) ? String(u).trim() : '');
const num = (v, d, lo, hi) => (Number.isFinite(+v) && String(v).trim() !== '' ? Math.min(hi, Math.max(lo, Math.round(+v))) : d);
export const promoOf = (model) => {
  const p = { ...PROMO_DEFAULTS, ...model?.promoPopup }, t = p.trigger || {};
  return { ...p, title: String(p.title ?? ''), trigger: { ...(t.scroll != null ? { scroll: num(t.scroll, 50, 1, 100) } : { seconds: num(t.seconds, 5, 0, 3600) }), ...visitTerms(t) }, days: num(p.days, 7, 0, 3650) };
};
const markOf = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

// Save keeps the open page's pop-up for the site; a page read back here draws it, unless it is set for another page only.
export function keepSitePromo(model, store = globalThis.localStorage) {
  if (!model?.promoPopup || typeof model.promoPopup !== 'object') return;
  try { store.setItem(PROMO_KEY, JSON.stringify(model.promoPopup)); } catch {}
}
export function withSitePromo(model, name, store = globalThis.localStorage) {
  if (!model) return model;
  let p = null;
  try { p = JSON.parse(store.getItem(PROMO_KEY)); } catch {}
  if (!p || typeof p !== 'object') return model;
  if (p.pages === 'this' && (p.page || '') !== (name || '')) { const { promoPopup, ...rest } = model; return rest; }
  return { ...model, promoPopup: p };
}

const CSS = `.fe-promo{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;padding:16px;font:400 16px/1.5 sans-serif}.fe-promo[hidden]{display:none}
.fe-promo-shade{position:absolute;inset:0;background:rgba(0,0,0,.6)}.fe-promo-box{position:relative;box-sizing:border-box;width:min(480px,100%);max-height:calc(100vh - 32px);overflow:auto;padding:40px 32px 32px;background:#fff;color:#111;text-align:center;box-shadow:0 8px 40px rgba(0,0,0,.3)}
.fe-promo-close{position:absolute;right:8px;top:8px;width:36px;height:36px;padding:0;border:0;background:none;color:inherit;font:24px/1 sans-serif;cursor:pointer}
.fe-promo-pic{display:block;width:100%;max-height:240px;object-fit:cover;margin:0 0 20px}.fe-promo-title{margin:0 0 12px;font-size:28px;line-height:1.2}.fe-promo-words p{margin:0 0 16px}
.fe-promo-button{display:inline-block;padding:14px 28px;border-radius:300px;background:#111;color:#fff;text-decoration:none}.fe-promo .newsletter-form-field-element{width:100%;box-sizing:border-box}`;

// The pop-up, hidden until bindPromoPopup's trigger fires; '' with it off. With script, it carries its own (Export HTML).
export function promoPopupHtml(model, script = false) {
  const p = promoOf(model);
  if (!p.on) return '';
  const pic = safePicture(p.image), href = safeLink(p.href), words = String(p.words || '').trim();
  const b = { id: 'promo-popup', post: { ...p.post } };
  const act = p.action === 'email'
    ? `<div class="newsletter-form-wrapper newsletter-form-wrapper--layoutStack newsletter-form-wrapper--alignCenter">${newsletterFormTag(b)}<div class="newsletter-form-body"><div class="newsletter-form-fields-wrapper form-fields"><div class="newsletter-form-field-wrapper form-item field email required"><label class="newsletter-form-field-label title">Email Address</label><input class="newsletter-form-field-element field-element" type="email" placeholder="Email Address" aria-label="Email Address" autocomplete="email" required></div></div> <div class="newsletter-form-button-wrapper submit-wrapper"><button class="newsletter-form-button" type="submit"><span class="newsletter-form-button-label">Sign Up</span></button></div></div>${newsletterPostHtml(b, promoCodeHtml(p, true))}</form></div>`
    : href ? `<a class="fe-promo-button" href="${esc(href)}">${esc(p.label || 'Learn more')}</a>` : '';
  const after = p.trigger.scroll != null ? `p:${p.trigger.scroll}` : `s:${p.trigger.seconds}`;
  const name = p.title.trim() ? ' aria-labelledby="fe-promo-title"' : ' aria-label="Pop-up"', lay = layoutOf(p), shut = modal(lay); // Side panel and Bar: no shade, no hold
  return `<div class="fe-promo fe-promo-${lay}" hidden data-after="${after}"${Object.keys(visitTerms(p.trigger)).length ? ` data-visits="${esc(JSON.stringify(visitTerms(p.trigger)))}"` : ''} data-days="${p.days}" data-mark="${markOf(`${p.title}|${words}|${p.action}${p.code ? `|${p.code}` : ''}`)}"><style>${CSS}
${layoutCss()}</style>${shut ? '<div class="fe-promo-shade"></div>' : ''}`
    + `<div class="fe-promo-box" ${shut ? 'role="dialog" aria-modal="true"' : 'role="region"'}${name}><button type="button" class="fe-promo-close" aria-label="Close">×</button>`
    + `${pic ? `<img class="fe-promo-pic" src="${esc(pic)}" alt="">` : ''}${p.title.trim() ? `<h2 class="fe-promo-title" id="fe-promo-title">${esc(p.title.trim())}</h2>` : ''}`
    + `${words ? `<div class="fe-promo-words">${words.split(/\n+/).map((l) => `<p>${esc(l)}</p>`).join('')}</div>` : ''}${promoCodeHtml(p)}${act}</div></div>`
    + (script ? `<script>${PROMO_SCRIPT}</script>` : '');
}

// Runs on the page as written (stringified into Export HTML): it reads nothing from this module but promo-visits.js's and promo-swipe.js's helpers, which PROMO_SCRIPT writes ahead of it. A redraw binds afresh.
export function bindPromoPopup(doc) {
  const w = doc.defaultView, r = doc.documentElement, box = doc.querySelector('.fe-promo');
  w.feOffPromo?.abort(); w.feClosePromo?.(); w.feClosePromo = null; w.feWaitPromo = null; // a redraw: the old pop-up stops and closes
  if (!box) return;
  const KEY = 'fluid-editor:promo-shown:v1', mark = box.dataset.mark, age = (+box.dataset.days || 0) * 864e5;
  if (!w.feVisits) try { w.feVisits = countVisit(w.localStorage, Date.now(), age); } catch {} // this page, counted once (promo-visits.js)
  try { const k = JSON.parse(w.localStorage.getItem(KEY)); if (k && k.mark === mark && Date.now() - k.at < age) return; } catch {}
  const ac = new AbortController(), signal = ac.signal;
  w.feOffPromo = ac;
  const held = !!box.querySelector('[aria-modal="true"]'); // a Side panel or Bar leaves the page usable: no scroll lock, no Back step, no focus hold
  let from = null, pushed = false, going = 0, locked = false;
  const lock = () => { // the lightbox's lock (lightbox.js): one count on the root, the last to close puts the page back
    locked = true;
    if (r.feScroll) { r.feScroll.n++; return; }
    const bar = w.innerWidth - r.clientWidth, k = r.feScroll = { n: 1, o: r.style.overflow, p: r.style.paddingRight, x: w.scrollX, y: w.scrollY };
    r.style.overflow = 'hidden';
    if (bar > 0) r.style.paddingRight = (parseFloat(w.getComputedStyle(r).paddingRight) + bar) + 'px';
    r.feUnlock = (all) => {
      if (r.feScroll !== k || (--k.n > 0 && !all)) return;
      r.style.overflow = k.o; r.style.paddingRight = k.p;
      delete r.feScroll; delete r.feUnlock;
      w.scrollTo({ left: k.x, top: k.y, behavior: 'instant' });
    };
  };
  const open = () => {
    if (!box.isConnected || !box.hidden || signal.aborted) return;
    ac.abort(); w.feOffPromo = null; // it fires once
    try { w.localStorage.setItem(KEY, JSON.stringify({ mark, at: Date.now() })); } catch {}
    from = doc.activeElement; box.hidden = false;
    bindPromoSwipe(box, () => close()); // the Bar and Side panel follow a finger off (promo-swipe.js)
    if (!held) return;
    lock();
    if (!w.frameElement) { w.history.pushState({ fePromo: true }, ''); pushed = true; }
    box.querySelector('.fe-promo-close').focus();
  };
  const close = (popped) => {
    if (box.hidden) return;
    const inside = box.contains(doc.activeElement);
    box.hidden = true;
    if (pushed) { pushed = false; if (!popped) { going++; w.history.back(); } }
    if (locked) { locked = false; r.feUnlock?.(); }
    if (!held && !inside) return; // the visitor is elsewhere on the page: leave the focus there
    if (from && from !== doc.body && from.isConnected) from.focus(); else doc.activeElement?.blur?.();
  };
  w.feClosePromo = () => close();
  box.querySelector('.fe-promo-close').addEventListener('click', () => close());
  box.querySelector('.fe-promo-shade')?.addEventListener('click', () => close());
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab' || !held) return;
    const all = [...box.querySelectorAll('button, a[href], input')].filter((x) => x.getClientRects().length), i = all.indexOf(doc.activeElement);
    e.preventDefault();
    all[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
  });
  w.addEventListener('popstate', () => { if (going) { going--; return; } if (!box.hidden && pushed) close(true); });
  let waiting = null;
  const wait = (on) => { // the trigger's seconds or scroll wait; wait(false) stops it (a page switch in the one file, promo-pageviews.js)
    waiting?.abort(); waiting = null;
    if (!on || signal.aborted) return;
    const c = waiting = new AbortController(), s = c.signal, [kind, n] = box.dataset.after.split(':');
    signal.addEventListener('abort', () => c.abort(), { signal: s });
    if (kind === 'p') {
      const seen = () => { const h = r.scrollHeight - w.innerHeight; if (h > 0 && (w.scrollY / h) * 100 >= +n) open(); };
      w.addEventListener('scroll', seen, { passive: true, signal: s });
      seen();
    } else {
      const timer = setTimeout(open, (+n || 0) * 1000);
      s.addEventListener('abort', () => clearTimeout(timer));
    }
  };
  w.feWaitPromo = wait;
  if (qualifies(JSON.parse(box.dataset.visits || '{}'), w.feVisits || { sessions: 1, pages: 1 })) wait(true); // a return visit, N pages, not signed up
}
// Its helpers ahead of it (promo-visits.js, promo-swipe.js); Export Site's one file counts each page it switches to (promo-pageviews.js).
export const PROMO_SCRIPT = `(() => { ${visitsOf} ${qualifies} ${countVisit} ${onPageShown} ${swipeLayout} ${swipeClose} ${bindPromoSwipe} (${bindPromoPopup})(document);
document.addEventListener('fe-page-shown', (e) => onPageShown(window, document.querySelector('.fe-promo'), e.detail)); })();`;

// The editor's dialog (page-settings.css). read(): the model's promoPopup; save(next) only when something changed.
export function openPromoPopup({ read, save, back }) {
  if (document.querySelector('.page-settings')) return;
  const now = promoOf({ promoPopup: read() }), host = document.createElement('div');
  const field = (k, label, v, type = 'text') => `<label class="ps-label" data-for="${k}">${label}<input type="${type}" class="ps-title" data-k="${k}" value="${esc(v)}" autocomplete="off"${type === 'number' ? ' min="0"' : ''}></label>`;
  const pick = (k, label, opts, v) => `<label class="ps-label">${label}<select data-k="${k}">${opts.map(([o, n]) => `<option value="${o}"${o === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const scroll = now.trigger.scroll != null, when = visitWhenOf(now.trigger) || (scroll ? 'scroll' : 'seconds');
  host.className = 'page-settings';
  host.innerHTML = `<div class="ps-shade" data-ps="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="pp-head"><h2 class="ps-head" id="pp-head">Promotional Pop-up</h2>
<label class="ps-switch"><input type="checkbox" data-k="on" role="switch"${now.on ? ' checked' : ''}>On</label>
${field('title', 'Title', now.title)}<label class="ps-label">Words<textarea class="ps-desc" data-k="words" rows="3">${esc(now.words)}</textarea></label>${field('code', 'Code', now.code)}<span class="ps-hidden-note" data-for="code-error" role="alert" style="color:#c00" hidden></span>${field('image', 'Picture link', now.image)}${layoutRowHtml(now)}
${pick('action', 'Action', [['button', 'Button'], ['email', 'Email sign-up']], now.action === 'email' ? 'email' : 'button')}
${field('label', 'Button label', now.label)}${field('href', 'Button link', now.href)}<label class="ps-switch" data-for="after"><input type="checkbox" data-k="after"${now.codeAfterSignUp ? ' checked' : ''}>Show code after sign-up</label><label class="ps-label" data-for="message">Message after sign-up<textarea class="ps-desc" data-k="message" rows="2">${esc(now.post?.message ?? THANKS)}</textarea></label>
${pick('when', 'Trigger', [['seconds', 'After a number of seconds'], ['scroll', 'After scrolling a share of the page'], ...VISIT_WHENS], when)}${visitRowsHtml(now.trigger)}
${field('amount', 'Seconds, or % of the page', scroll ? now.trigger.scroll : now.trigger.seconds, 'number')}${field('days', 'Show again after (days)', now.days, 'number')}
${pick('pages', 'Pages', [['all', 'All pages'], ['this', 'This page only']], now.pages === 'this' ? 'this' : 'all')}
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-cancel" data-ps="preview">Preview</button><button type="button" class="ps-save" data-ps="save">Save</button></div></div>`;
  document.body.append(host);
  const v = (k) => host.querySelector(`[data-k="${k}"]`);
  const shown = () => { const email = v('action').value === 'email'; for (const k of ['label', 'href']) host.querySelector(`[data-for="${k}"]`).style.display = email ? 'none' : ''; for (const k of ['message', 'after']) host.querySelector(`[data-for="${k}"]`).style.display = email ? '' : 'none'; };
  v('action').addEventListener('change', shown); shown();
  const terms = bindVisitRows(host); // a return visit or N pages wait their seconds; and the sign-up switch
  const draft = (code) => { const n = +v('amount').value, when = v('when').value; return { on: v('on').checked, title: v('title').value.trim(), words: v('words').value.trim(), image: v('image').value.trim(), action: v('action').value, label: v('label').value.trim() || PROMO_DEFAULTS.label, href: v('href').value.trim(), post: { message: v('message').value.trim() || THANKS }, code: code.code || '', codeAfterSignUp: v('after').checked,
      trigger: { ...(when === 'scroll' ? { scroll: num(n, 50, 1, 100) } : { seconds: num(n, 5, 0, 3600) }), ...terms() }, days: num(v('days').value, 7, 0, 3650), pages: v('pages').value, layout: layoutOf({ layout: v('layout').value }) }; };
  const close = (keep) => {
    const code = promoCodeOf({ code: v('code').value }), bad = host.querySelector('[data-for="code-error"]');
    if (keep && code.error) { bad.textContent = code.error; bad.hidden = false; v('code').focus(); return; } // Save waits
    const next = draft(code);
    host.remove(); back?.focus?.();
    if (keep && JSON.stringify(next) !== JSON.stringify(Object.fromEntries(Object.keys(next).map((k) => [k, now[k]])))) save(next);
  };
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-ps]'); if (b?.dataset.ps === 'preview') preview(b); else if (b) close(b.dataset.ps === 'save'); });
  const preview = (b) => { // the unsaved pop-up over the canvas (promo-preview.js); its end brings the dialog back
    host.style.display = 'none';
    showPreview(document.getElementById('site-frame')?.contentDocument?.body || document.body, draft(promoCodeOf({ code: v('code').value })), () => { host.style.display = ''; b.focus(); });
  };
  host.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the dialog's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll('input, textarea, select, button')].filter((x) => x.getClientRects().length), at = all.indexOf(document.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  v('on').focus();
}
