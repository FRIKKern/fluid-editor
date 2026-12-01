// A Form's Send to (ours: the site builder's own form storage is not built, 0005). None, as before, sends nothing.
// Email opens the visitor's mail app with the answers as 'Label: value' lines and the Form Name as subject.
// A form service address (https:// only, as a Newsletter's list address, newsletter-send-to.js) gets the answers
// posted as FormData, each under its field's label; then the Post-Submit message or redirect follows as before, and a
// failed post shows a line over the button and keeps the answers. A hidden trap field and a 2 s minimum fill time
// drop a bot's send silently: it sees the thanks. The answers are read as the kept copy reads them (form-copy.js).
// In a frame, as the editor's Preview is, nothing is sent.
import { listTarget } from './newsletter-send-to.js';

const e = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MAIL = /^[^\s@<>?&]+@[^\s@<>?&]+\.[^\s@<>?&]+$/;
export const SEND_TO = [['', 'None'], ['email', 'Email'], ['service', 'Form service address']];
export const SEND_FAILED = 'Your answers could not be sent. Try again.';

// The block -> null (nothing sent), { error }, { kind: 'email', to } or { kind: 'service', action }.
export function sendTargetOf(b) {
  const a = String(b.sendAddress ?? '').trim();
  if (b.sendTo === 'email') return !a || MAIL.test(a) ? { kind: 'email', to: a } : { error: 'Use an email address, like name@example.com' };
  if (b.sendTo !== 'service') return null;
  const t = listTarget(a);
  return t?.error ? { error: t.error } : t && { kind: 'service', action: t.action };
}
const sendable = (b) => { const t = sendTargetOf(b); return t && !t.error ? t : null; };

// These three run on the published page as written here (formSendJs), so they name nothing outside themselves.
export const formPayload = (rows) => { const d = new FormData(); rows.forEach((r) => d.append(r[0], r[1])); return d; };
export const mailtoBody = (subject, rows, to = '') => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(rows.map((r) => `${r[0]}: ${r[1]}`).join('\n'))}`;
// ms: since the page opened. A person takes longer than 2 s to fill a form in.
export const looksLikeBot = ({ trap, ms }) => !!trap || ms < 2000;

// Off-screen, out of the Tab order and the screen reader's reading, never filled in by the browser.
export const trapHtml = () => '<div class="form-trap" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></div>';
// After the fields, before the button: the trap, and for an address the line a failed post fills.
export function formSendHtml(b) {
  const t = sendable(b);
  return t ? `${t.kind === 'service' ? '<p class="form-error form-send-error" role="alert" hidden></p>' : ''}${trapHtml()}` : '';
}

// In formSubmitJs, after the sending look starts: R() ends that look, D() ends the send as before. A post ends with
// D() itself; a mail or a bot goes on to the usual timer. Written for the onsubmit attribute: its < > & are entities, so
// nothing that splits the page's tags (email-guard.js) cuts it.
const attrJs = (js) => js.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function formSendJs(b) {
  const t = sendable(b);
  if (!t) return '';
  const rows = 'var P=window.__feFormRows?window.__feFormRows(f):[];';
  const send = t.kind === 'email'
    ? `location.href=(${mailtoBody})(f.dataset.name||'Form',P,${JSON.stringify(t.to)})`
    : `var E=f.querySelector('.form-send-error');if(E)E.hidden=true;fetch(${JSON.stringify(t.action)},{method:'POST',body:(${formPayload})(P),headers:{Accept:'application/json'}}).then(function(r){if(!r.ok)throw r}).then(D,function(){R();if(E){E.textContent=${JSON.stringify(SEND_FAILED)};E.hidden=false}});return false`;
  return attrJs(`if(top===self&&!(${looksLikeBot})({trap:(f.querySelector('[name=_gotcha]')||{}).value,ms:performance.now()})){${rows}${send}}`);
}

// The Content tab's rows, after the storage rows: Send to, and the address it needs with the refusal under it.
export function sendRowsHtml(c) {
  const to = SEND_TO.some(([v]) => v === c.sendTo) ? c.sendTo : '';
  const menu = `<label class="bp-form-f"><span>Send to</span><select aria-label="Send to" data-content="sendTo">${SEND_TO.map(([v, l]) => `<option value="${v}"${v === to ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  if (!to) return menu;
  const label = to === 'email' ? 'Email address' : 'Form service address', err = sendTargetOf(c)?.error;
  return `${menu}<label class="bp-form-f"><span>${label}</span><input type="text" aria-label="${label}" placeholder="${to === 'email' ? 'name@example.com' : 'https://'}" data-content="sendAddress" value="${e(c.sendAddress || '')}" autocomplete="off" spellcheck="false"${err ? ' aria-invalid="true" aria-describedby="bp-form-send-err"' : ''}></label>`
    + (err ? `<p class="bp-note" id="bp-form-send-err">${err}</p>` : '');
}
