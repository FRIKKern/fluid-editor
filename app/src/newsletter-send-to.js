// A Newsletter's Storage can name a mailing-list service's form address (ours: the site builder's own storage is not
// built, 0005). The address is pasted from the service's embedded form. The published Sign Up posts the email, and the
// names when shown, under the names that service reads, into a hidden frame, so the visitor stays on the page; the
// Post-Submit message or redirect follows as before. A form post keeps the address's query, so a list-manage.com
// address's u and id, and any other list field in it, go along. Empty: nothing is sent, as before.
// In a frame, as the editor's Preview is, nothing is sent (newsletter-post.js).
const HTTPS = 'Use an address starting with https://';
const e = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// The field names each service's own embedded form uses, and the hidden fields it adds.
const SERVICES = [
  [/(^|\.)list-manage\.com$/, { email: 'EMAIL', first: 'FNAME', last: 'LNAME' }],
  [/(^|\.)buttondown\.(com|email)$/, { email: 'email', first: 'first_name', last: 'last_name' }, { embed: '1' }],
  [/(^|\.)(convertkit|kit)\.com$/, { email: 'email_address', first: 'fields[first_name]', last: 'fields[last_name]' }],
  [/(^|\.)mailerlite\.com$/, { email: 'fields[email]', first: 'fields[name]', last: 'fields[last_name]' }, { 'ml-submit': '1', anticsrf: 'true' }],
];
const PLAIN = { email: 'email', first: 'first_name', last: 'last_name' };

// The address as typed -> null (none), { error }, or { action, names, extra? }.
export function listTarget(address) {
  const a = String(address ?? '').trim();
  if (!a) return null;
  let u;
  try { u = new URL(a); } catch { return { error: HTTPS }; }
  if (u.protocol !== 'https:') return { error: HTTPS };
  const [, names = PLAIN, extra] = SERVICES.find(([host]) => host.test(u.hostname)) || [];
  return { action: u.href, names: { ...names }, ...(extra && { extra: { ...extra } }) };
}

const sendable = (b) => { const t = listTarget(b.nlListUrl); return t && !t.error ? t : null; };
const frameName = (b) => `fe-nl-${b.id}`;
// On the published <form>: where it posts, into its hidden frame.
export const listFormAttrs = (b) => { const t = sendable(b); return t ? ` action="${e(t.action)}" method="post" target="${e(frameName(b))}"` : ''; };
// The field names the inputs take, { email, first, last }, or none.
export const listNames = (b) => sendable(b)?.names || {};
// The hidden frame and the service's hidden fields, at the end of the form, so the first input stays the email or name.
export function listHiddenHtml(b) {
  const t = sendable(b);
  if (!t) return '';
  return Object.entries(t.extra || {}).map(([k, v]) => `<input type="hidden" name="${e(k)}" value="${e(v)}">`).join('')
    + `<iframe name="${e(frameName(b))}" title="Sign-up" hidden tabindex="-1"></iframe>`;
}
// In the submit script: send now, before the button's sending moment; the page itself does not move.
export const listSendJs = (b) => (sendable(b) ? 'if((top===self||self.__feTop===true))f.submit();' : '');

// The Storage tab's field, with the refusal under it.
export function listFieldHtml(v = '') {
  const err = listTarget(v)?.error;
  return `<div class="bp-nl-f bp-nl-list"><label class="bp-nl-cap" for="bp-nl-nlListUrl">Mailing list form address</label><input id="bp-nl-nlListUrl" class="bp-nl-in" type="text" aria-label="Mailing list form address" placeholder="https://" data-content="nlListUrl" value="${e(v)}" autocomplete="off" spellcheck="false"${err ? ' aria-invalid="true" aria-describedby="bp-nl-list-err"' : ''}>`
    + `${err ? `<p class="bp-note" id="bp-nl-list-err">${err}</p>` : ''}</div>`;
}
