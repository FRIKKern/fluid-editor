// Copy text, the link editor's fifth kind (ours, not read on the oracle): a Button or a text link that puts a text, such as a
// discount code, on the visitor's clipboard and shows its After copy words (Copied to start) for two seconds, as the Code
// block's Copy button does (code-copy.js). The link is one href, copy:<text>?after=<words>, kept as the other kinds are; the
// link guards take its scheme (safeUrl). A Button of this kind is drawn as a real button with no address (render.js).

// The text and the words, from a copy: href. Self-contained: the page script below carries it as written.
export function parseCopy(href) {
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  const [text, query = ''] = String(href || '').replace(/^copy:/i, '').split(/\?(.*)/s);
  const after = /(?:^|&)after=([^&]*)/.exec(query);
  return { text: dec(text), after: after ? dec(after[1]) : 'Copied' };
}
// No text is no link; the words stay out of the href while they are the starting Copied (or left empty).
export const copyHref = (text, after = 'Copied') => (text ? `copy:${encodeURIComponent(text)}${after && after !== 'Copied' ? `?after=${encodeURIComponent(after)}` : ''}` : '');
// The panel's link row: Copy: SAVE10.
export const copySummary = (href) => ({ icon: 'copy', title: `Copy: ${parseCopy(href).text}`, sub: '' });

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// The kind's rows in the link editor: Text, then After copy, each with its Clear as Email's fields have.
export function copyBodyHtml(href) {
  const c = href ? parseCopy(href) : { text: '', after: 'Copied' };
  const field = (f, label, v, ph = '') => `<div class="lk-g" data-g="${f}"><div class="lk-flabel">${label}</div><div class="lk-row"><input data-f="${f}" type="text" aria-label="${label}"${ph ? ` placeholder="${ph}"` : ''} value="${esc(v)}"><button type="button" class="lk-clear" aria-label="Clear"${v ? '' : ' hidden'}>×</button></div></div>`;
  return `<div class="lk-mail lk-copy">${field('copy', 'Text', c.text, 'Enter text to copy')}${field('after', 'After copy', c.after)}</div>`;
}

// The page script (page.html, exportPage, Preview through code-copy.js). A press on a Copy text Button or text link puts its
// text on the clipboard, shows the After copy words in it for 2 s and says them to a screen reader. Where the clipboard is
// refused, the text shows selected in a small box by it, for the visitor to copy.
export function bindLinkCopy(doc, parse) {
  const win = doc.defaultView;
  if (win.__linkCopy) return;
  win.__linkCopy = true;
  let live = null;
  const say = (words) => {
    if (!live?.isConnected) {
      live = doc.createElement('div');
      live.setAttribute('role', 'status');
      live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
      doc.body.append(live);
    }
    live.textContent = '';
    win.setTimeout(() => { live.textContent = words; }, 50);
  };
  // Without the clipboard API (an export opened in an old browser), a hidden textarea and execCommand; the focus comes back.
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const back = doc.activeElement, t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    let ok = false;
    try { ok = doc.execCommand('copy'); } catch { ok = false; }
    t.remove(); back?.focus?.();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  const offer = (el, text) => {
    const r = el.getBoundingClientRect(), box = doc.createElement('input');
    box.className = 'fe-copy-box'; box.readOnly = true; box.value = text;
    box.setAttribute('aria-label', 'Text to copy');
    box.style.cssText = `position:fixed;z-index:1000;left:${Math.max(4, r.left)}px;top:${r.bottom + 4}px;width:${Math.max(120, Math.min(320, r.width))}px;font:14px/1.4 sans-serif;padding:4px 6px;border:1px solid #888;border-radius:4px;background:#fff;color:#111`;
    doc.body.append(box);
    box.focus(); box.select();
    box.addEventListener('blur', () => box.remove(), { once: true });
  };
  doc.addEventListener('click', (e) => {
    const el = e.target.closest?.('button[data-copy], a[href^="copy:" i]');
    if (!el) return;
    e.preventDefault();
    const { text, after } = el.matches('a') ? parse(el.getAttribute('href')) : { text: el.dataset.copy, after: el.dataset.copied || 'Copied' };
    put(text).then(() => {
      if (el.__copyWas == null) el.__copyWas = el.innerHTML;
      el.textContent = after;
      say(after);
      win.clearTimeout(el.__copyTimer);
      el.__copyTimer = win.setTimeout(() => { el.innerHTML = el.__copyWas; el.__copyWas = null; }, 2000);
    }, () => offer(el, text));
  });
}
export const LINK_COPY_SCRIPT = `(${bindLinkCopy})(document, ${parseCopy});`;
