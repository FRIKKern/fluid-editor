// Q on the published page shows its QR code on screen (ours, not on the oracle, 0005), to open the page on a phone, as the
// printed page has (print-qr.js). Q outside a text field, with no Cmd, Ctrl or Alt, opens a small modal dialog: the code,
// drawn by print-qr.js's own encoder, large enough to scan from a screen, the address under it and Copy link. The address
// is the one the printed code uses (printAddress). A page opened from a file says it has no web address instead. Escape,
// Close or a press beside the dialog ends it and gives the focus back. code-copy.js appends QR_SHOW_SCRIPT to the script
// page.html and exportPage run; the page-keys.js ? sheet lists the key.
import { qrMatrix, qrSvg, printAddress } from './print-qr.js';

// q holds print-qr.js's three functions: the page's script is text, so it passes them in (QR_SHOW_SCRIPT).
export function bindQrShow(doc, q) {
  const win = doc.defaultView;
  if (win.__qrShow) return;
  win.__qrShow = true;
  let box = null, back = null;
  const typing = (t) => t && (t.isContentEditable || t.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
  const el = (tag, css, text) => { const e = doc.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
  const close = () => {
    if (!box) return;
    box.remove();
    box = null;
    if (back && back !== doc.body && back.isConnected) back.focus();
    back = null;
  };
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const t = el('textarea', 'position:fixed;top:0;left:0;opacity:0');
    t.value = text;
    doc.body.append(t);
    t.select();
    try { doc.execCommand('copy'); } finally { t.remove(); }
    return Promise.resolve();
  };
  const btn = (text) => { const b = el('button', 'font:inherit;padding:4px 12px;cursor:pointer', text); b.type = 'button'; return b; };
  const open = () => {
    back = doc.activeElement;
    const href = q.printAddress(win.location.href, doc.querySelector('link[rel="canonical"]')?.getAttribute('href'));
    const matrix = href ? q.qrMatrix(href) : null;
    box = el('div', 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5)');
    box.className = 'fe-qr-show';
    const sheet = el('div', 'box-sizing:border-box;width:min(340px,calc(100vw - 32px));max-height:90vh;overflow:auto;padding:20px 24px;background:#fff;color:#111;font:14px/1.45 system-ui,sans-serif;text-align:center;border-radius:6px;box-shadow:0 8px 32px rgba(0,0,0,.3)');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'fe-qr-show-title');
    const h = el('h2', 'margin:0 0 12px;font-size:18px', 'Open this page on a phone');
    h.id = 'fe-qr-show-title';
    sheet.append(h);
    const row = el('div', 'display:flex;gap:8px;justify-content:center;margin-top:12px');
    if (href && matrix) {
      const code = el('div', 'display:flex;justify-content:center');
      code.setAttribute('role', 'img');
      code.setAttribute('aria-label', 'QR code of this page');
      code.innerHTML = q.qrSvg(matrix, 240);
      const p = el('p', 'margin:12px 0 0;overflow-wrap:anywhere', href);
      p.className = 'fe-qr-show-address';
      const copy = btn('Copy link');
      let timer = 0;
      copy.addEventListener('click', () => {
        put(href).then(() => {
          copy.textContent = 'Copied';
          win.clearTimeout(timer);
          timer = win.setTimeout(() => { copy.textContent = 'Copy link'; }, 2000);
        }, () => {});
      });
      sheet.append(code, p);
      row.append(copy);
    } else {
      sheet.append(el('p', 'margin:0', href ? 'This address is too long for a QR code.' : 'This page has no web address, so it has no QR code.'));
    }
    const x = btn('Close');
    x.addEventListener('click', close);
    row.append(x);
    sheet.append(row);
    box.append(sheet);
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    doc.body.append(box);
    row.querySelector('button').focus();
  };
  doc.addEventListener('keydown', (e) => {
    if (box) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
      else if (e.key === 'Tab') {
        // The focus stays on the dialog's buttons.
        e.preventDefault();
        const bs = [...box.querySelectorAll('button')], i = bs.indexOf(doc.activeElement);
        bs[(i + (e.shiftKey ? bs.length - 1 : 1) + bs.length) % bs.length].focus();
      }
      return;
    }
    if ((e.key !== 'q' && e.key !== 'Q') || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || typing(e.target)) return;
    if (doc.querySelector('.fe-page-keys')) return; // the ? sheet is open
    e.preventDefault();
    open();
  }, true);
}

export const QR_SHOW_SCRIPT = `(${bindQrShow})(document, { qrMatrix: ${qrMatrix}, qrSvg: ${qrSvg}, printAddress: ${printAddress} });`;
