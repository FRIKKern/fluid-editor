// A published Number field without a Step, and a Currency field, write their value as the page's language groups it
// once the visitor leaves the field ('12,500.5' in English, '12 500,5' in Norwegian or French, '12.500,5' in German) and
// read back what is typed: spaces, the group sign, a decimal comma or point, a leading currency sign or code. Back in
// the field the plain digits return. A value that is no number, or outside the field's Minimum and Maximum
// (form-number.js), holds the send with its line (form-errors.js). What is sent and copied is the plain number with a
// point ('12500.5'). Ours, inferred: not read on the oracle. The page runs it from its source text (FORM_LIMIT_SCRIPT),
// so each function keeps what it uses inside itself.

// The number in text, or null when it is none.
export function readNumber(text, lang) {
  const base = String(lang || '').toLowerCase().split(/[-_]/)[0];
  const S = { de: '.,', es: '.,', it: '.,', nl: '.,', pt: '.,', da: '.,', fr: ' ,', nb: ' ,', no: ' ,', nn: ' ,', sv: ' ,', fi: ' ,', pl: ' ,' }[base] || ',.';
  const s = String(text == null ? '' : text).replace(/[\s   '’]/g, '');
  const m = s.match(/^([-−+]?)(?:\p{Sc}|[A-Za-z]{1,3}\.?)?([-−+]?)([\d.,]+)\p{Sc}?$/u);
  if (!m || (m[1] && m[2])) return null;
  const num = m[3], c = num.lastIndexOf(','), p = num.lastIndexOf('.');
  let dec = '';
  if (c >= 0 && p >= 0) dec = c > p ? ',' : '.';
  else if (c >= 0 || p >= 0) {
    const ch = c >= 0 ? ',' : '.';
    // One sign is the decimal one, unless it is the language's group sign with three digits after it.
    if (num.indexOf(ch) === num.lastIndexOf(ch) && (ch === S[1] || !/^\d{1,3}[.,]\d{3}$/.test(num))) dec = ch;
  }
  const at = dec ? num.lastIndexOf(dec) : num.length, i = num.slice(0, at), f = num.slice(at + 1);
  if (!/^\d*$/.test(f) || !(i === '' ? f : /^(\d+|\d{1,3}([.,]\d{3})+)$/.test(i))) return null;
  if (new Set(i.replace(/\d/g, '')).size > 1) return null;
  const n = Number(`${i.replace(/[.,]/g, '') || '0'}.${f || '0'}`);
  return /[-−]/.test(m[1] + m[2]) ? -n : n;
}

// The number grouped as the language writes it.
export function groupNumber(n, lang) {
  const base = String(lang || '').toLowerCase().split(/[-_]/)[0];
  const S = { de: '.,', es: '.,', it: '.,', nl: '.,', pt: '.,', da: '.,', fr: ' ,', nb: ' ,', no: ' ,', nn: ' ,', sv: ' ,', fi: ' ,', pl: ' ,' }[base] || ',.';
  const s = String(Math.abs(n));
  if (!/^\d+(\.\d+)?$/.test(s)) return String(n);
  const [int, frac] = s.split('.');
  return `${n < 0 ? '-' : ''}${int.replace(/\B(?=(\d{3})+$)/g, S[0])}${frac ? S[1] + frac : ''}`;
}

// The page's Number and Currency fields (input[data-fe-num]). Each change sets the field's validity, read by
// form-errors.js: data-fe-num is 'nan', 'min' or 'max' for the line it needs, else empty.
export function bindNumberFields(doc, readNumber, groupNumber) {
  const win = doc.defaultView;
  if (win.__formNumber) return;
  win.__formNumber = true;
  const isNum = (c) => !!(c && c.matches && c.matches('input[data-fe-num]'));
  const lang = () => doc.documentElement.lang;
  const check = (c) => {
    const s = c.value.trim(), n = s ? readNumber(s, lang()) : null;
    const bad = !s ? '' : n == null ? 'nan' : c.min !== '' && n < Number(c.min) ? 'min' : c.max !== '' && n > Number(c.max) ? 'max' : '';
    c.dataset.feNum = bad;
    c.setCustomValidity(bad === 'nan' ? `Enter a number, like ${groupNumber(12500, lang())}` : bad);
    return n;
  };
  const plain = (c) => { const n = check(c); if (n != null) c.value = String(n); };
  const group = (c) => { const n = check(c); if (n != null) c.value = groupNumber(n, lang()); };
  // Capture, so the field's validity is set before form-errors.js reads it.
  doc.addEventListener('input', (e) => { if (isNum(e.target)) check(e.target); }, true);
  doc.addEventListener('focusin', (e) => { if (isNum(e.target)) plain(e.target); });
  doc.addEventListener('focusout', (e) => { if (isNum(e.target)) group(e.target); });
  // The form's own send and its copy (form-copy.js) read plain numbers; the fields not in use are grouped again after.
  const send = (e) => {
    const f = e.target;
    if (!f || !f.querySelectorAll) return;
    const cs = [...f.querySelectorAll('input[data-fe-num]')];
    cs.forEach(plain);
    if (cs.length) setTimeout(() => cs.forEach((c) => { if (c !== doc.activeElement) group(c); }));
  };
  win.addEventListener('submit', send, true);
  win.addEventListener('fe-form-sent', send, true);
}
export const FORM_NUMBER_SCRIPT = `(${bindNumberFields})(document, ${readNumber}, ${groupNumber});`;
