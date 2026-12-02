import { MD_CHECKLIST_SCRIPT } from './md-checklist.js';
import { PAGE_KEYS_SCRIPT } from './page-keys.js';
import { PAGE_REGIONS_SCRIPT } from './page-regions.js';
import { QR_SHOW_SCRIPT } from './qr-show.js';
import { LINK_COPY_SCRIPT } from './link-copy.js';
import { EVENT_LINK_SCRIPT } from './calendar-link.js';
import { CODE_DOWNLOAD_SCRIPT } from './code-download.js';
import { CODE_WRAP_SCRIPT } from './code-wrap.js';

// Code shown as source on the published page (page.html, exportPage) gets a Copy button in its top right corner: a Code
// block's pre.source-code (Display Source Code on, or CSS, JavaScript, Plain Text) and a Markdown block's code (a
// fenced or indented block, <pre><code>). Ours, inferred: not read on the oracle. Pressed, the code's text goes on the
// clipboard and the button reads Copied for two seconds. The editor canvas shows none; Preview runs this too (preview-scripts.js).
export function bindCodeCopy(doc) {
  const win = doc.defaultView;
  if (win.__codeCopy) return;
  win.__codeCopy = true;
  const SEL = '.sqs-code-container pre.source-code, .sqs-code-container pre > code, .sqs-block-markdown pre > code';
  // Where the clipboard API is missing (an export opened in an old browser), a hidden textarea and execCommand copy.
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    const ok = doc.execCommand('copy');
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  const upgrade = () => {
    for (const hit of doc.querySelectorAll(SEL)) {
      const pre = hit.closest('pre');
      if (pre.parentElement.classList.contains('code-copy')) continue;
      const wrap = doc.createElement('div');
      wrap.className = 'code-copy';
      pre.replaceWith(wrap);
      wrap.append(pre);
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy-button';
      btn.textContent = 'Copy';
      btn.setAttribute('aria-label', 'Copy code');
      let timer = 0;
      btn.addEventListener('click', () => {
        // A fenced block's text ends in the newline before its closing fence; that one is not the code's.
        const text = pre.textContent.replace(/\n$/, '');
        put(text).then(() => {
          btn.textContent = 'Copied';
          win.clearTimeout(timer);
          timer = win.setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
        }, () => {});
      });
      wrap.append(btn);
    }
  };
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
// A Markdown block's task boxes are ticked here too (md-checklist.js), so every page that runs this runs that; so is ? (page-keys.js)
// and Q's QR code of the page (qr-show.js), the named sections with the skip link's Sections menu (page-regions.js), a Copy text link's press (link-copy.js) and an Event link's (calendar-link.js).
// The Download button beside each Copy (code-download.js) runs right after this file's own script, then the Wrap button (code-wrap.js).
export const CODE_COPY_SCRIPT = `(${bindCodeCopy})(document);\n${CODE_DOWNLOAD_SCRIPT}\n${CODE_WRAP_SCRIPT}\n${MD_CHECKLIST_SCRIPT}\n${PAGE_KEYS_SCRIPT}\n${PAGE_REGIONS_SCRIPT}\n${LINK_COPY_SCRIPT}\n${EVENT_LINK_SCRIPT}\n${QR_SHOW_SCRIPT}`;
