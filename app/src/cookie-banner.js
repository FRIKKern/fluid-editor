// Cookie Banner (ours, mirrors a site builder's; not read on the oracle). The Pages menu's Cookie Banner row opens a dialog:
// On, the banner's Words with a Privacy link, the Accept and Decline labels, and a Position (a Bar along the bottom or a
// Popup in a corner). Save keeps it as model.cookieBanner, one undo step. On the published page and in Export HTML, with it
// on, an Embed block's players from other sites carry data-src in place of src (render.js); bindCookieBanner shows the banner
// to a first-time visitor and draws a placeholder over each waiting frame, naming it, with Load anyway. Accept loads them
// all in place; the choice is kept in this browser for 6 months. A Cookie settings link under the footer brings it back.
// With Manage choices on, the banner's Manage opens the panel of kinds (cookie-choices.js); a frame loads when its kind is allowed.
import { KINDS, kindOf, allowed, keptChoices, choicesPanelHtml, bindChoices } from './cookie-choices.js';
import { showCookiePreview } from './cookie-preview.js';
export const COOKIE_DEFAULTS = { on: false, words: 'This site uses cookies to play videos, music and maps from other sites.', privacy: '', accept: 'Accept', decline: 'Decline', position: 'bar', manage: false };
export const cookieOf = (model) => ({ ...COOKIE_DEFAULTS, ...model?.cookieBanner });
export const cookieGated = (model) => !!model?.cookieBanner?.on;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safeLink = (u) => (/^(https?:\/\/|\/|#|mailto:)/i.test(String(u || '').trim()) ? String(u).trim() : '');
// An Embed block's pasted code: each frame waits too.
export const gateFrames = (html) => String(html).replace(/<iframe\b([^>]*?)\ssrc=/gi, '<iframe$1 data-src=');

const CSS = `.fe-cookie-banner{position:fixed;z-index:9000;display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;box-sizing:border-box;padding:16px 20px;background:#fff;color:#111;font:400 14px/1.4 sans-serif;box-shadow:0 2px 16px rgba(0,0,0,.2)}
.fe-cookie-banner[hidden]{display:none}.fe-cookie-bar{left:0;right:0;bottom:0}.fe-cookie-popup{right:16px;bottom:16px;max-width:min(360px,calc(100vw - 32px))}
.fe-cookie-words{flex:1 1 240px;margin:0}.fe-cookie-words a{color:inherit}.fe-cookie-buttons{display:flex;gap:8px}
.fe-cookie-banner button,.fe-cookie-wait button{padding:8px 16px;border:1px solid #111;background:#fff;color:#111;font:inherit;cursor:pointer}.fe-cookie-banner [data-cookie=accept]{background:#111;color:#fff}
.fe-cookie-foot{margin:0;padding:8px 20px;text-align:center}.fe-cookie-settings{padding:0;border:0;background:none;color:inherit;font:12px sans-serif;text-decoration:underline;cursor:pointer;opacity:.7}
.fe-cookie-wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px;background:#eee;color:#111;font:400 14px/1.4 sans-serif;text-align:center}.fe-cookie-wait p{margin:0}.fe-cookie-wait div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}`;

// The banner, hidden until bindCookieBanner finds no choice kept, and the footer link; '' with the banner off.
export function cookieBannerHtml(model) {
  if (!cookieGated(model)) return '';
  const c = cookieOf(model), href = safeLink(c.privacy);
  return `<div class="fe-cookie-ui"><style>${CSS}</style><div class="fe-cookie-banner fe-cookie-${c.position === 'popup' ? 'popup' : 'bar'}" role="region" aria-label="Cookie banner" hidden><p class="fe-cookie-words">${esc(c.words)}${href ? ` <a href="${esc(href)}">Privacy Policy</a>` : ''}</p><div class="fe-cookie-buttons">${c.manage ? '<button type="button" data-cookie="manage">Manage</button>' : ''}<button type="button" data-cookie="decline">${esc(c.decline || 'Decline')}</button><button type="button" data-cookie="accept">${esc(c.accept || 'Accept')}</button></div></div>${c.manage ? choicesPanelHtml(KINDS.map((k) => k.id)) : ''}<p class="fe-cookie-foot"><button type="button" class="fe-cookie-settings">Cookie settings</button></p></div>`;
}

// Runs on the page as written (stringified into Export HTML): it reads nothing from this module, and from cookie-choices.js
// only what COOKIE_BANNER_SCRIPT writes ahead of it.
export function bindCookieBanner(doc) {
  const KEY = 'fluid-editor:cookies:v1', AGE = 183 * 864e5, banner = doc.querySelector('.fe-cookie-banner');
  if (!banner) return;
  const kept = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return c && Date.now() - c.at < AGE ? c.choice : null; } catch { return null; } };
  const NAMES = [[/youtube/, 'YouTube video'], [/vimeo/, 'Vimeo video'], [/spotify/, 'Spotify player'], [/soundcloud/, 'SoundCloud player'], [/google\.|maps\./, 'Google Map'], [/loom/, 'Loom video'], [/codepen/, 'CodePen'], [/instagram\./, 'Instagram post'], [/tiktok\./, 'TikTok video'], [/twitter\.|\/\/(www\.)?x\.com/, 'X post'], [/pinterest\./, 'Pinterest pin']];
  const nameOf = (src) => { const n = NAMES.find(([re]) => re.test(src)); if (n) return n[1]; try { return `Content from ${new URL(src, location.href).hostname}`; } catch { return 'Embedded content'; } };
  const frames = () => [...doc.querySelectorAll('iframe[data-src]')];
  for (const f of frames()) f.dataset.cookieKind = kindOf(f.dataset.src);
  const kindName = (kind) => (KINDS.find((k) => k.id === kind) || KINDS[KINDS.length - 1]).name;
  // A linked background video stays behind its still for a visitor who asks for less motion or to save data (as bg-video.js).
  const still = () => { const w = doc.defaultView; return !!(w?.matchMedia?.('(prefers-reduced-motion: reduce)').matches || w?.navigator?.connection?.saveData); };
  const load = (f) => { if (f.classList.contains('section-background-link') && still()) return; const w = f.nextElementSibling; if (w && w.classList.contains('fe-cookie-wait')) w.remove(); f.src = f.dataset.src; f.removeAttribute('data-src'); };
  const wait = (f) => {
    if (f.nextElementSibling?.classList.contains('fe-cookie-wait')) return;
    const p = f.parentNode; if (p.nodeType === 1 && getComputedStyle(p).position === 'static') p.style.position = 'relative';
    const kind = f.dataset.cookieKind, name = kindName(kind), w = doc.createElement('div');
    w.className = 'fe-cookie-wait'; w.innerHTML = '<p></p><div><button type="button">Load anyway</button><button type="button"></button></div>';
    const [one, all] = w.querySelectorAll('button');
    w.firstChild.textContent = `${nameOf(f.dataset.src)} loads when you allow ${name}.`; all.textContent = `Allow all ${name.toLowerCase()}`;
    one.addEventListener('click', () => load(f)); all.addEventListener('click', () => choose({ ...keptChoices(kept()), [kind]: true })); f.after(w);
  };
  // A choice per kind with every kind on is kept as 'accept', and with none as 'decline', which older pages read.
  const choose = (picked) => {
    const on = typeof picked === 'object' ? Object.values(picked) : [], choice = !on.length ? picked : on.every(Boolean) ? 'accept' : on.some(Boolean) ? picked : 'decline';
    try { localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() })); } catch {}
    banner.hidden = true; frames().filter((f) => allowed(choice, f.dataset.cookieKind)).forEach(load);
  };
  const panel = bindChoices(doc, choose), manage = () => panel.open(keptChoices(kept()));
  banner.querySelector('[data-cookie="accept"]').addEventListener('click', () => choose('accept'));
  banner.querySelector('[data-cookie="decline"]').addEventListener('click', () => choose('decline'));
  banner.querySelector('[data-cookie="manage"]')?.addEventListener('click', manage);
  doc.querySelector('.fe-cookie-settings')?.addEventListener('click', () => { if (panel) { manage(); return; } banner.hidden = false; banner.querySelector('button').focus(); });
  const now = kept();
  for (const f of frames()) if (allowed(now, f.dataset.cookieKind)) load(f); else if (!f.classList.contains('section-background-link')) wait(f); // a background video waits behind its still, with no placeholder
  banner.hidden = !!now;
}
export const COOKIE_BANNER_SCRIPT = `(() => { const KINDS = ${JSON.stringify(KINDS)};
${kindOf}
${allowed}
${keptChoices}
${bindChoices}
(${bindCookieBanner})(document); })();`;

// The editor's dialog (page-settings.css). read(): the model's cookieBanner; save(next) only when something changed.
// Preview shows the unsaved banner over the canvas (cookie-preview.js).
export function openCookieBanner({ read, save, back }) {
  if (document.querySelector('.page-settings')) return;
  const now = { ...COOKIE_DEFAULTS, ...read() }, host = document.createElement('div');
  const field = (k, label) => `<label class="ps-label">${label}<input type="text" class="ps-title" data-k="${k}" value="${esc(now[k])}" autocomplete="off"></label>`;
  host.className = 'page-settings';
  host.innerHTML = `<div class="ps-shade" data-ps="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="cb-head"><h2 class="ps-head" id="cb-head">Cookie Banner</h2>
<label class="ps-switch"><input type="checkbox" data-k="on" role="switch"${now.on ? ' checked' : ''}>On</label>
<label class="ps-switch"><input type="checkbox" data-k="manage" role="switch"${now.manage ? ' checked' : ''}>Manage choices: visitors choose videos, music, maps and other content apart</label>
<label class="ps-label">Words<textarea class="ps-desc" data-k="words" rows="3">${esc(now.words)}</textarea></label>
${field('privacy', 'Privacy link')}${field('accept', 'Accept label')}${field('decline', 'Decline label')}
<label class="ps-label">Position<select data-k="position"><option value="bar"${now.position !== 'popup' ? ' selected' : ''}>Bar along the bottom</option><option value="popup"${now.position === 'popup' ? ' selected' : ''}>Popup in a corner</option></select></label>
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-cancel" data-ps="preview">Preview</button><button type="button" class="ps-save" data-ps="save">Save</button></div></div>`;
  document.body.append(host);
  const draft = () => {
    const next = {};
    for (const el of host.querySelectorAll('[data-k]')) next[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value.trim() || COOKIE_DEFAULTS[el.dataset.k];
    return next;
  };
  const close = (keep) => {
    const next = draft();
    host.remove(); back?.focus?.();
    if (keep && Object.keys(next).some((k) => next[k] !== now[k])) save(next);
  };
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-ps]'); if (b?.dataset.ps === 'preview') preview(b); else if (b) close(b.dataset.ps === 'save'); });
  const preview = (b) => { // the unsaved banner over the canvas (cookie-preview.js); its end brings the dialog back
    host.style.display = 'none';
    showCookiePreview(document.getElementById('site-frame')?.contentDocument?.body || document.body, draft(), () => { host.style.display = ''; b.focus(); });
  };
  host.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the dialog's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll('input, textarea, select, button')], at = all.indexOf(document.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  host.querySelector('[data-k="on"]').focus();
}
