// A published Map card's Call and Email (ours; map-place.js): beside Save contact, the first shown phone number and email
// in the site's Social Links (the ones Save contact writes) as a tel: and a mailto: link. Call is named with the number as
// written ('Call +47 12 34 56 78'); its link keeps the digits and a leading +. On a computer the links open the page's
// phone and email card (contact-links.js) as every such link does. With neither the card is as before; not live, the
// links are drawn but out of the Tab order.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The phone and email a card offers, trimmed; a missing one is ''.
export const cardContacts = (contact) => ({ phone: String(contact?.phone ?? '').trim(), email: String(contact?.email ?? '').trim() });

// A tel: link for a number as written: digits and a leading + kept, the rest dropped; '' with no digits.
export function callHref(phone) {
  const s = String(phone ?? '').trim(), digits = s.replace(/\D/g, '');
  return digits ? `tel:${s.startsWith('+') ? '+' : ''}${digits}` : '';
}

export function contactButtonsHtml(contact, live) {
  const { phone, email } = cardContacts(contact), tel = callHref(phone), tab = live ? '' : ' tabindex="-1"';
  return (tel ? `<a class="fe-map-call" href="${esc(tel)}" aria-label="${esc(`Call ${phone}`)}"${tab}>Call</a>` : '')
    + (email ? `<a class="fe-map-email" href="${esc(`mailto:${email}`)}" aria-label="${esc(`Email ${email}`)}"${tab}>Email</a>` : '');
}
