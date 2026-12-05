// Author HTML in the editor (ours; the #1820 review asked for it). An HTML Code block, an Embed's code, a Video's embed
// code, a text block's HTML and a form's Post-Submit HTML hold markup that whoever wrote the page chose. The canvas is a
// frame of the editor's own origin, so a handler or script there would run with the editor's powers: a page file someone
// else made could read this browser's saved pages or work the editor. So the canvas never parses that markup live.
// render.js writes it, escaped, into an empty <template data-fe-raw="…">; releaseRaw parses it inside a template, where
// no handler runs and nothing loads, takes out what could run script (cleanRaw), and puts the nodes in its place. No
// string is parsed twice, so the markup cannot change shape on the way. What stays is the markup as written, less its
// scripts: elements, text, classes, styles, pictures, and frames from other sites, so a video or map embed still plays.
// The published page and the export keep the HTML as written: there the author's script is meant to run.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// keep: a form's Post-Submit HTML stays in its template until a send (form-post-html.js); the cleaned nodes go into it.
export const heldHtml = (html, keep = false) => `<template data-fe-raw="${esc(html)}"${keep ? ' data-fe-keep=""' : ''}></template>`;

// Elements that run script, load a document of their own or change how the canvas reads addresses.
const GONE = 'script, object, embed, applet, base, meta, frame, frameset, portal, fencedframe';
// A value naming javascript: or vbscript: once the spaces and controls an address parser skips are out, in an attribute
// that holds an address (or an SVG animation's value, which may set one). Other values (a title, alt text) are words.
const SCRIPTISH = /(?:java|vb)script:/;
const ADDRESS = /^(?:href|xlink:href|src|srcset|action|formaction|data|poster|background|lowsrc|dynsrc|ping|cite|codebase|to|from|by|values)$/i;
// A frame from another site stays, so a video or map embed still plays, but sandboxed: its script runs at its own
// origin and it can neither navigate the editor's window (top) nor open a window; a form in it reaches only itself. An author's own
// sandbox keeps only the tokens that are also here.
const FRAME_ALLOW = ['allow-scripts', 'allow-same-origin', 'allow-presentation', 'allow-forms'];
const sandboxOf = (el) => (el.hasAttribute('sandbox') ? el.getAttribute('sandbox').toLowerCase().split(/\s+/).filter((t) => FRAME_ALLOW.includes(t)) : FRAME_ALLOW).join(' ');
// A frame whose address is the editor's own origin (page.html would run the page's scripts in it), a blob: one included.
const ownOrigin = (src, base) => {
  try { return new URL(src, base).origin === new URL(base).origin; } catch { return false; }
};

// Takes out of root (a fragment or an element) what could run script with the canvas's origin: script and the GONE
// elements, every on* handler, a srcdoc (its document would take the editor's origin), a value naming javascript: or
// vbscript: (an address, a form action, an SVG animation's to or values), an SVG animation of a handler or an address,
// a frame of the editor's own origin, and data-embed-player, whose value the canvas's video script (render.js
// bindVideoPlayer) writes in as HTML on a press; any other frame is sandboxed. A template's content too, as code may
// clone it in later. Returns root. A text block edited on the canvas writes its cleaned markup back (editor.js), so
// a handler there is gone from the page once its text is edited.
export function cleanRaw(root, base) {
  for (const el of root.querySelectorAll(GONE)) el.remove();
  for (const el of root.querySelectorAll('*')) {
    for (const a of [...el.attributes]) {
      if (/^(?:on|srcdoc$|data-embed-player$)/i.test(a.name) || (ADDRESS.test(a.name) && SCRIPTISH.test(a.value.replace(/[\u0000-\u0020\u007f-\u009f]+/g, '').toLowerCase()))) el.removeAttribute(a.name);
    }
    if (/^(?:animate|set)$/i.test(el.localName) && /^on|href$/i.test(el.getAttribute('attributeName') || '')) el.remove();
    else if (/^i?frame$/i.test(el.localName) && el.hasAttribute('src') && ownOrigin(el.getAttribute('src'), base)) el.remove();
    else if (el.localName === 'iframe') el.setAttribute('sandbox', sandboxOf(el));
    else if (el.localName === 'template' && el.content) cleanRaw(el.content, base);
  }
  return root;
}

// html parsed inert and cleaned, as a fragment of doc's.
export function rawFragment(doc, html) {
  const t = doc.createElement('template');
  t.innerHTML = String(html ?? '');
  return cleanRaw(t.content, doc.baseURI);
}

// Puts the cleaned markup in place of each held template under root. Call it right after writing rendered HTML into
// the canvas, before anything reads the blocks; watchRaw catches a write that does not.
export function releaseRaw(root) {
  const doc = root.ownerDocument || root;
  for (const held of root.querySelectorAll('template[data-fe-raw]')) {
    const frag = rawFragment(doc, held.getAttribute('data-fe-raw'));
    if (held.hasAttribute('data-fe-keep')) {
      held.content.replaceChildren(frag);
      held.removeAttribute('data-fe-raw');
      held.removeAttribute('data-fe-keep');
    } else held.replaceWith(frag);
  }
}

// An element's content set from author HTML (a text step undone while writing), cleaned the same way.
export function setRawHtml(el, html) {
  el.replaceChildren(rawFragment(el.ownerDocument, html));
}

// The canvas document: any held template written into it is released at the next microtask.
export function watchRaw(doc) {
  const run = () => { if (doc.querySelector('template[data-fe-raw]')) releaseRaw(doc); };
  new doc.defaultView.MutationObserver(run).observe(doc.documentElement, { childList: true, subtree: true });
  run();
}

// The head of a frame the editor writes the published page into (Phone peek, Print Site): no script runs in it, nor
// in a srcdoc or blank frame inside it, which takes this policy too. The editor works it from outside.
export const NO_SCRIPT_CSP = '<meta http-equiv="Content-Security-Policy" content="script-src \'none\'; object-src \'none\'; base-uri \'none\'">';
