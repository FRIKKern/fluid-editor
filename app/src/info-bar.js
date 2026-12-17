// Mobile Information Bar (ours, mirrors a site builder's; not read on the oracle). The Pages menu's Mobile Information Bar
// row opens a dialog: On, a Look (Light, Dark, Accent), Phone, Email, Hours (a line per day, Monday first) and the Address;
// Phone, Email and Address start from the Social Links and the first Map block (infoSeed). Save sets model.infoBar as one
// undo step; the editor's Save keeps it for the site, as the Announcement Bar is. On the published page and in Export HTML,
// below 768 px wide, a bar is fixed along the bottom: Call (tel:), Email (mailto:), Directions (map-place.js's maps
// address) and Hours, for whichever are filled. Hours opens a sheet listing the week, today marked, reading Open now or
// Closed from the visitor's clock. It slides away while scrolling down (info-bar-hide.js). The bar hides while the phone
// menu is open or the page is scroll-locked (a lightbox).
import { placeOf } from './map-place.js';
import { socialKind } from './social-networks.js';
import { chatOf, chatButtonsHtml, fitButtons, MORE_CSS, bindInfoChat, chatFieldsHtml, chatValues, chatWaits } from './info-bar-chat.js';
import { hideOnScroll, bindInfoHide, HIDE_CSS } from './info-bar-hide.js';

export const INFO_KEY = 'fluid-editor:info-bar:v1';
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LOOKS = ['light', 'dark', 'accent'];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const week = (h) => Array.from({ length: 7 }, (_, i) => String((Array.isArray(h) ? h : [])[i] ?? '').trim());
export const infoOf = (bar) => {
  const b = bar && typeof bar === 'object' ? bar : {}, s = (k) => String(b[k] ?? '').trim();
  return { on: !!b.on, look: LOOKS.includes(b.look) ? b.look : 'light', phone: s('phone'), email: s('email'), hours: week(b.hours), address: s('address'), ...chatOf(b) };
};

// The Social Links' first phone and email, and the first Map block's place as one line.
export function infoSeed(model) {
  const out = { phone: '', email: '', address: '' };
  for (const l of model?.socialLinks || []) {
    const k = !l.hidden && l.url ? socialKind(String(l.url)) : null;
    if (k?.net === 'phone' && !out.phone) out.phone = k.name;
    if (k?.net === 'email' && !out.email) out.email = k.name;
  }
  const map = [...(model?.sections || []), ...(model?.footer || [])].flatMap((s) => s.blocks || []).find((b) => b.type === 'map');
  if (map) { const p = placeOf(map); out.address = [p.name, ...p.lines].filter(Boolean).join(', '); }
  return out;
}

// Save keeps the open page's bar for the site; a page read back here draws it.
export function keepSiteInfo(model, store = globalThis.localStorage) {
  if (!model?.infoBar || typeof model.infoBar !== 'object') return;
  try { store.setItem(INFO_KEY, JSON.stringify(model.infoBar)); } catch {}
}
export function withSiteInfo(model, store = globalThis.localStorage) {
  if (!model) return model;
  let b = null;
  try { b = JSON.parse(store.getItem(INFO_KEY)); } catch {}
  return b && typeof b === 'object' ? { ...model, infoBar: b } : model;
}

// Whether a day's line ('Mon 9-17', '9:30am-5pm, 18-22') holds the time; Monday is hours[0]. A span past midnight
// ('18-02') holds the next day's early hours too, as the Map card reads it (map-hours.js). Self-contained: the
// published page's script carries it as text.
export function openNow(hours, at = new Date()) {
  const day = (at.getDay() + 6) % 7, m = at.getHours() * 60 + at.getMinutes();
  const t = (h, mm, ap) => ((+h % (ap ? 12 : 24)) + (/p/i.test(ap || '') ? 12 : 0)) * 60 + (+mm || 0);
  // Today's line at m, then yesterday's at m + 1440, where only a span past its midnight reaches. One space run between
  // a time and its am/pm, so a long run of spaces is read once.
  for (const [k, now] of [[day, m], [(day + 6) % 7, m + 1440]]) {
    for (const r of String((hours || [])[k] || '').matchAll(/(\d{1,2})(?:[:.](\d{2}))?\s*(?:(am|pm)\s*)?[-–]\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/gi)) {
      const a = t(r[1], r[2], r[3]), z = t(r[4], r[5], r[6]);
      if (now >= a && now < (z <= a ? z + 1440 : z)) return true;
    }
  }
  return false;
}

const CSS = `.fe-info-bar,.fe-info-sheet{display:none}
@media (max-width:767px){body:has(.fe-info-bar:not(.fe-info-away)){padding-bottom:60px}
.fe-info-bar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:9000;box-shadow:0 -2px 12px rgba(0,0,0,.15);font:500 14px/1.2 sans-serif}
.fe-info-light{background:#fff;color:#111}.fe-info-dark{background:#111;color:#fff}.fe-info-accent{background:var(--accent,#2f5bd3);color:#fff}
.fe-info-btn{flex:1;min-height:56px;display:flex;align-items:center;justify-content:center;border:0;background:none;color:inherit;font:inherit;text-decoration:none;cursor:pointer}
.fe-info-btn+.fe-info-btn{border-left:1px solid currentColor;border-left-color:rgba(128,128,128,.35)}
.fe-info-sheet:not([hidden]){display:block;position:fixed;left:0;right:0;bottom:56px;z-index:9001;padding:16px 20px 20px;background:#fff;color:#111;box-shadow:0 -4px 20px rgba(0,0,0,.2);font:400 15px/1.5 sans-serif}
.fe-info-sheet ul{list-style:none;margin:8px 0 0;padding:0}.fe-info-sheet li{display:flex;justify-content:space-between;padding:4px 0}.fe-info-sheet .fe-info-today{font-weight:700}
.fe-info-close{float:right;border:0;background:none;font:22px/1 sans-serif;cursor:pointer;color:inherit}
${MORE_CSS}
${HIDE_CSS}
body:has(.is-menu-open) .fe-info-ui,html[style*="overflow: hidden"] .fe-info-ui{display:none}}`;

// The bar and its Hours sheet; '' when it is off or nothing is filled. With script, it carries its own (Export HTML).
export function infoBarHtml(bar, script = false) {
  const b = infoOf(bar), hours = b.hours.some(Boolean);
  if (!b.on || !(b.phone || b.whatsapp || b.email || b.address || hours)) return '';
  const tel = b.phone.replace(/[^\d+]/g, '');
  const to = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.address)}`;
  const rows = b.hours.map((h, i) => `<li data-day="${i}"><span>${DAYS[i]}</span><span>${esc(h.replace(new RegExp(`^${DAYS[i]}[a-z]*\\.?\\s*`, 'i'), '') || 'Closed')}</span></li>`).join('');
  return `<div class="fe-info-ui"><style>${CSS}</style><nav class="fe-info-bar fe-info-${b.look}" aria-label="Business information">`
    + fitButtons([tel && `<a class="fe-info-btn" href="tel:${esc(tel)}">Call</a>`, ...chatButtonsHtml(b), // WhatsApp and Text (info-bar-chat.js), past four under More
      b.email && `<a class="fe-info-btn" href="mailto:${esc(b.email)}">Email</a>`,
      b.address && `<a class="fe-info-btn" href="${esc(to)}" target="_blank" rel="noopener noreferrer">Directions</a>`,
      hours && `<button type="button" class="fe-info-btn" data-info-hours aria-expanded="false" aria-controls="fe-info-hours">Hours</button>`].filter(Boolean))
    + '</nav>'
    + (hours ? `<div class="fe-info-sheet" id="fe-info-hours" role="dialog" aria-label="Hours" data-hours="${esc(JSON.stringify(b.hours))}" hidden><button type="button" class="fe-info-close" aria-label="Close">×</button><b class="fe-info-now"></b><ul>${rows}</ul></div>` : '')
    + `</div>${script ? `<script>${INFO_SCRIPT}</script>` : ''}`;
}

// Runs on the page as written (stringified into Export HTML with openNow beside it). A redraw replaces the elements.
export function bindInfoBar(doc) {
  bindInfoChat(doc); // More and Text (info-bar-chat.js)
  bindInfoHide(doc.querySelector('.fe-info-bar'), doc.defaultView); // slides away while scrolling down (info-bar-hide.js)
  const btn = doc.querySelector('[data-info-hours]'), sheet = doc.getElementById('fe-info-hours');
  if (!btn || !sheet) return;
  const show = (on) => {
    if (on) {
      const now = new Date(), hours = JSON.parse(sheet.dataset.hours || '[]'), today = (now.getDay() + 6) % 7;
      sheet.querySelector('.fe-info-now').textContent = openNow(hours, now) ? 'Open now' : 'Closed';
      for (const li of sheet.querySelectorAll('li')) { const t = +li.dataset.day === today; li.classList.toggle('fe-info-today', t); if (t) li.setAttribute('aria-current', 'date'); else li.removeAttribute('aria-current'); }
    }
    sheet.hidden = !on; btn.setAttribute('aria-expanded', String(on));
    (on ? sheet.querySelector('.fe-info-close') : btn).focus();
  };
  btn.addEventListener('click', () => show(sheet.hidden));
  sheet.querySelector('.fe-info-close').addEventListener('click', () => show(false));
  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); show(false); } });
}
export const INFO_SCRIPT = `(() => { const openNow = ${openNow}, bindInfoChat = ${bindInfoChat}, hideOnScroll = ${hideOnScroll}, bindInfoHide = ${bindInfoHide}; (${bindInfoBar})(document); })();`;

// The editor's dialog (page-settings.css). read(): the model's infoBar; seed: infoSeed(model); save(next) when changed.
export function openInfoBar({ read, seed = {}, save, back }) {
  if (document.querySelector('.page-settings')) return;
  const was = read() || {}, now = infoOf({ ...was, phone: was.phone ?? seed.phone, email: was.email ?? seed.email, address: was.address ?? seed.address }), host = document.createElement('div');
  const field = (k, label, v, type = 'text') => `<label class="ps-label">${label}<input type="${type}" class="ps-title" data-k="${k}" value="${esc(v)}" autocomplete="off"></label>`;
  host.className = 'page-settings';
  host.innerHTML = `<div class="ps-shade" data-ps="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="ib-head"><h2 class="ps-head" id="ib-head">Mobile Information Bar</h2>
<label class="ps-switch"><input type="checkbox" data-k="on" role="switch"${now.on ? ' checked' : ''}>On</label>
<label class="ps-label">Look<select data-k="look">${LOOKS.map((l) => `<option value="${l}"${l === now.look ? ' selected' : ''}>${l[0].toUpperCase()}${l.slice(1)}</option>`).join('')}</select></label>
${field('phone', 'Phone', now.phone, 'tel')}${chatFieldsHtml(now)}
${field('email', 'Email', now.email, 'email')}
<label class="ps-label">Hours (a line per day, Monday first)<textarea class="ps-desc" data-k="hours" rows="7">${esc(now.hours.join('\n'))}</textarea></label>
${field('address', 'Address', now.address)}
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-save" data-ps="save">Save</button></div></div>`;
  document.body.append(host);
  const v = (k) => host.querySelector(`[data-k="${k}"]`);
  const close = (keep) => {
    const next = infoOf({ on: v('on').checked, look: v('look').value, phone: v('phone').value, email: v('email').value, hours: v('hours').value.split('\n'), address: v('address').value, ...chatValues(host) });
    if (keep && chatWaits(host)) return; // WhatsApp needs the country code (info-bar-chat.js)
    host.remove(); back?.focus?.();
    if (keep && JSON.stringify(next) !== JSON.stringify(infoOf(was))) save(next);
  };
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-ps]'); if (b) close(b.dataset.ps === 'save'); });
  host.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the dialog's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll('input, textarea, select, button')], at = all.indexOf(document.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  v('on').focus();
}
