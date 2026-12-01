// A Form's Storage tab: Send to None (nothing is sent, as before), Email or Form service address (ours: the site
// builder's own form storage is not built, 0005). Email opens the visitor's mail app with the answers as 'Label: value'
// lines and the Form Name as subject, to the address given, if any. A service address (https:// only, such as a hosted
// form endpoint) gets the answers posted as FormData, each under its field's label; a failed post (network, or an
// answer that is not 2xx) says so in the form's error line and keeps the answers. A hidden trap field and a 2 s
// minimum fill time drop a bot's send without a word: it sees the thanks. In a frame, as the editor's Preview is,
// nothing is sent. The setting rides in the form's own script, so Export HTML keeps it.
const HTTPS = 'Use an address starting with https://';
const MAIL = 'Use an email address like name@example.com';
export const SEND_FAILED = 'Your answers could not be sent. Try again.';
const e = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SEND_TO = [['', 'None'], ['email', 'Email'], ['service', 'Form service address']];

// The block -> null (nothing is sent), { error }, { service: href } or { email: to } (to may be '').
export function sendTargetOf(b) {
  const a = String(b?.sendAddress ?? '').trim();
  if (b?.sendTo === 'email') return !a ? { email: '' } : /^[^\s@?&#/:]+@[^\s@?&#/:]+\.[^\s@?&#/:]+$/.test(a) ? { email: a } : { error: MAIL };
  if (b?.sendTo !== 'service' || !a) return null;
  let u;
  try { u = new URL(a); } catch { return { error: HTTPS }; }
  return u.protocol === 'https:' ? { service: u.href } : { error: HTTPS };
}
// A string in the script, its & written so the attribute it rides in reads it as is.
const js = (v) => JSON.stringify(v).replace(/&/g, '\\u0026').replace(/@/g, '\\u0040');
const sendable = (b) => { const t = sendTargetOf(b); return t && !t.error ? t : null; };

// These four run on the published page too, written into the form's script as they are here: no names from outside.
// The answers, [label, value] pairs, as FormData under each label.
export function formPayload(pairs) { var d = new FormData(); pairs.forEach(function (p) { d.append(p[0], p[1]); }); return d; }
// The mail: the Form Name as subject, one 'Label: value' line for each answer.
export function mailtoBody(subject, pairs, to) { return 'mailto:' + (to || '') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(pairs.map(function (p) { return p[0] + ': ' + p[1]; }).join('\n')); }
// A filled trap, or a send sooner than a person fills a form.
export function looksLikeBot(o) { return !!o.trap || o.ms < 2000; }
// The published form's answers: each field's label (its (required) mark left out) and what was typed or picked, a
// field of several parts as one comma list. A File Upload's file is not sent; a field with no control is no answer.
export function formPairs(f) {
  var out = [];
  [].forEach.call(f.querySelectorAll('.form-item'), function (i) {
    var cs = [].filter.call(i.querySelectorAll('input,select,textarea'), function (c) { return c.type !== 'file' && c.closest('.form-item') === i; });
    if (!cs.length) return;
    var t = i.querySelector(':scope > label.title, :scope > legend, :scope > .title'), k = t ? t.cloneNode(true) : null;
    if (k) k.querySelectorAll('.req').forEach(function (r) { r.remove(); });
    var v = cs.filter(function (c) { return (c.type !== 'checkbox' && c.type !== 'radio') || c.checked; }).map(function (c) { return c.type === 'checkbox' || c.type === 'radio' ? (c.closest('label') || c).textContent.trim() : c.value.trim(); }).filter(Boolean);
    out.push([(k ? k.textContent.trim() : '') || cs[0].getAttribute('aria-label') || 'Field', v.join(', ')]);
  });
  return out;
}

// The trap: off-screen, out of the Tab order, never filled in by a browser; a person never sees it.
export const trapHtml = () => '<div class="form-gotcha" aria-hidden="true" style="position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden"><label>Leave this empty<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" value=""></label></div>';
export const formTrapHtml = (b) => (sendable(b) ? trapHtml() : '');

// In the form's submit script, in place of its wait: done is the script's end (the message, or the redirect), ms the
// sending moment. A send that fails puts the button back and writes the error line over the button.
export function formSendJs(b, done, ms) {
  const t = sendable(b), wait = `setTimeout(${done},${ms})`;
  if (!t) return wait;
  const z = "var z=f.querySelector('[name=_gotcha]'),o=f.querySelector('.form-send-error');if(o)o.remove();";
  const bot = `top!==self||(${looksLikeBot})({trap:z?z.value:'',ms:performance.now()})`;
  if (t.email != null) return `${z}if(!(${bot}))location.href=(${mailtoBody})(f.dataset.name||'',(${formPairs})(f),${js(t.email)});${wait}`;
  const fail = `s.classList.remove('is-sending');delete s.dataset.sending;s.textContent=x;var r=document.createElement('p');r.className='form-error form-send-error';r.setAttribute('role','alert');r.textContent=${js(SEND_FAILED)};f.querySelector('.form-button-wrapper').before(r)`;
  return `${z}if(${bot}){${wait}}else{var t0=Date.now();fetch(${js(t.service)},{method:'POST',body:(${formPayload})((${formPairs})(f)),headers:{Accept:'application/json'}}).then(function(a){if(!a.ok)throw a;setTimeout(${done},Math.max(0,${ms}-(Date.now()-t0)))}).catch(function(){${fail}})}`;
}

// The Storage tab: Send to, and the address under it, with the refusal under that.
export function formStorageHtml(c) {
  const to = c.sendTo || '', v = c.sendAddress || '', err = sendTargetOf(c)?.error;
  const label = to === 'email' ? 'Email address' : 'Form service address';
  const pick = `<label class="bp-form-f"><span>Send to</span><select aria-label="Send to" data-content="sendTo">${SEND_TO.map(([k, n]) => `<option value="${k}"${k === to ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const field = !to ? '' : `<label class="bp-form-f"><span>${label}</span><input type="text" aria-label="${label}" placeholder="${to === 'email' ? 'name@example.com' : 'https://'}" data-content="sendAddress" value="${e(v)}" autocomplete="off" spellcheck="false"${err ? ' aria-invalid="true" aria-describedby="bp-form-send-err"' : ''}></label>`
    + (err ? `<p class="bp-note" id="bp-form-send-err">${err}</p>` : '');
  return pick + field;
}
