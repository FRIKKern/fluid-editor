// A published Map card's Call and Email (ours, as map cards on business sites offer): beside Save contact, the same phone
// and email it writes (map-place.js contactOf, the first shown in the site's Social Links). Call is a tel: link named for
// screen readers by the number ('Call +47 12 34 56 78'), Email a mailto: link named by the address. On a computer
// contact-links.js gives them its card, as any tel: or mailto: link of the page. Neither set: nothing drawn. Not live
// (the canvas), the links are inert: out of the tab order and their press does nothing.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The phone and email of a contact, trimmed; a missing one is ''.
export const cardContacts = (contact) => ({ phone: String(contact?.phone ?? '').trim(), email: String(contact?.email ?? '').trim() });

// The number as a tel: address: digits and a leading +, nothing else; '' with no digit.
export function callHref(phone) {
  const s = String(phone ?? '').trim(), digits = s.replace(/\D/g, '');
  return digits ? `tel:${s.startsWith('+') ? '+' : ''}${digits}` : '';
}

// The two links, or '' when the contact has neither.
export function contactButtonsHtml(contact, live) {
  const { phone, email } = cardContacts(contact), tel = callHref(phone);
  const off = live ? '' : ' tabindex="-1" aria-disabled="true" onclick="return false"';
  return (tel ? `<a class="fe-map-call" href="${esc(tel)}" aria-label="${esc(`Call ${phone}`)}"${off}>Call</a>` : '')
    + (email ? `<a class="fe-map-email" href="mailto:${esc(email)}" aria-label="${esc(`Email ${email}`)}"${off}>Email</a>` : '');
}
