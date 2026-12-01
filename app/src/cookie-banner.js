// Cookie Banner (ours, mirrors a site builder's; not read on the oracle). The Pages menu's Cookie Banner row opens a dialog:
// On, the banner's Words with a Privacy link, the Accept and Decline labels, and a Position (a Bar along the bottom or a
// Popup in a corner). Save keeps it as model.cookieBanner, one undo step. On the published page and in Export HTML, with it
// on, an Embed block's players from other sites carry data-src in place of src (render.js); bindCookieBanner shows the banner
// to a first-time visitor and draws a placeholder over each waiting frame, naming it, with Load anyway. Accept loads them
// all in place; the choice is kept in this browser for 6 months. A Cookie settings link under the footer brings it back.
// With Manage choices on, a Manage button opens a panel of switches per kind (cookie-choices.js); Cookie settings opens it too.
import { KINDS, kindOf, allowed, keptChoices, bindChoices, CHOICES_SCRIPT } from './cookie-choices.js';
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
.fe-cookie-banner button,.fe-cookie-wait button,.fe-cookie-panel button{padding:8px 16px;border:1px solid #111;background:#fff;color:#111;font:inherit;cursor:pointer}.fe-cookie-banner [data-cookie=accept],.fe-cookie-panel [data-choice=save]{background:#111;color:#fff}
.fe-cookie-panel{position:fixed;z-index:9001;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,calc(100vw - 32px));box-sizing:border-box;padding:20px;background:#fff;color:#111;font:400 14px/1.4 sans-serif;box-shadow:0 4px 32px rgba(0,0,0,.3)}.fe-cookie-panel[hidden]{display:none}
.fe-cookie-panel-head{margin:0 0 14px;font-size:18px}.fe-cookie-kind{display:flex;gap:10px;align-items:flex-start;margin:0 0 12px;cursor:pointer}.fe-cookie-kind small{display:block;opacity:.7}.fe-cookie-panel .fe-cookie-buttons{justify-content:flex-end}
.fe-cookie-foot{margin:0;padding:8px 20px;text-align:center}.fe-cookie-settings{padding:0;border:0;background:none;color:inherit;font:12px sans-serif;text-decoration:underline;cursor:pointer;opacity:.7}
.fe-cookie-wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px;background:#eee;color:#111;font:400 14px/1.4 sans-serif;text-align:center}.fe-cookie-wait p{margin:0}`;

// The banner, hidden until bindCookieBanner finds no choice kept, and the footer link; '' with the banner off.
export function cookieBannerHtml(model) {
  if (!cookieGated(model)) return '';
  const c = cookieOf(model), href = safeLink(c.privacy);
  return `<div class="fe-cookie-ui"><style>${CSS}</style><div class="fe-cookie-banner fe-cookie-${c.position === 'popup' ? 'popup' : 'bar'}" role="region" aria-label="Cookie banner" hidden><p class="fe-cookie-words">${esc(c.words)}${href ? ` <a href="${esc(href)}">Privacy Policy</a>` : ''}</p><div class="fe-cookie-buttons"><button type="button" data-cookie="decline">${esc(c.decline || 'Decline')}</button>${c.manage ? '<button type="button" data-cookie="manage">Manage</button>' : ''}<button type="button" data-cookie="accept">${esc(c.accept || 'Accept')}</button></div></div>${c.manage ? '<div class="fe-cookie-panel" role="dialog" aria-modal="true" aria-labelledby="fe-cookie-panel-head" hidden></div>' : ''}<p class="fe-cookie-foot"><button type="button" class="fe-cookie-settings">Cookie settings</button></p></div>`;
}

// Runs on the page as written (stringified into Export HTML): it reads nothing from this module. C: cookie-choices.js's
// KINDS, kindOf, allowed, keptChoices and bindChoices (COOKIE_CHOICES here, the script's own copies in Export HTML).
export function bindCookieBanner(doc, C) {
  const KEY = 'fluid-editor:cookies:v1', AGE = 183 * 864e5, banner = doc.querySelector('.fe-cookie-banner');
  if (!banner) return;
  const kept = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return c && Date.now() - c.at < AGE ? c.choice : null; } catch { return null; } };
  const NAMES = [[/youtube/, 'YouTube video'], [/vimeo/, 'Vimeo video'], [/spotify/, 'Spotify player'], [/soundcloud/, 'SoundCloud player'], [/google\.|maps\./, 'Google Map'], [/loom/, 'Loom video'], [/codepen/, 'CodePen']];
  const nameOf = (src) => { const n = NAMES.find(([re]) => re.test(src)); if (n) return n[1]; try { return `Content from ${new URL(src, location.href).hostname}`; } catch { return 'Embedded content'; } };
  const frames = () => [...doc.querySelectorAll('iframe[data-src]')];
  const load = (f) => { const w = f.nextElementSibling; if (w && w.classList.contains('fe-cookie-wait')) w.remove(); f.src = f.dataset.src; f.removeAttribute('data-src'); };
  const wait = (f) => {
    if (f.nextElementSibling?.classList.contains('fe-cookie-wait')) return;
    const p = f.parentNode; if (p.nodeType === 1 && getComputedStyle(p).position === 'static') p.style.position = 'relative';
    const kind = C.kindOf(f.dataset.src), word = C.KINDS.find((k) => k.kind === kind).name.toLowerCase();
    const w = doc.createElement('div'); w.className = 'fe-cookie-wait'; w.innerHTML = '<p></p><div class="fe-cookie-buttons"><button type="button">Load anyway</button><button type="button"></button></div>';
    w.firstChild.textContent = `${nameOf(f.dataset.src)}: waits for your cookie choice. Allowing ${word} loads it.`;
    const [one, all] = w.querySelectorAll('button'); all.textContent = `Allow all ${word}`;
    one.addEventListener('click', () => load(f)); all.addEventListener('click', () => choose({ ...C.keptChoices(kept()), [kind]: true })); f.after(w);
  };
  const ok = (choice, f) => C.allowed(choice, C.kindOf(f.dataset.src));
  const choose = (choice) => { try { localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() })); } catch {} banner.hidden = true; frames().forEach((f) => ok(choice, f) && load(f)); };
  banner.querySelector('[data-cookie="accept"]').addEventListener('click', () => choose('accept'));
  banner.querySelector('[data-cookie="decline"]').addEventListener('click', () => choose('decline'));
  // Manage, shown only when the page has a waiting frame: the panel of kinds; Cookie settings opens it too, with the kept choices.
  const manage = C.bindChoices(doc, { kinds: [...new Set(frames().map((f) => C.kindOf(f.dataset.src)))], kept, save: choose }), mb = banner.querySelector('[data-cookie="manage"]');
  if (mb) { mb.hidden = !manage; mb.addEventListener('click', () => manage?.()); }
  doc.querySelector('.fe-cookie-settings')?.addEventListener('click', () => { if (manage) { manage(); return; } banner.hidden = false; banner.querySelector('button').focus(); });
  const now = kept();
  frames().forEach((f) => (ok(now, f) ? load(f) : wait(f))); banner.hidden = !!now;
}
export const COOKIE_CHOICES = { KINDS, kindOf, allowed, keptChoices, bindChoices };
export const COOKIE_BANNER_SCRIPT = `(() => {\n${CHOICES_SCRIPT}\n(${bindCookieBanner})(document, { KINDS, kindOf, allowed, keptChoices, bindChoices });\n})();`;

// The editor's dialog (page-settings.css). read(): the model's cookieBanner; save(next) only when something changed.
export function openCookieBanner({ read, save, back }) {
  if (document.querySelector('.page-settings')) return;
  const now = { ...COOKIE_DEFAULTS, ...read() }, host = document.createElement('div');
  const field = (k, label) => `<label class="ps-label">${label}<input type="text" class="ps-title" data-k="${k}" value="${esc(now[k])}" autocomplete="off"></label>`;
  host.className = 'page-settings';
  host.innerHTML = `<div class="ps-shade" data-ps="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="cb-head"><h2 class="ps-head" id="cb-head">Cookie Banner</h2>
<label class="ps-switch"><input type="checkbox" data-k="on" role="switch"${now.on ? ' checked' : ''}>On</label>
<label class="ps-label">Words<textarea class="ps-desc" data-k="words" rows="3">${esc(now.words)}</textarea></label>
${field('privacy', 'Privacy link')}${field('accept', 'Accept label')}${field('decline', 'Decline label')}
<label class="ps-switch"><input type="checkbox" data-k="manage" role="switch"${now.manage ? ' checked' : ''}>Manage choices</label>
<label class="ps-label">Position<select data-k="position"><option value="bar"${now.position !== 'popup' ? ' selected' : ''}>Bar along the bottom</option><option value="popup"${now.position === 'popup' ? ' selected' : ''}>Popup in a corner</option></select></label>
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-save" data-ps="save">Save</button></div></div>`;
  document.body.append(host);
  const close = (keep) => {
    const next = {};
    for (const el of host.querySelectorAll('[data-k]')) next[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value.trim() || COOKIE_DEFAULTS[el.dataset.k];
    host.remove(); back?.focus?.();
    if (keep && Object.keys(next).some((k) => next[k] !== now[k])) save(next);
  };
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-ps]'); if (b) close(b.dataset.ps === 'save'); });
  host.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the dialog's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll('input, textarea, select, button')], at = all.indexOf(document.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  host.querySelector('[data-k="on"]').focus();
}
