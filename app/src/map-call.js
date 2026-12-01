// Call and Email on a published Map's card (ours, as map cards on business sites offer): beside Copy address, Get
// directions and Save contact, the phone number and email the site's Social Links hold (map-place.js contactOf, the same
// ones Save contact writes). Call is a tel: link named for screen readers by the number ('Call +47 12 34 56 78'), Email a
// mailto: link; both open in place, as the page's other phone and email links do. A card with neither draws none.
// live false (a canvas): the links are drawn inert, out of the tab order.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The card's phone and email, trimmed; a missing one is ''.
export const cardContacts = (c) => ({ phone: String(c?.phone ?? '').trim(), email: String(c?.email ?? '').trim() });

// A number as a tel: href: digits and a leading +, the spaces and dashes gone ('+47 12 34 56 78' → 'tel:+4712345678').
// No digit: no link.
export function callHref(phone) {
  const n = String(phone ?? '').replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  return /\d/.test(n) ? `tel:${n}` : '';
}

// The Call and Email links for the card's row of actions, or '' with neither.
export function contactButtonsHtml(contact, live) {
  const { phone, email } = cardContacts(contact), tel = callHref(phone);
  const off = live ? '' : ' tabindex="-1" aria-disabled="true"';
  const to = encodeURIComponent(email).replace(/%40/g, '@');
  return [
    tel && `<a class="fe-map-call" href="${esc(tel)}" aria-label="${esc(`Call ${phone}`)}"${off}>Call</a>`,
    email && `<a class="fe-map-email" href="mailto:${esc(to)}" aria-label="${esc(`Email ${email}`)}"${off}>Email</a>`,
  ].filter(Boolean).join('');
}
