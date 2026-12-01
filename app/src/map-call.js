// A published Map's card offers Call and Email (ours, as map cards on business sites offer; not read on the oracle): the
// phone and email Save contact writes (map-place.js's contactOf, from the site's Social Links) become a tel: and a mailto:
// link beside Save contact. Call is named with the number for screen readers ('Call +47 12 34 56 78'). A card with
// neither draws nothing more. Off the published page (live false) the links are out of the tab order.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The phone and email to offer, each trimmed; one left empty is left out.
export function cardContacts(contact) {
  const c = contact || {}, out = {};
  const phone = String(c.phone ?? '').trim(), email = String(c.email ?? '').trim();
  if (phone && /\d/.test(phone)) out.phone = phone;
  if (email && email.includes('@')) out.email = email;
  return out;
}

// The tel: address of a number as written: the digits, and a leading + kept ('+47 12 34 56 78' → 'tel:+4712345678').
export function callHref(phone) {
  const s = String(phone ?? '').trim(), digits = s.replace(/\D/g, '');
  return digits ? `tel:${s.startsWith('+') ? '+' : ''}${digits}` : '';
}

export function contactButtonsHtml(contact, live) {
  const { phone, email } = cardContacts(contact), off = live ? '' : ' tabindex="-1" aria-disabled="true"';
  const call = phone && callHref(phone) ? `<a class="fe-map-call" href="${esc(callHref(phone))}" aria-label="${esc(`Call ${phone}`)}"${off}>Call</a>` : '';
  const mail = email ? `<a class="fe-map-email" href="${esc(`mailto:${email}`)}"${off}>Email</a>` : '';
  return call + mail;
}
