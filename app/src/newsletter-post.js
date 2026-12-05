// A published Newsletter after Sign Up (ours, inferred): its Post-Submit, kept as a Form's post (form-fields.js postOf),
// as a Form's submit shows it. The button first shows Submit Button Validation for FORM_SENDING_MS; then a redirect is
// followed (page.html points /<page> at its own page) or the fields go and the message, rich text with unsafe links
// taken out, shows in a status line that takes the focus. The panel offers no Alignment, so the message keeps the
// block's own unless the post names one. Nothing is sent, as with forms.
// A sign-up that shows the message is kept in this browser per block, with its time (ours, inferred); a later visit to any
// page with that block (a footer's is on each) shows the message in place of the fields, with a Sign up again link that
// brings them back. A redirect keeps nothing. In a frame, as the editor's Preview is, nothing is kept or read.
// With a mailing list form address in Storage, Sign Up also posts the fields there (newsletter-send-to.js).
import { unwrapUnsafeLinks } from './markdown.js';
import { FORM_SENDING_MS, formRedirectAttr, messageHtml, postOf, thanksAttr } from './form-fields.js';
import { listFormAttrs, listHiddenHtml, listSendJs } from './newsletter-send-to.js';

const ALIGNS = ['left', 'center', 'right'];

// The block's storage key as a JS string, safe in a script and in an attribute.
const signedKey = (b) => JSON.stringify(`fe-newsletter-signed:${b.id}`).replace(/[<>&]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

// Run where it stands, inside the form, as page.html remakes block scripts and an exported page runs them.
function signedJs(b) {
  const k = signedKey(b);
  return `(function(){var f=document.currentScript&&document.currentScript.closest('form'),t;if(!f||(top!==self&&self.__feTop!==true))return;try{t=localStorage.getItem(${k})}catch(e){}if(!t)return;`
    + "f.classList.add('is-submitted');var p=document.createElement('p');p.className='newsletter-form-again';p.innerHTML='Not you? <a href=\"#\">Sign up again</a>';"
    + "f.querySelector('.newsletter-form-submission-text').after(p);"
    + `p.querySelector('a').onclick=function(e){e.preventDefault();try{localStorage.removeItem(${k})}catch(x){}p.remove();f.classList.remove('is-submitted');var i=f.querySelector('input');if(i)i.focus()}})()`;
}

// extra: more after the message, inside it (the Promotional Pop-up's code, promo-code.js).
export function newsletterPostHtml(b, extra = '') {
  const align = ALIGNS.includes(b.post?.align) ? ` style="text-align:${b.post.align}"` : '';
  return `<div class="newsletter-form-submission-text" role="status" tabindex="-1"${align}${thanksAttr(postOf(b))}>${unwrapUnsafeLinks(messageHtml(postOf(b).message))}${extra}</div>`
    + (formRedirectAttr(b) ? '' : `<script>${signedJs(b)}</script>`) + listHiddenHtml(b);
}

// In a frame, as the editor's Preview is, a redirect stays put and shows the message (formSubmitJs).
function newsletterSubmitJs(b) {
  const go = formRedirectAttr(b) ? `if((top===self||self.__feTop===true)){${postOf(b).newTab ? "window.open(f.dataset.redirect,'_blank')" : 'location.href=f.dataset.redirect'};return}` : '';
  return "var f=this,s=f.querySelector('.newsletter-form-button'),l=s.firstElementChild;if(s.classList.contains('is-sending'))return false;" + listSendJs(b)
    + "var k=getComputedStyle(document.body).getPropertyValue('--form-submit-button-style').trim()||'ellipsis',x=l.textContent;s.dataset.sending=k;s.classList.add('is-sending');if(k==='label')l.textContent=window.__feWords?window.__feWords().sending:'Submitting';"
    + `setTimeout(function(){s.classList.remove('is-sending');delete s.dataset.sending;l.textContent=x;${go}f.classList.add('is-submitted');if((top===self||self.__feTop===true))try{localStorage.setItem(${signedKey(b)},JSON.stringify({at:Date.now()}))}catch(e){}f.querySelector('.newsletter-form-submission-text').focus()},${FORM_SENDING_MS});return false`;
}

export const newsletterFormTag = (b) => `<form class="newsletter-form"${formRedirectAttr(b)}${listFormAttrs(b)} onsubmit="${newsletterSubmitJs(b).replace(/"/g, '&quot;')}">`;
