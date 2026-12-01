// A Form's storage rows, at the end of its Content tab: Send to None (nothing is sent, as before), Email or a Form service address (ours: the site
// builder's own storage is not built, 0005). Email opens the visitor's mail app with the answers as 'Label: value'
// lines under the Form Name. An https:// address gets the answers posted as FormData, each field's label its name;
// the Post-Submit message or redirect follows as before, and a failed post (no network, a non-2xx answer) writes a
// line over the button and keeps the answers. A hidden trap field and a 2-second minimum since the page opened drop a
// bot's send silently: it sees the thanks. In a frame, as the editor's Preview is, nothing is sent.
const HTTPS = 'Use an address starting with https://';
const FAILED = 'Your answers could not be sent. Try again.';
const e = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const SEND_TOS = [['none', 'None'], ['email', 'Email'], ['service', 'Form service address']];

// The block -> null (none), { email: true }, { error } or { action }.
export function sendTargetOf(b) {
  if (b?.sendTo === 'email') return { email: true };
  if (b?.sendTo !== 'service') return null;
  const a = String(b.sendAddress ?? '').trim();
  if (!a) return null;
  let u;
  try { u = new URL(a); } catch { return { error: HTTPS }; }
  return u.protocol === 'https:' ? { action: u.href } : { error: HTTPS };
}
const sendable = (b) => { const t = sendTargetOf(b); return t && !t.error ? t : null; };

// The answers [[label, value]] as the post's body.
export const formPayload = (rows) => { const d = new FormData(); for (const [l, v] of rows) d.append(l || 'Field', v); return d; };
// The mail: the Form Name as subject, one 'Label: value' line per answer.
export const mailtoBody = (subject, rows) => `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(rows.map(([l, v]) => `${l}: ${v}`).join('\n'))}`;
// A filled trap, or a send sooner than 2 seconds, is a bot.
export const looksLikeBot = ({ trap, ms }) => !!trap || ms < 2000;
// Off-screen, out of the Tab order and never filled in by the browser: only a bot types here.
export const trapHtml = () => '<div class="form-trap" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><label>Leave this empty <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label></div>';

// On the published <form>: where it sends, and its trap.
export function formSendAttrs(b) {
  const t = sendable(b);
  return !t ? '' : t.email ? ' data-send-to="email"' : ` data-send-to="service" data-send="${e(t.action)}"`;
}
export const formTrapHtml = (b) => (sendable(b) ? trapHtml() : '');
// In the submit script (formSubmitJs), once the button's sending moment is over: sent() shows the thanks, end() the button again.
export const formSendJs = (b) => (sendable(b) ? 'window.__feSend?window.__feSend(f,sent,end):sent()' : 'sent()');

// The published page's side (page.html, exportPage, with FORM_POPUP_LINK_SCRIPT). The rows are the 'Keep a copy' ones (form-copy.js).
export function bindFormSend(d, payload, mailto, isBot, failed) {
  const w = d.defaultView;
  if (w.__feSend) return;
  w.__feSend = (f, sent, end) => {
    f.querySelector(':scope > .form-send-error')?.remove();
    const trap = f.querySelector('input[name="_gotcha"]');
    if (w.top !== w || isBot({ trap: trap?.value || '', ms: w.performance.now() })) { sent(); return; }
    const rows = w.__feAnswers ? w.__feAnswers(f) : [];
    if (f.dataset.sendTo === 'email') { w.location.href = mailto((f.dataset.name || '').trim(), rows); sent(); return; }
    const fail = () => {
      end();
      const p = d.createElement('p');
      p.className = 'form-error form-send-error';
      p.setAttribute('role', 'alert');
      p.textContent = failed;
      const at = f.querySelector(':scope > .form-button-wrapper');
      if (at) at.before(p); else f.append(p);
    };
    w.fetch(f.dataset.send, { method: 'POST', body: payload(rows), headers: { Accept: 'application/json' } }).then((r) => (r.ok ? sent() : fail()), fail);
  };
}
export const FORM_SEND_SCRIPT = `(${bindFormSend})(document,${formPayload},${mailtoBody},${looksLikeBot},${JSON.stringify(FAILED)});`;

// The rows: Send to, and with a service its address, the refusal under it.
export function formStorageHtml(c) {
  const to = c.sendTo || 'none', err = to === 'service' ? sendTargetOf(c)?.error : '';
  const pick = `<label class="bp-field bp-code-mode bp-form-send"><span class="bp-flabel">Send to</span><select aria-label="Send to" data-form-send="sendTo">${SEND_TOS.map(([v, l]) => `<option value="${v}"${v === to ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  const address = to !== 'service' ? '' : `<div class="bp-field"><label class="bp-flabel" for="bp-form-send-address">Form service address</label><input id="bp-form-send-address" class="bp-text" type="text" placeholder="https://" aria-label="Form service address" data-form-send="sendAddress" value="${e(c.sendAddress || '')}" autocomplete="off" spellcheck="false"${err ? ' aria-invalid="true" aria-describedby="bp-form-send-err"' : ''}>${err ? `<p class="bp-note" id="bp-form-send-err">${err}</p>` : ''}</div>`;
  const note = to === 'email' ? '<p class="bp-note">Sending opens the visitor\'s mail app with the answers.</p>' : '';
  return pick + address + note;
}
