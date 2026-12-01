// A published Newsletter after Sign Up (ours, inferred): its Post-Submit, kept as a Form's post (form-fields.js postOf),
// as a Form's submit shows it. The button first shows Submit Button Validation for FORM_SENDING_MS; then a redirect is
// followed (page.html points /<page> at its own page) or the fields go and the message, rich text with unsafe links
// taken out, shows in a status line that takes the focus. The panel offers no Alignment, so the message keeps the
// block's own unless the post names one. Nothing is sent, as with forms.
import { unwrapUnsafeLinks } from './markdown.js';
import { FORM_SENDING_MS, formRedirectAttr, messageHtml, postOf } from './form-fields.js';

const ALIGNS = ['left', 'center', 'right'];

export function newsletterPostHtml(b) {
  const align = ALIGNS.includes(b.post?.align) ? ` style="text-align:${b.post.align}"` : '';
  return `<div class="newsletter-form-submission-text" role="status" tabindex="-1"${align}>${unwrapUnsafeLinks(messageHtml(postOf(b).message))}</div>`;
}

// In a frame, as the editor's Preview is, a redirect stays put and shows the message (formSubmitJs).
function newsletterSubmitJs(b) {
  const go = formRedirectAttr(b) ? `if(top===self){${postOf(b).newTab ? "window.open(f.dataset.redirect,'_blank')" : 'location.href=f.dataset.redirect'};return}` : '';
  return "var f=this,s=f.querySelector('.newsletter-form-button'),l=s.firstElementChild;if(s.classList.contains('is-sending'))return false;"
    + "var k=getComputedStyle(document.body).getPropertyValue('--form-submit-button-style').trim()||'ellipsis',x=l.textContent;s.dataset.sending=k;s.classList.add('is-sending');if(k==='label')l.textContent='Submitting';"
    + `setTimeout(function(){s.classList.remove('is-sending');delete s.dataset.sending;l.textContent=x;${go}f.classList.add('is-submitted');f.querySelector('.newsletter-form-submission-text').focus()},${FORM_SENDING_MS});return false`;
}

export const newsletterFormTag = (b) => `<form class="newsletter-form"${formRedirectAttr(b)} onsubmit="${newsletterSubmitJs(b).replace(/"/g, '&quot;')}">`;
