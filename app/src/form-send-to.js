// A Form's Storage tab: Send to None (nothing is sent, as before), Email or a Form service address (ours: the site
// builder's own form storage is not built, 0005). Email opens the visitor's mail app addressed to the Storage tab's
// email address, with the answers as 'Label: value' lines and the Form Name as the subject; Email with no valid address
// is refused there, and sends nothing. The address goes on the page written as email-guard.js writes a mailto:. A service address, https:// only, gets the answers posted as FormData under
// each field's label; a failed post (network, or an answer that is not 2xx) keeps the answers and says so in the form's
// error line. A hidden trap field and a 2-second minimum fill time drop a bot's send silently, showing the thanks.
// In a frame, as the editor's Preview is, nothing is sent.
import { encodeEmail, restoreEmail } from './email-guard.js';

const HTTPS = 'Use an address starting with https://';
const MAIL = 'Use an email address, like name@example.com';
const EMAIL = /^[^\s@<>"'(),;:\\]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
const SENDING_MS = 600; // as form-fields.js FORM_SENDING_MS
export const SEND_FAILED = 'Your answers could not be sent. Try again.';
const e = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The block -> null (nothing is sent), { mailto: address }, { action } or { error }.
export function sendTargetOf(b) {
  if (b.sendTo === 'email') {
    const m = String(b.sendEmail ?? '').trim();
    return EMAIL.test(m) ? { mailto: m } : { error: MAIL };
  }
  if (b.sendTo !== 'service') return null;
  const a = String(b.sendAddress ?? '').trim();
  let u;
  try { u = new URL(a); } catch { return { error: HTTPS }; }
  return u.protocol === 'https:' && !u.username && !u.password ? { action: u.href } : { error: HTTPS };
}

// These run on the published page too (and restoreEmail, email-guard.js), written into its script as they are here, so each names nothing outside itself.
// fields: [[label, value], ...]. A field with no label goes as 'Field'.
export const formPayload = (fields) => { const d = new FormData(); fields.forEach(function (r) { d.append(r[0] || 'Field', r[1]); }); return d; };
// to: the address the mail goes to.
export const mailtoBody = (name, fields, to) => 'mailto:' + encodeURIComponent(to || '') + '?subject=' + encodeURIComponent(name) + '&body=' + encodeURIComponent(fields.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n'));
// trap: what the hidden field holds; ms: how long since the page opened.
export const looksLikeBot = ({ trap, ms }) => !!trap || ms < 2000;

// Off-screen and out of the Tab order, so only a bot fills it in.
export const trapHtml = () => '<div class="form-gotcha" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><input type="text" name="_gotcha" tabindex="-1" autocomplete="off" value=""></div>';

// On the published <form>: what it sends to.
export function formSendAttrs(b) {
  const t = sendTargetOf(b);
  return !t || t.error ? '' : t.mailto ? ` data-send="email" data-send-to="${encodeEmail(t.mailto)}"` : ` data-send="service" data-send-to="${e(t.action)}"`;
}

// window.__feFormSend(form, done, fail): reads the answers as form-copy.js lists them, sends them, then calls done
// (the thanks or the redirect) or fail (the button back, the answers kept). Defined once, by the first form's script.
const RUN = `window.__feFormSend=window.__feFormSend||(function(){var P=${formPayload},M=${mailtoBody},B=${looksLikeBot},R=${restoreEmail};`
  + "var c=function(s){return (s||'').replace(/\\s+/g,' ').trim()};"
  + "var rows=function(f){return [].filter.call(f.querySelectorAll('.form-item:not(.form-line)'),function(i){return !i.closest('.followup-question-container[hidden], fieldset.followup-fields[disabled]')}).map(function(i){var l=i.querySelector(':scope>label.title,:scope>legend,:scope>.title'),n='';if(l){l=l.cloneNode(true);l.querySelectorAll('.req').forEach(function(r){r.remove()});n=c(l.textContent)}"
  + "var k=[].filter.call(i.querySelectorAll('input:checked'),function(x){return !x.closest('.form-signup')}).map(function(x){return c(x.closest('label')&&x.closest('label').textContent)||x.value});"
  + "var v=k.length?k.join(', '):[].map.call(i.querySelectorAll('input:not([type=checkbox]):not([type=radio]),select,textarea'),function(x){return x.type==='file'?[].map.call(x.files||[],function(y){return y.name}).join(', '):x.tagName==='SELECT'?(x.classList.contains('is-empty')&&!x.selectedIndex?'':c(x.selectedOptions[0]&&x.selectedOptions[0].textContent)):x.value.trim()}).filter(Boolean).join(' ');"
  + "return [n,v]}).filter(function(r){return r[0]||r[1]})};"
  + `return function(f,done,fail){var w=function(){setTimeout(done,${SENDING_MS})},g=f.querySelector('[name=_gotcha]'),e=f.querySelector('.form-send-error');if(e)e.hidden=true;`
  + "if((top!==self&&self.__feTop!==true)||B({trap:g?g.value:'',ms:performance.now()}))return w();var r=rows(f);"
  + "if(f.dataset.send==='email'){location.href=M(f.dataset.name||'',r,R(f.dataset.sendTo));return w()}"
  + `var t=Date.now();fetch(f.dataset.sendTo,{method:'POST',body:P(r),headers:{Accept:'application/json'}}).then(function(a){if(!a.ok)throw a;setTimeout(done,Math.max(0,${SENDING_MS}-(Date.now()-t)))})`
  + `.catch(function(){fail();if(e){e.textContent=${JSON.stringify(SEND_FAILED)};e.hidden=false}})}})();`;

// The trap, the error line and the script, inside the form before its button. Nothing when the form sends nowhere.
export function formSendHtml(b) {
  return formSendAttrs(b) ? `${trapHtml()}<p class="form-error form-send-error" role="alert" hidden></p><script>${RUN}</script>` : '';
}

// The Storage tab's rows, with the refusal under the address.
export function formStorageHtml(c) {
  const to = c.sendTo === 'email' || c.sendTo === 'service' ? c.sendTo : '';
  const err = to ? sendTargetOf(c)?.error : '';
  const box = (k, l, ph) => `<div class="bp-nl-f bp-nl-list"><label class="bp-nl-cap" for="bp-form-${k}">${l}</label><input id="bp-form-${k}" class="bp-nl-in" type="text" aria-label="${l}" placeholder="${ph}" data-content="${k}" value="${e(c[k] || '')}" autocomplete="off" spellcheck="false"${err ? ' aria-invalid="true" aria-describedby="bp-form-send-err"' : ''}>`
    + `${err ? `<p class="bp-note" id="bp-form-send-err">${err}</p>` : ''}</div>`;
  const opt = (v, l) => `<option value="${v}"${v === to ? ' selected' : ''}>${l}</option>`;
  return `<div class="bp-nl-f"><label class="bp-nl-cap" for="bp-form-sendTo">Send to</label><select id="bp-form-sendTo" class="bp-nl-in" aria-label="Send to" data-content="sendTo">${opt('', 'None')}${opt('email', 'Email')}${opt('service', 'Form service address')}</select></div>`
    + (to === 'service' ? box('sendAddress', 'Form service address', 'https://') : to === 'email' ? box('sendEmail', 'Email address', 'name@example.com') : '');
}
