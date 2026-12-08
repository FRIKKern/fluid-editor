// A Promotional Pop-up's discount code (ours; promo-popup.js). The dialog's Code field takes letters, digits, - and _, up to
// 32, kept in capitals. The published pop-up shows it in a dashed box, monospaced, with a Copy code button: a press puts it
// on the clipboard, the button reads Copied for two seconds and a polite status says 'Code copied'; where the clipboard is
// refused the code is selected, the button reads Selected and the status says to press Ctrl+C (Cmd+C on a Mac), for two
// seconds too. With Email sign-up and 'Show code after sign-up' on, the code shows only in the thank-you. No imports: promo-popup.js loads inside the render.js cycle.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// { code } (code '' when none) or { error } naming what is wrong.
export function promoCodeOf(p) {
  const s = String(p?.code ?? '').trim();
  if (!s) return { code: '' };
  if (!/^[A-Za-z0-9_-]+$/.test(s)) return { error: 'Use letters, digits, - and _' };
  if (s.length > 32) return { error: 'Use at most 32 characters' };
  return { code: s.toUpperCase() };
}

// Run as the button's onclick (so it works on page.html's drawn pop-up and in Export HTML alike); `this` is the button.
export const PROMO_CODE_SCRIPT = "var b=this,x=b.parentNode,t=x.querySelector('.fe-promo-code-text'),s=x.querySelector('.fe-promo-code-status');"
  + "function say(l,m){b.textContent=l;s.textContent=m;clearTimeout(b.feT);b.feT=setTimeout(function(){b.textContent='Copy code';s.textContent=''},2000)}"
  + "function sel(){var r=document.createRange(),g=getSelection();r.selectNodeContents(t);g.removeAllRanges();g.addRange(r);say('Selected','Code selected. Press Ctrl+C (Cmd+C on a Mac) to copy')}"
  + "function ok(){say('Copied','Code copied')}"
  + 'try{navigator.clipboard.writeText(t.textContent).then(ok,sel)}catch(e){sel()}';

const CSS = '.fe-promo-code{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;margin:0 0 16px}'
  + '.fe-promo-code-text{padding:8px 16px;border:2px dashed currentColor;font:600 18px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.08em;user-select:all}'
  + '.fe-promo-copy{padding:8px 16px;border:1px solid currentColor;border-radius:300px;background:none;color:inherit;font:inherit;cursor:pointer}'
  + '.fe-promo-code-status{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}';

// The code box, '' without a code; afterSignUp: whether it is asked for inside the thank-you or in the pop-up's body.
export function promoCodeHtml(p, afterSignUp = false) {
  const { code } = promoCodeOf(p);
  if (!code || afterSignUp !== (p.action === 'email' && !!p.codeAfterSignUp)) return '';
  return `<div class="fe-promo-code"><style>${CSS}</style><span class="fe-promo-code-text">${esc(code)}</span>`
    + `<button type="button" class="fe-promo-copy" onclick="${PROMO_CODE_SCRIPT.replace(/"/g, '&quot;')}">Copy code</button>`
    + '<span class="fe-promo-code-status" role="status" aria-live="polite"></span></div>';
}
