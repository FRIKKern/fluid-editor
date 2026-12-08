// A form's Post-Submit HTML (FORMFIELDS.json, postSubmit; ours, inferred: 0005) runs after a send, not when the page
// opens. It waits inert in a template, which page.html's script re-making and a parsed file both leave alone.
// The send's end (formSubmitJs) puts a fresh copy in place and its scripts run once, in order. The template stays,
// so a popup copy sent again runs it again. The editor's Edit Post-Submit view shows it with no script run.
import { heldHtml } from './raw-held.js';

export const postHtmlTemplate = (html) => `<template data-fe-post-source><textarea>\n${String(html).replace(/&/g, '&amp;').replace(/<\/textarea/gi, (tag) => `&lt;${tag.slice(1)}`)}</textarea></template>`;

// On the editor's canvas (hold) it is held escaped, and raw-held.js fills the template with it cleaned of script.
// The published template holds text so even unfinished markup cannot affect the rest of the page.
export function postHtmlSlot(html, hold = false) {
  if (!html) return '';
  const template = hold ? heldHtml(html, true) : postHtmlTemplate(html);
  return `<div class="form-submission-html">${template}</div>`;
}

// Inline, in the form's onsubmit: w is the form's wrapper. A script made by createElement runs when put in the
// page; async off keeps a src one in order with the rest.
export const POST_HTML_RUN_JS = "var ph=w.querySelector('.form-submission-html'),pt=ph&&ph.querySelector(':scope>template');"
  + "if(pt){[].slice.call(ph.childNodes).forEach(function(n){if(n!==pt)n.remove()});"
  + "var pc;if(pt.hasAttribute('data-fe-post-source')){var ps=document.createElement('template');ps.innerHTML=pt.content.firstElementChild.textContent;pc=ps.content}else pc=pt.content.cloneNode(true);"
  + "[].forEach.call(pc.querySelectorAll('script'),function(o){var s=document.createElement('script');[].forEach.call(o.attributes,function(a){s.setAttribute(a.name,a.value)});s.async=false;s.text=o.text;o.replaceWith(s)});ph.append(pc)}";

// The editor: the HTML shown as markup, which runs no script.
export function showPostHtml(wrapper) {
  const h = wrapper?.querySelector('.form-submission-html'), t = h?.querySelector(':scope > template');
  if (!t) return;
  for (const n of [...h.childNodes]) if (n !== t) n.remove();
  h.append(t.content.cloneNode(true)); // the nodes themselves: no string is parsed again
}
