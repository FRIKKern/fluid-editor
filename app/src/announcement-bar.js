// Announcement Bar (ours, mirrors a site builder's site-wide bar; not read on the oracle). The Pages menu's Announcement
// Bar row opens a dialog: On, the Message (bold, italic and links kept), an optional Link, and a Background and Text colour
// from the palette's roles. Save sets model.announcement as one undo step and keeps it for the whole site under a key of
// its own, as the site footer is (site-footer.js): every page read back in this browser draws it. On the published page and
// in Export HTML, with it on, a bar above the header holds the message (as the link, or with the link after it) and a
// Close button; Close hides it for this visitor until the message changes, kept in this browser. Ends and Show Countdown
// (announce-countdown.js) count down to an end and take the bar off the page when it passes. Up to five messages take
// turns (announcement-rotate.js).
import { countdownBits, COUNTDOWN_SCRIPT, endsRows, endsKept } from './announce-countdown.js';
import { messagesOf, messagesHtml, TURN_SCRIPT, messageRows, bindMessages } from './announcement-rotate.js';
export const ANNOUNCE_KEY = 'fluid-editor:announcement:v1';
export const ROLES = [['white', 'White'], ['black', 'Black'], ['accent', 'Accent'], ['lightAccent', 'Light Accent'], ['darkAccent', 'Dark Accent']];
export const ANNOUNCE_DEFAULTS = { on: false, message: '', href: '', bg: 'accent', ink: 'black', ends: '', countdown: false, messages: [], every: 6 };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safeLink = (u) => (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(String(u || '').trim()) ? String(u).trim() : '');
const role = (r, d) => (ROLES.some(([k]) => k === r) ? r : d);

export const announcementOf = (model) => ({ ...ANNOUNCE_DEFAULTS, ...model?.announcement });

// The message's words with only b, strong, i, em, br and a safe <a href> kept; every other tag goes, its words stay.
export function announcementWords(html) {
  return String(html || '').replace(/<(script|style)\b[\s\S]*?(<\/\1\s*>|$)/gi, '').split(/(<[^<>]*>)/).map((part) => {
    const tag = /^<(\/?)([a-z]+)\b([^>]*)>$/i.exec(part);
    if (!tag) return part.replace(/[<>]/g, (c) => (c === '<' ? '&lt;' : '&gt;'));
    const [, close, name] = tag, n = name.toLowerCase();
    if (['b', 'strong', 'i', 'em'].includes(n)) return `<${close}${n}>`;
    if (n === 'br' && !close) return '<br>';
    if (n !== 'a') return '';
    if (close) return '</a>';
    const href = safeLink((/\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag[3]) || [])[2] ?? '');
    return href ? `<a href="${esc(href)}">` : '<a>';
  }).join('');
}

// A short mark of what the bar says: Close keeps it, so any changed message shows again.
const markOf = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

const CSS = `.fe-announcement{position:relative;z-index:11;display:flex;align-items:center;justify-content:center;gap:12px;box-sizing:border-box;min-height:40px;padding:8px 48px;font:400 14px/1.4 sans-serif;text-align:center}
.fe-announcement[hidden]{display:none}.fe-announcement-words{margin:0}.fe-announcement a{color:inherit}
.fe-announcement-close{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:32px;height:32px;padding:0;border:0;background:none;color:inherit;font:20px/1 sans-serif;cursor:pointer}`;

// One message drawn: as the link, or with the link after it.
const innerOf = ({ words, href }) => (!href ? words : /<a\b/.test(words) ? `${words} <a href="${esc(href)}">Learn more</a>` : `<a href="${esc(href)}">${words}</a>`);

// The bar, '' with it off, with no message or past its end. It sits before the header (render.js, page.html).
export function announcementHtml(model, now = Date.now()) {
  const a = announcementOf(model), shown = messagesOf(a).map((m) => ({ words: announcementWords(m.message).trim(), href: safeLink(m.href) })).filter((m) => m.words);
  const left = countdownBits(a, now);
  if (!a.on || !shown.length || !left) return '';
  const mark = markOf(shown.map(({ words, href }) => `${words}|${href}`).join('\n'));
  const body = shown.length > 1 ? messagesHtml(a, shown.map(innerOf), left.html) : `<p class="fe-announcement-words">${innerOf(shown[0])}${left.html}</p>`; // two or more take turns
  const style = `background:hsla(var(--${role(a.bg, 'accent')}-hsl),1);color:hsla(var(--${role(a.ink, 'black')}-hsl),1)`;
  return `<div class="fe-announcement" role="region" aria-label="Announcement" data-mark="${mark}"${left.attr} style="${style}"><style>${CSS}</style>${body}<button type="button" class="fe-announcement-close" aria-label="Close announcement">×</button></div>`;
}

// Runs on the page as written (stringified into Export HTML): it reads nothing from this module. turn: the messages'
// turning (announcement-rotate.js), passed in.
export function bindAnnouncement(doc, turn) {
  const KEY = 'fluid-editor:announcement-closed:v1', bar = doc.querySelector('.fe-announcement');
  if (!bar) return;
  turn?.(bar);
  const moved = () => dispatchEvent(new Event('resize')); // the header's script pads the first section again
  try { if (localStorage.getItem(KEY) === bar.dataset.mark) { bar.hidden = true; moved(); } } catch {}
  bar.querySelector('.fe-announcement-close').addEventListener('click', () => {
    try { localStorage.setItem(KEY, bar.dataset.mark); } catch {}
    bar.hidden = true; moved();
  });
}
export const ANNOUNCEMENT_SCRIPT = `(${bindAnnouncement})(document, ${TURN_SCRIPT});${COUNTDOWN_SCRIPT}`;

// Save keeps the open page's bar for the whole site; a page read back in this browser draws the kept one.
export function keepSiteAnnouncement(model, store = globalThis.localStorage) {
  if (!model?.announcement || typeof model.announcement !== 'object') return;
  try { store.setItem(ANNOUNCE_KEY, JSON.stringify(model.announcement)); } catch {}
}
export function withSiteAnnouncement(model, store = globalThis.localStorage) {
  if (!model) return model;
  let a = null;
  try { a = JSON.parse(store.getItem(ANNOUNCE_KEY)); } catch {}
  return a && typeof a === 'object' ? { ...model, announcement: a } : model;
}

// The editor's dialog (page-settings.css). read(): the model's announcement; save(next) only when something changed.
export function openAnnouncementBar({ read, save, back }) {
  if (document.querySelector('.page-settings')) return;
  const now = { ...ANNOUNCE_DEFAULTS, ...read() }, host = document.createElement('div');
  const pick = (k, label) => `<label class="ps-label">${label}<select data-k="${k}">${ROLES.map(([v, n]) => `<option value="${v}"${now[k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  host.className = 'page-settings';
  host.innerHTML = `<div class="ps-shade" data-ps="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="ab-head"><h2 class="ps-head" id="ab-head">Announcement Bar</h2>
<label class="ps-switch"><input type="checkbox" data-k="on" role="switch"${now.on ? ' checked' : ''}>On</label>
${messageRows(now)}
${endsRows(now)}
${pick('bg', 'Background')}${pick('ink', 'Text')}
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-save" data-ps="save">Save</button></div></div>`;
  document.body.append(host);
  const messages = bindMessages(host); // the messages, their links and Change every (announcement-rotate.js)
  const close = (keep) => {
    const next = {};
    for (const el of host.querySelectorAll('[data-k]')) next[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value.trim();
    Object.assign(next, messages());
    if (keep && !endsKept(host, next)) return; // an end in the past waits
    host.remove(); back?.focus?.();
    if (keep && Object.keys(next).some((k) => JSON.stringify(next[k]) !== JSON.stringify(now[k]))) save(next);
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
