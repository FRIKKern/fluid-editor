// A published Map card's Call and Email (ours; map-place.js): with a phone number or an email in the site's Social Links
// (the ones Save contact writes, contactOf), the card's actions add Call, a tel: link named 'Call <number>' for a screen
// reader, and Email, a mailto: link. On a computer they open the page's phone and email card as other such links do
// (contact-links.js). A card with neither is as before. With live false (the canvas) the links are out of the tab order.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The phone and email the card offers, trimmed; either may be ''.
export const cardContacts = (contact) => ({ phone: String(contact?.phone ?? '').trim(), email: String(contact?.email ?? '').trim() });

// A number as a tel: link: a leading + and the digits, nothing else ('+47 12 34 56 78' is 'tel:+4712345678'); '' for none.
export function callHref(phone) {
  const p = String(phone ?? '').trim(), digits = p.replace(/\D/g, '');
  return digits ? `tel:${p.startsWith('+') ? '+' : ''}${digits}` : '';
}

// The two links for the card's actions row, whichever are filled; '' with neither.
export function contactButtonsHtml(contact, live) {
  const { phone, email } = cardContacts(contact), tab = live ? '' : ' tabindex="-1"', tel = callHref(phone);
  return (tel ? `<a class="fe-map-call" href="${esc(tel)}" aria-label="${esc(`Call ${phone}`)}"${tab}>Call</a>` : '')
    + (email ? `<a class="fe-map-email" href="${esc(`mailto:${email}`)}" aria-label="${esc(`Email ${email}`)}"${tab}>Email</a>` : '');
}
