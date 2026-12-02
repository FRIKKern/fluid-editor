// The Mobile Information Bar's chat buttons (ours): WhatsApp opens wa.me with the number's digits and an optional
// Prefilled Message as ?text=; Text opens sms: with the Phone number, the message as ?body= (or &body= on Apple systems,
// which the published page's script swaps in). The bar keeps one row: past four buttons, the last ones go under More,
// a small list that the keyboard reaches and Escape closes. The dialog's rows sit under Phone (info-bar.js).
import { phoneDigits } from './link-kinds.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const enc = (m) => encodeURIComponent(String(m ?? '').trim());

// wa.me wants the country code: a number without a leading + gives null.
export function waHref(number, message = '') {
  const n = phoneDigits(number ?? '');
  if (!n.startsWith('+') || n.length < 2) return null;
  return `https://wa.me/${n.slice(1)}${enc(message) ? `?text=${enc(message)}` : ''}`;
}
export function smsHref(number, message = '', apple = false) {
  const n = phoneDigits(number ?? '');
  if (!n.replace('+', '')) return null;
  return `sms:${n}${enc(message) ? `${apple ? '&' : '?'}body=${enc(message)}` : ''}`;
}

// The bar's own fields: whatsapp is 'same' (the Phone number), a number or ''; sms uses the Phone number.
export const chatOf = (b = {}) => ({ whatsapp: b.whatsapp === 'same' ? 'same' : String(b.whatsapp ?? '').trim(), sms: !!b.sms, message: String(b.message ?? '').trim() });
const waNumber = (b) => (b.whatsapp === 'same' ? b.phone : b.whatsapp);

// The WhatsApp and Text links, in bar order after Call.
export function chatButtonsHtml(bar) {
  const b = { phone: String(bar?.phone ?? '').trim(), ...chatOf(bar) }, wa = b.whatsapp ? waHref(waNumber(b), b.message) : null, sms = b.sms ? smsHref(b.phone, b.message) : null;
  return [wa && `<a class="fe-info-btn" href="${esc(wa)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`, sms && `<a class="fe-info-btn" href="${esc(sms)}">Text</a>`].filter(Boolean);
}

// Up to four buttons in the row; past that, three and a More button opening the rest as a list.
export function fitButtons(btns) {
  if (btns.length <= 4) return btns.join('');
  return btns.slice(0, 3).join('') + `<div class="fe-info-more"><button type="button" class="fe-info-btn" data-info-more aria-expanded="false" aria-controls="fe-info-more-list">More</button>`
    + `<div class="fe-info-list" id="fe-info-more-list" hidden>${btns.slice(3).join('')}</div></div>`;
}
export const MORE_CSS = `.fe-info-more{flex:1;display:flex;position:relative;border-left:1px solid rgba(128,128,128,.35)}
.fe-info-list:not([hidden]){display:flex;flex-direction:column;position:absolute;right:0;bottom:100%;min-width:180px;background:#fff;color:#111;box-shadow:0 -4px 20px rgba(0,0,0,.2)}
.fe-info-list .fe-info-btn{justify-content:flex-start;padding:0 20px;min-height:48px;border-left:0}
.fe-info-list .fe-info-btn+.fe-info-btn{border-top:1px solid rgba(128,128,128,.35)}`;

// Runs on the page as written (stringified into Export HTML): More opens and closes its list, Escape closes it back to
// More, choosing a row closes it; Apple systems take the message as &body=.
export function bindInfoChat(doc) {
  if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) for (const a of doc.querySelectorAll('.fe-info-ui a[href^="sms:"]')) a.setAttribute('href', a.getAttribute('href').replace('?body=', '&body='));
  const more = doc.querySelector('[data-info-more]'), list = doc.getElementById('fe-info-more-list');
  if (!more || !list) return;
  const show = (on, back) => { list.hidden = !on; more.setAttribute('aria-expanded', String(on)); if (on) list.querySelector('a, button')?.focus(); else if (back) more.focus(); };
  more.addEventListener('click', () => show(list.hidden));
  list.addEventListener('click', (e) => { if (e.target.closest('.fe-info-btn')) show(false); });
  more.parentElement.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); show(false, true); } });
  doc.addEventListener('click', (e) => { if (!list.hidden && !more.parentElement.contains(e.target)) show(false); });
}

// The dialog's rows under Phone, what they read back, and whether Save waits: WhatsApp needs the country code.
export const chatFieldsHtml = (now) => `<label class="ps-label">WhatsApp<input type="tel" class="ps-title" data-k="whatsapp" value="${esc(now.whatsapp === 'same' ? '' : now.whatsapp)}" placeholder="+47 123 45 678" autocomplete="off" aria-describedby="ib-wa-note"></label>
<label class="ps-switch"><input type="checkbox" data-k="waSame"${now.whatsapp === 'same' ? ' checked' : ''}>WhatsApp: Same as Phone</label>
<p class="ps-note" id="ib-wa-note" hidden>Add the country code, starting with +</p>
<label class="ps-switch"><input type="checkbox" data-k="sms" role="switch"${now.sms ? ' checked' : ''}>Text Message (uses the Phone number)</label>
<label class="ps-label">Prefilled Message<input type="text" class="ps-title" data-k="message" value="${esc(now.message)}" placeholder="Hi, I found you on your website" autocomplete="off"></label>`;
export const chatValues = (host) => {
  const v = (k) => host.querySelector(`[data-k="${k}"]`);
  return { whatsapp: v('waSame').checked ? 'same' : v('whatsapp').value, sms: v('sms').checked, message: v('message').value };
};
export function chatWaits(host) {
  const c = chatOf(chatValues(host)), phone = host.querySelector('[data-k="phone"]').value;
  const bad = !!c.whatsapp && !waHref(waNumber({ ...c, phone }));
  host.querySelector('#ib-wa-note').hidden = !bad;
  if (bad) host.querySelector(c.whatsapp === 'same' ? '[data-k="phone"]' : '[data-k="whatsapp"]').focus();
  return bad;
}
