// A published Map card's Call and Email (ours, as map cards on business sites offer): the first shown phone and email in
// the site's Social Links, the same ones Save contact writes (contactOf, map-place.js). Call is a tel: link named
// 'Call <number>', Email a mailto: link named 'Email <address>'; both open in place, as the page's other phone and email
// links do (IN_PLACE, social-networks.js). A card with neither gets nothing. Not live, the links take no focus.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The number as a tel: address: digits, and a leading plus; '' when it holds no digit.
export const callHref = (phone) => {
  const s = String(phone ?? '').trim(), d = s.replace(/\D/g, '');
  return d ? `tel:${s.startsWith('+') ? '+' : ''}${d}` : '';
};

// The buttons the card shows, in order: [kind, href, label, accessible name].
export function cardContacts(contact) {
  const phone = String(contact?.phone ?? '').trim(), email = String(contact?.email ?? '').trim(), out = [];
  if (callHref(phone)) out.push(['call', callHref(phone), 'Call', `Call ${phone}`]);
  if (email) out.push(['email', `mailto:${email}`, 'Email', `Email ${email}`]);
  return out;
}

export const contactButtonsHtml = (contact, live) => cardContacts(contact)
  .map(([k, href, label, name]) => `<a class="fe-map-${k}" href="${esc(href)}" aria-label="${esc(name)}"${live ? '' : ' tabindex="-1"'}>${label}</a>`).join('');
