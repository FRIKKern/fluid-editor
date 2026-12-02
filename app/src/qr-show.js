// Q on a published page shows a QR code of its address on screen, to open the page on a phone (ours, beside the printed
// code of print-qr.js; not on the oracle, 0005). Q outside a text field, with no Cmd, Ctrl or Alt, opens a small modal
// dialog: the code drawn by print-qr.js's encoder, large enough to scan from a screen, the address under it and Copy link.
// The address is the printed code's: the canonical link when Export Site wrote one, else the page's own address with only
// page= kept. A page opened from a file (file:) says it has no web address instead. Escape, Close or a press beside it ends
// it and gives the focus back; Tab stays inside. Preview (the editor's #site-frame) shows none: its address is the editor's.
// It runs as source (code-copy.js appends QR_SHOW_SCRIPT), so q passes the three print-qr.js functions in as text.
import { qrMatrix, qrSvg, printAddress } from './print-qr.js';

export function bindQrShow(doc, q) {
  const win = doc.defaultView;
  if (win.__qrShow || win.frameElement?.id === 'site-frame') return;
  win.__qrShow = true;
  let box = null, back = null;
  const typing = (t) => t && (t.isContentEditable || t.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
  const el = (tag, css, text) => { const e = doc.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
  const address = () => {
    const main = doc.querySelector('main[data-page]:not([hidden])');
    const own = main?.getAttribute('data-canonical');
    return own ? q.printAddress(win.location.href, own)
      : q.printAddress(win.location.href, doc.querySelector('link[rel="canonical"]')?.getAttribute('href'), main?.dataset.page);
  };
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    const ok = doc.execCommand('copy');
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  const close = () => {
    if (!box) return;
    box.remove();
    box = null;
    if (back && back !== doc.body && back.isConnected) back.focus();
    back = null;
  };
  const button = (text) => { const b = el('button', 'font:inherit;padding:4px 12px;cursor:pointer', text); b.type = 'button'; return b; };
  const open = () => {
    back = doc.activeElement;
    const href = address();
    box = el('div', 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5)');
    box.className = 'fe-qr-show';
    const sheet = el('div', 'box-sizing:border-box;width:min(340px,calc(100vw - 32px));max-height:90vh;overflow:auto;padding:20px 24px;background:#fff;color:#111;font:14px/1.45 system-ui,sans-serif;text-align:center;border-radius:6px;box-shadow:0 8px 32px rgba(0,0,0,.3)');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'fe-qr-show-title');
    const h = el('h2', 'margin:0 0 12px;font-size:18px', 'QR code of this page');
    h.id = 'fe-qr-show-title';
    sheet.append(h);
    const row = el('div', 'display:flex;gap:8px;justify-content:center;margin-top:12px');
    const matrix = href ? q.qrMatrix(href) : null;
    if (matrix) {
      const pic = el('div', 'display:flex;justify-content:center');
      pic.setAttribute('role', 'img');
      pic.setAttribute('aria-label', 'QR code of this page');
      pic.innerHTML = q.qrSvg(matrix, 240);
      sheet.append(pic);
    }
    if (href) {
      sheet.append(el('p', 'margin:8px 0 0;overflow-wrap:anywhere', href));
      const copy = button('Copy link');
      let timer = 0;
      copy.addEventListener('click', () => put(href).then(() => {
        copy.textContent = 'Copied';
        win.clearTimeout(timer);
        timer = win.setTimeout(() => { copy.textContent = 'Copy link'; }, 2000);
      }, () => {}));
      row.append(copy);
    } else sheet.append(el('p', 'margin:0', 'This page has no web address, so it has no QR code. It was opened from a file.'));
    const x = button('Close');
    x.addEventListener('click', close);
    row.append(x);
    sheet.append(row);
    box.append(sheet);
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    doc.body.append(box);
    row.querySelector('button').focus();
  };
  // On the window, so it runs before the page's own document keys (the ? sheet's among them) while the dialog is open.
  win.addEventListener('keydown', (e) => {
    if (box) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
      else if (e.key === 'Tab') {
        e.preventDefault();
        const bs = [...box.querySelectorAll('button')], i = bs.indexOf(doc.activeElement);
        bs[(i + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus();
      } else if (e.key === '?') { e.preventDefault(); e.stopImmediatePropagation(); }
      return;
    }
    if ((e.key !== 'q' && e.key !== 'Q') || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || typing(e.target)) return;
    if (doc.querySelector('.fe-page-keys')) return; // the ? sheet is open
    e.preventDefault();
    open();
  }, true);
}

export const QR_SHOW_SCRIPT = `(${bindQrShow})(document, { qrMatrix: ${qrMatrix}, qrSvg: ${qrSvg}, printAddress: ${printAddress} });`;
