// Q on a published page shows a QR code of its address on screen, so a phone can open the page (ours, as the printed page
// has, print-qr.js). Q outside a text field, with no Cmd, Ctrl or Alt, opens a small modal dialog: the code, drawn by
// print-qr.js's own encoder large enough to scan from a screen and named 'QR code of this page', the address under it,
// and Copy link. Escape, Close or a press beside it ends it and gives the focus back; Tab stays inside. The address is
// the one the printed code uses (printAddress): the canonical link when Export Site wrote one, else the page's own address
// with only page= kept. A page opened from a file (file:) says it has no web address instead. The editor's canvas and
// Preview (#site-frame) take no Q. It runs as source (code-copy.js appends QR_SHOW_SCRIPT), so q passes the three functions in.
import { qrMatrix, qrSvg, printAddress } from './print-qr.js';

export function bindQrShow(doc, q) {
  const win = doc.defaultView;
  if (!win || win.__qrShow || (win.frameElement && win.frameElement.id === 'site-frame')) return;
  win.__qrShow = true;
  let box = null, back = null, timer = 0;
  const typing = (t) => t && (t.isContentEditable || t.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
  const el = (tag, css, text) => { const e = doc.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
  // As print-qr.js's draw: the shown page's own data-canonical (Export Site's single file), else the head's canonical.
  const address = () => {
    const main = doc.querySelector('main[data-page]:not([hidden])');
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    return q.printAddress(win.location.href, canonical, main?.dataset.page, main?.getAttribute('data-canonical'));
  };
  const put = async (text, host) => {
    try {
      if (win.navigator.clipboard?.writeText) { await win.navigator.clipboard.writeText(text); return; }
    } catch {}
    if (box !== host) return;
    const focused = doc.activeElement;
    const t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t);
    try { t.select(); if (!doc.execCommand('copy')) throw new Error('copy refused'); }
    finally { t.remove(); focused?.focus(); }
  };
  const close = () => {
    if (!box) return;
    win.clearTimeout(timer);
    box.remove();
    box = null;
    if (back && back !== doc.body && back.isConnected) back.focus();
    back = null;
  };
  const open = () => {
    back = doc.activeElement;
    const href = address();
    box = el('div', 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5)');
    box.className = 'fe-qr-show';
    const sheet = el('div', 'position:relative;box-sizing:border-box;width:min(340px,calc(100vw - 32px));max-height:90vh;overflow:auto;padding:20px 24px;background:#fff;color:#111;font:14px/1.45 system-ui,sans-serif;text-align:center;border-radius:6px;box-shadow:0 8px 32px rgba(0,0,0,.3)');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'fe-qr-show-title');
    const h = el('h2', 'margin:0 0 12px;font-size:18px;text-align:left', 'Open on a phone');
    h.id = 'fe-qr-show-title';
    const x = el('button', 'position:absolute;top:12px;right:12px;font:inherit;padding:2px 8px;cursor:pointer', 'Close');
    x.type = 'button';
    x.addEventListener('click', close);
    sheet.append(h, x);
    const matrix = href ? q.qrMatrix(href) : null;
    if (matrix) {
      const code = el('div', 'display:flex;justify-content:center;margin:0 auto 12px');
      code.className = 'fe-qr-show-code';
      code.setAttribute('role', 'img');
      code.setAttribute('aria-label', 'QR code of this page');
      code.innerHTML = q.qrSvg(matrix, 240);
      code.firstElementChild.style.cssText = 'max-width:70vw;height:auto';
      sheet.append(code);
    }
    if (href) {
      const p = el('p', 'margin:0 0 12px;overflow-wrap:anywhere', href);
      p.className = 'fe-qr-show-address';
      const copy = el('button', 'font:inherit;padding:4px 12px;cursor:pointer', 'Copy link');
      copy.type = 'button';
      copy.addEventListener('click', () => {
        const host = box;
        put(href, host).then(() => {
          if (box !== host) return;
          copy.textContent = 'Copied';
          win.clearTimeout(timer);
          timer = win.setTimeout(() => { copy.textContent = 'Copy link'; }, 2000);
        }, () => {});
      });
      sheet.append(p, copy);
    } else {
      sheet.append(el('p', 'margin:0', 'This page has no web address to show as a QR code.'));
    }
    box.append(sheet);
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    doc.body.append(box);
    x.focus();
  };
  // On the window, before the ? sheet's own listener on the document, so no other sheet opens over this one.
  win.addEventListener('keydown', (e) => {
    if (box) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
      else if (e.key === 'Tab') {
        e.preventDefault();
        const stops = [...box.querySelectorAll('button')];
        const i = stops.indexOf(doc.activeElement);
        stops[(i + (e.shiftKey ? stops.length - 1 : 1) + stops.length) % stops.length].focus();
      } else if (e.key === '?' || e.key === 'q' || e.key === 'Q') { e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if ((e.key !== 'q' && e.key !== 'Q') || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || typing(e.target)) return;
    if (doc.querySelector('.fe-page-keys')) return; // the ? sheet is open
    e.preventDefault();
    open();
  }, true);
}

export const QR_SHOW_SCRIPT = `(${bindQrShow})(document, { qrMatrix: ${qrMatrix}, qrSvg: ${qrSvg}, printAddress: ${printAddress} });`;
