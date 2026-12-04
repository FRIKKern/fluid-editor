// Call and Email on a published Map's card (ours, as map cards on business sites offer): with the site's Social Links
// holding a phone number or an email (the ones Save contact writes, contactOf in map-place.js), the card's actions add a
// Call link (tel:, named 'Call <the number as written>' for screen readers) and an Email link (mailto:). They are plain
// links, so on a computer the page's phone and email link card takes them as it takes any such link (contact-links.js).
// A card with neither gets nothing. Drawn inert (out of the tab order, aria-disabled) when not live.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The phone and email a card offers, trimmed; '' for one the site lacks.
export const cardContacts = (c) => ({ phone: String(c?.phone ?? '').trim(), email: String(c?.email ?? '').trim() });

// The number as a tel: link, its digits only and a leading plus kept ('+47 12 34 56 78' → 'tel:+4712345678'); no digit, ''.
export function callHref(phone) {
  const p = String(phone ?? '').trim(), digits = p.replace(/\D/g, '');
  return digits ? `tel:${p.startsWith('+') ? '+' : ''}${digits}` : '';
}

// The card's Call and Email links, '' with neither.
export function contactButtonsHtml(contact, live) {
  const { phone, email } = cardContacts(contact), tel = callHref(phone);
  const off = live ? '' : ' tabindex="-1" aria-disabled="true"';
  const call = tel ? `<a class="fe-map-call" href="${esc(tel)}" aria-label="${esc(`Call ${phone}`)}"${off}>Call</a>` : '';
  const mail = email ? `<a class="fe-map-mail" href="${esc(`mailto:${encodeURIComponent(email).replace(/%40/g, '@')}`)}" aria-label="${esc(`Email ${email}`)}"${off}>Email</a>` : '';
  return call + mail;
}
